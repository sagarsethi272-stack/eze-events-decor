-- ============================================================================
-- EZE EVENTS & DECOR — TWO-WAY REAL-TIME NOTIFICATIONS & CONNECTED WORKFLOW
-- Connects: Customer Bookings -> Admin -> Vendor Work Assignment ->
--           Vendor Confirmation/Completion -> Owner Payouts & Bank Verification.
-- Strict RLS: Admins see only admin alerts; Vendors see only their own alerts;
--             anon/customers have ZERO access.
-- Safe & idempotent: run once in Supabase SQL Editor.
-- ============================================================================

-- 1. Create secure portal_notifications table
create table if not exists public.portal_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_role text not null check (recipient_role in ('admin', 'vendor')),
  recipient_vendor_id uuid references public.vendors(id) on delete cascade,
  event_type text not null,
  title text not null,
  message text not null default '',
  related_tab text not null default 'dashboard',
  booking_reference text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_portal_notifications_admin
  on public.portal_notifications (recipient_role, is_read, created_at desc);

create index if not exists idx_portal_notifications_vendor
  on public.portal_notifications (recipient_vendor_id, is_read, created_at desc);

alter table public.portal_notifications enable row level security;

revoke all on public.portal_notifications from anon;

drop policy if exists "Admins read admin notifications" on public.portal_notifications;
create policy "Admins read admin notifications"
  on public.portal_notifications for select
  using (recipient_role = 'admin' and public.is_admin());

drop policy if exists "Admins mark admin notifications read" on public.portal_notifications;
create policy "Admins mark admin notifications read"
  on public.portal_notifications for update
  using (recipient_role = 'admin' and public.is_admin())
  with check (recipient_role = 'admin' and public.is_admin());

drop policy if exists "Vendors read own notifications" on public.portal_notifications;
create policy "Vendors read own notifications"
  on public.portal_notifications for select
  using (
    recipient_role = 'vendor'
    and recipient_vendor_id in (
      select v.id from public.vendors v where v.profile_id = auth.uid()
    )
  );

drop policy if exists "Vendors mark own notifications read" on public.portal_notifications;
create policy "Vendors mark own notifications read"
  on public.portal_notifications for update
  using (
    recipient_role = 'vendor'
    and recipient_vendor_id in (
      select v.id from public.vendors v where v.profile_id = auth.uid()
    )
  )
  with check (
    recipient_role = 'vendor'
    and recipient_vendor_id in (
      select v.id from public.vendors v where v.profile_id = auth.uid()
    )
  );

-- Enable Supabase Realtime on portal_notifications safely
do $$
begin
  alter publication supabase_realtime add table public.portal_notifications;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;

-- 2. Trigger: Admin assigns work -> Instant Notification to VENDOR
create or replace function public.notify_vendor_on_assignment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking record;
  v_share_text text;
begin
  select booking_reference, event_date, event_time, city, total
  into v_booking
  from public.bookings
  where id = new.booking_id;

  v_share_text := case
    when coalesce(new.vendor_payout_amount, 0) > 0
      then ' • Your payout share: INR ' || round(new.vendor_payout_amount)::text
    else ''
  end;

  insert into public.portal_notifications (
    recipient_role,
    recipient_vendor_id,
    event_type,
    title,
    message,
    related_tab,
    booking_reference
  ) values (
    'vendor',
    new.vendor_id,
    'WORK_ASSIGNED',
    'New Work Assigned: ' || coalesce(v_booking.booking_reference, 'Event'),
    'Event on ' || coalesce(v_booking.event_date::text, 'TBD')
      || ' (' || coalesce(v_booking.event_time, 'Slot TBD') || ') in '
      || coalesce(v_booking.city, 'Odisha') || v_share_text
      || '. Please open My Bookings to Accept & Confirm.',
    'bookings',
    coalesce(v_booking.booking_reference, '')
  );

  return new;
end;
$$;

drop trigger if exists trg_notify_vendor_on_assignment on public.vendor_assignments;
create trigger trg_notify_vendor_on_assignment
  after insert on public.vendor_assignments
  for each row execute procedure public.notify_vendor_on_assignment();

-- 3. Trigger: Vendor confirms / completes / declines work -> Instant Notification to ADMIN
create or replace function public.notify_admin_on_vendor_progress()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking_ref text;
  v_vendor_name text;
  v_title text;
  v_evt text;
begin
  if new.assignment_status is not distinct from old.assignment_status then
    return new;
  end if;

  if new.assignment_status not in ('Accepted', 'In Progress', 'Completed', 'Declined') then
    return new;
  end if;

  select booking_reference into v_booking_ref from public.bookings where id = new.booking_id;
  select business_name into v_vendor_name from public.vendors where id = new.vendor_id;

  if new.assignment_status = 'Accepted' then
    v_evt := 'VENDOR_CONFIRMED';
    v_title := coalesce(v_vendor_name, 'Vendor') || ' Confirmed Work: ' || coalesce(v_booking_ref, '');
  elsif new.assignment_status = 'In Progress' then
    v_evt := 'VENDOR_IN_PROGRESS';
    v_title := coalesce(v_vendor_name, 'Vendor') || ' Started Setup: ' || coalesce(v_booking_ref, '');
  elsif new.assignment_status = 'Completed' then
    v_evt := 'VENDOR_COMPLETED';
    v_title := coalesce(v_vendor_name, 'Vendor') || ' Completed Event: ' || coalesce(v_booking_ref, '');
  else
    v_evt := 'VENDOR_DECLINED';
    v_title := coalesce(v_vendor_name, 'Vendor') || ' Declined Job: ' || coalesce(v_booking_ref, '');
  end if;

  insert into public.portal_notifications (
    recipient_role,
    recipient_vendor_id,
    event_type,
    title,
    message,
    related_tab,
    booking_reference
  ) values (
    'admin',
    null,
    v_evt,
    v_title,
    'Assignment status updated to "' || new.assignment_status || '"'
      || case when coalesce(trim(new.vendor_notes), '') <> ''
          then ' • Note: ' || left(trim(new.vendor_notes), 160)
          else '' end,
    'bookings',
    coalesce(v_booking_ref, '')
  );

  return new;
end;
$$;

drop trigger if exists trg_notify_admin_on_vendor_progress on public.vendor_assignments;
create trigger trg_notify_admin_on_vendor_progress
  after update on public.vendor_assignments
  for each row execute procedure public.notify_admin_on_vendor_progress();

-- 4. Trigger: Owner records or updates Salary / Event Payout -> Instant Notification to VENDOR
create or replace function public.notify_vendor_on_payout()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return new;
  end if;

  insert into public.portal_notifications (
    recipient_role,
    recipient_vendor_id,
    event_type,
    title,
    message,
    related_tab,
    booking_reference
  ) values (
    'vendor',
    new.vendor_id,
    case when new.status = 'Paid' then 'PAYOUT_PAID' else 'PAYOUT_SCHEDULED' end,
    new.payout_type || ' (' || new.status || '): INR ' || round(new.amount)::text,
    'Mode: ' || coalesce(new.payment_mode, 'UPI')
      || case when coalesce(trim(new.transaction_ref), '') <> ''
          then ' • UTR/Ref: ' || trim(new.transaction_ref)
          else '' end
      || case when coalesce(trim(new.notes), '') <> ''
          then ' • ' || left(trim(new.notes), 120)
          else '' end,
    'earnings',
    coalesce(new.booking_reference, '')
  );

  return new;
end;
$$;

drop trigger if exists trg_notify_vendor_on_payout on public.vendor_payouts;
create trigger trg_notify_vendor_on_payout
  after insert or update on public.vendor_payouts
  for each row execute procedure public.notify_vendor_on_payout();

-- 5. Trigger: Vendor updates Bank/UPI -> Notify ADMIN | Admin verifies Bank/UPI -> Notify VENDOR
create or replace function public.notify_on_vendor_bank_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bank_changed boolean;
begin
  v_bank_changed :=
    coalesce(old.upi_id, '') is distinct from coalesce(new.upi_id, '')
    or coalesce(old.bank_account_number, '') is distinct from coalesce(new.bank_account_number, '')
    or coalesce(old.bank_ifsc, '') is distinct from coalesce(new.bank_ifsc, '');

  if v_bank_changed and not public.is_admin() then
    insert into public.portal_notifications (
      recipient_role,
      recipient_vendor_id,
      event_type,
      title,
      message,
      related_tab
    ) values (
      'admin',
      null,
      'VENDOR_BANK_UPDATED',
      'Verify Bank/UPI for ' || new.business_name,
      new.business_name || ' updated their payout Bank/UPI details. Verify in Admin -> Vendors before sending payouts.',
      'vendors'
    );
  end if;

  if new.payout_details_verified is distinct from old.payout_details_verified then
    insert into public.portal_notifications (
      recipient_role,
      recipient_vendor_id,
      event_type,
      title,
      message,
      related_tab
    ) values (
      'vendor',
      new.id,
      case when new.payout_details_verified then 'BANK_VERIFIED' else 'BANK_UNVERIFIED' end,
      case when new.payout_details_verified
        then 'Bank & UPI Account Verified by Owner'
        else 'Bank & UPI Verification Pending'
      end,
      case when new.payout_details_verified
        then 'Your payout Bank/UPI account has been verified by the EZE EVENTS & DECOR owner.'
        else 'Your payout Bank/UPI verification was reset and is pending owner re-check.'
      end,
      'profile'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_notify_on_vendor_bank_events on public.vendors;
create trigger trg_notify_on_vendor_bank_events
  after update on public.vendors
  for each row execute procedure public.notify_on_vendor_bank_events();

-- 6. Trigger: New Customer Booking OR Verified Paid Booking -> Instant Notification to ADMIN
create or replace function public.notify_admin_on_booking_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.portal_notifications (
      recipient_role,
      recipient_vendor_id,
      event_type,
      title,
      message,
      related_tab,
      booking_reference
    ) values (
      'admin',
      null,
      'NEW_BOOKING',
      'New Booking: ' || coalesce(new.booking_reference, 'Order'),
      coalesce(new.customer_name, 'Customer') || ' • ' || coalesce(new.city, 'Odisha')
        || ' • INR ' || round(coalesce(new.total, 0))::text
        || ' (' || upper(coalesce(new.payment_method, 'cod')) || ')',
      'bookings',
      coalesce(new.booking_reference, '')
    );
  elsif tg_op = 'UPDATE'
    and lower(coalesce(new.payment_status, '')) = 'paid'
    and lower(coalesce(old.payment_status, '')) <> 'paid' then
    insert into public.portal_notifications (
      recipient_role,
      recipient_vendor_id,
      event_type,
      title,
      message,
      related_tab,
      booking_reference
    ) values (
      'admin',
      null,
      'PAYMENT_VERIFIED',
      'Payment Verified (Paid): ' || coalesce(new.booking_reference, ''),
      coalesce(new.customer_name, 'Customer') || ' • INR ' || round(coalesce(new.total, 0))::text
        || ' confirmed Paid.',
      'payments',
      coalesce(new.booking_reference, '')
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_admin_on_booking_events on public.bookings;
create trigger trg_notify_admin_on_booking_events
  after insert or update on public.bookings
  for each row execute procedure public.notify_admin_on_booking_events();

-- 7. Trigger: New Custom Enquiry or Customer UPI UTR Alert -> Instant Notification to ADMIN
create or replace function public.notify_admin_on_enquiry()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.portal_notifications (
    recipient_role,
    recipient_vendor_id,
    event_type,
    title,
    message,
    related_tab
  ) values (
    'admin',
    null,
    case when new.enquiry_type = 'upi_utr_submission' then 'UPI_UTR_SUBMITTED' else 'NEW_ENQUIRY' end,
    case when new.enquiry_type = 'upi_utr_submission'
      then 'Customer Submitted UPI UTR'
      else 'New Enquiry from ' || coalesce(new.name, 'Customer')
    end,
    coalesce(new.occasion, 'General') || ' • ' || left(coalesce(new.message, ''), 140),
    case when new.enquiry_type = 'upi_utr_submission' then 'payments' else 'enquiries' end
  );
  return new;
end;
$$;

drop trigger if exists trg_notify_admin_on_enquiry on public.custom_enquiries;
create trigger trg_notify_admin_on_enquiry
  after insert on public.custom_enquiries
  for each row execute procedure public.notify_admin_on_enquiry();
