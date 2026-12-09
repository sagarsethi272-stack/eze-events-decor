-- ============================================================================
-- EZE EVENTS & DECOR — FINANCIAL & PORTAL SECURITY HARDENING MIGRATION
-- Protects Admin & Vendor Dashboards, Bank Accounts, UPI IDs & Payment Records.
-- Safe & idempotent: run once in Supabase SQL Editor.
-- ============================================================================

-- 1. Structured & verified bank/UPI columns on public.vendors
alter table public.vendors add column if not exists bank_account_holder text not null default '';
alter table public.vendors add column if not exists bank_account_number text not null default '';
alter table public.vendors add column if not exists bank_ifsc text not null default '';
alter table public.vendors add column if not exists bank_name text not null default '';
alter table public.vendors add column if not exists payout_details_verified boolean not null default false;
alter table public.vendors add column if not exists payout_details_updated_at timestamptz;

-- 2. Admin-only Security & Financial Audit Log (NEVER readable by anon/customers/vendors)
create table if not exists public.security_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_email text not null default '',
  actor_role text not null default '',
  event_type text not null,
  target_table text not null default '',
  target_id text not null default '',
  summary text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_security_audit_log_created
  on public.security_audit_log (created_at desc);

alter table public.security_audit_log enable row level security;

revoke all on public.security_audit_log from anon;
revoke all on public.vendor_payouts from anon;

drop policy if exists "Only admins read security audit log" on public.security_audit_log;
create policy "Only admins read security audit log"
  on public.security_audit_log for select
  using (public.is_admin());

drop policy if exists "Authenticated actors insert own audit events" on public.security_audit_log;
create policy "Authenticated actors insert own audit events"
  on public.security_audit_log for insert
  with check (actor_id = auth.uid() or public.is_admin());

-- Helper to mask bank account numbers cleanly inside database audit logs
create or replace function public.mask_account_number(acc text)
returns text
language sql
immutable
as $$
  select case
    when acc is null or length(trim(acc)) <= 4 then coalesce(acc, '')
    else repeat('X', length(trim(acc)) - 4) || right(trim(acc), 4)
  end;
$$;

-- 3. Trigger: Prevent vendors from tampering with salary, commission, status, or verification flags
--    Also resets payout_details_verified = false whenever UPI/Bank changes & logs audit trail!
create or replace function public.protect_vendor_financial_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bank_changed boolean;
begin
  -- Validate Indian IFSC format if provided
  if coalesce(trim(new.bank_ifsc), '') <> '' then
    new.bank_ifsc := upper(trim(new.bank_ifsc));
    if new.bank_ifsc !~ '^[A-Z]{4}0[A-Z0-9]{6}$' then
      raise exception 'Invalid Indian IFSC code format (expected e.g. SBIN0001234).';
    end if;
  end if;

  -- Validate Indian Bank Account Number (digits only, 9-18 chars) if provided
  if coalesce(trim(new.bank_account_number), '') <> '' then
    new.bank_account_number := regexp_replace(new.bank_account_number, '\s+', '', 'g');
    if new.bank_account_number !~ '^[0-9]{9,18}$' then
      raise exception 'Invalid bank account number (must be 9 to 18 digits).';
    end if;
  end if;

  -- Validate UPI ID format if provided
  if coalesce(trim(new.upi_id), '') <> '' then
    new.upi_id := lower(trim(new.upi_id));
    if new.upi_id !~ '^[a-z0-9._-]{2,}@[a-z]{2,}$' then
      raise exception 'Invalid UPI ID format (expected e.g. name@oksbi).';
    end if;
  end if;

  v_bank_changed :=
    coalesce(old.upi_id, '') is distinct from coalesce(new.upi_id, '')
    or coalesce(old.bank_account_number, '') is distinct from coalesce(new.bank_account_number, '')
    or coalesce(old.bank_ifsc, '') is distinct from coalesce(new.bank_ifsc, '')
    or coalesce(old.bank_account_holder, '') is distinct from coalesce(new.bank_account_holder, '');

  if not public.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    -- Strictly forbid vendor self-modification of compensation, identity, or verification status
    if new.monthly_salary is distinct from old.monthly_salary
       or new.commission_rate is distinct from old.commission_rate
       or new.status is distinct from old.status
       or new.profile_id is distinct from old.profile_id
       or new.email is distinct from old.email
       or new.business_name is distinct from old.business_name
       or (new.payout_details_verified = true and old.payout_details_verified = false) then
      raise exception 'Unauthorized: Only an administrator can modify vendor salary, commission, status, or verification.';
    end if;

    if v_bank_changed then
      new.payout_details_verified := false;
      new.payout_details_updated_at := timezone('utc', now());

      insert into public.security_audit_log (
        actor_id, actor_email, actor_role, event_type, target_table, target_id, summary, metadata
      ) values (
        auth.uid(),
        old.email,
        'vendor',
        'VENDOR_BANK_UPI_UPDATED',
        'vendors',
        old.id::text,
        'Vendor updated UPI / Bank details (marked Pending Owner Verification)',
        jsonb_build_object(
          'vendor_name', old.business_name,
          'masked_account', public.mask_account_number(new.bank_account_number),
          'ifsc', new.bank_ifsc,
          'upi_id', new.upi_id
        )
      );
    end if;
  else
    -- Admin changed vendor salary/commission or verified bank details -> log it
    if new.monthly_salary is distinct from old.monthly_salary
       or new.commission_rate is distinct from old.commission_rate then
      insert into public.security_audit_log (
        actor_id, actor_role, event_type, target_table, target_id, summary, metadata
      ) values (
        auth.uid(),
        'admin',
        'VENDOR_COMPENSATION_UPDATED',
        'vendors',
        old.id::text,
        'Admin updated vendor salary / commission',
        jsonb_build_object(
          'vendor_name', old.business_name,
          'prev_salary', old.monthly_salary,
          'new_salary', new.monthly_salary,
          'prev_commission', old.commission_rate,
          'new_commission', new.commission_rate
        )
      );
    end if;

    if new.payout_details_verified is distinct from old.payout_details_verified then
      insert into public.security_audit_log (
        actor_id, actor_role, event_type, target_table, target_id, summary, metadata
      ) values (
        auth.uid(),
        'admin',
        case when new.payout_details_verified then 'VENDOR_BANK_VERIFIED' else 'VENDOR_BANK_UNVERIFIED' end,
        'vendors',
        old.id::text,
        'Admin changed vendor payout verification status',
        jsonb_build_object(
          'vendor_name', old.business_name,
          'masked_account', public.mask_account_number(new.bank_account_number),
          'upi_id', new.upi_id,
          'verified', new.payout_details_verified
        )
      );
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_vendor_financial_fields on public.vendors;
create trigger trg_protect_vendor_financial_fields
  before update on public.vendors
  for each row execute procedure public.protect_vendor_financial_fields();

-- 4. Trigger: Prevent vendors from altering booking prices, totals, or payment_status
create or replace function public.protect_booking_financial_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    if new.total is distinct from old.total
       or new.subtotal is distinct from old.subtotal
       or new.payment_status is distinct from old.payment_status
       or new.payment_method is distinct from old.payment_method
       or new.booking_reference is distinct from old.booking_reference
       or new.customer_id is distinct from old.customer_id
       or new.assigned_vendor_id is distinct from old.assigned_vendor_id then
      raise exception 'Unauthorized: Only an administrator or verified server webhook can modify booking financial fields.';
    end if;
  else
    if new.payment_status is distinct from old.payment_status then
      insert into public.security_audit_log (
        actor_id, actor_role, event_type, target_table, target_id, summary, metadata
      ) values (
        auth.uid(),
        case when coalesce(auth.role(), '') = 'service_role' then 'razorpay_server' else 'admin' end,
        'BOOKING_PAYMENT_STATUS_CHANGED',
        'bookings',
        old.id::text,
        case when coalesce(auth.role(), '') = 'service_role'
          then 'Server-verified Razorpay payment updated status for ' || old.booking_reference
          else 'Admin updated booking payment status for ' || old.booking_reference
        end,
        jsonb_build_object(
          'booking_reference', old.booking_reference,
          'previous_status', old.payment_status,
          'new_status', new.payment_status,
          'amount', old.total
        )
      );
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_booking_financial_fields on public.bookings;
create trigger trg_protect_booking_financial_fields
  before update on public.bookings
  for each row execute procedure public.protect_booking_financial_fields();

-- 5. Trigger: Prevent vendors from modifying their own vendor_payout_amount on assignments
create or replace function public.protect_assignment_payout()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    if new.vendor_payout_amount is distinct from old.vendor_payout_amount
       or new.vendor_id is distinct from old.vendor_id
       or new.booking_id is distinct from old.booking_id then
      raise exception 'Unauthorized: Only an administrator can modify assignment payout amounts.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_assignment_payout on public.vendor_assignments;
create trigger trg_protect_assignment_payout
  before update on public.vendor_assignments
  for each row execute procedure public.protect_assignment_payout();

-- 6. Trigger: Auto-log every owner -> vendor payout recorded
create or replace function public.log_vendor_payout_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.security_audit_log (
    actor_id, actor_role, event_type, target_table, target_id, summary, metadata
  ) values (
    auth.uid(),
    'admin',
    'VENDOR_PAYOUT_RECORDED',
    'vendor_payouts',
    new.id::text,
    'Recorded ' || new.payout_type || ' of INR ' || new.amount::text,
    jsonb_build_object(
      'vendor_id', new.vendor_id,
      'payout_type', new.payout_type,
      'amount', new.amount,
      'payment_mode', new.payment_mode,
      'status', new.status,
      'booking_reference', new.booking_reference
    )
  );
  return new;
end;
$$;

drop trigger if exists trg_log_vendor_payout_insert on public.vendor_payouts;
create trigger trg_log_vendor_payout_insert
  after insert on public.vendor_payouts
  for each row execute procedure public.log_vendor_payout_insert();
