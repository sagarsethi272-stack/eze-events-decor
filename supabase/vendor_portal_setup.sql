-- ============================================================================
-- EZE EVENTS & DECOR — VENDOR PORTAL, SALARY & PAYOUTS MIGRATION
-- Safe & idempotent: upgrades pre-existing vendors / vendor_payouts tables
-- without losing any existing rows.
-- ============================================================================

-- 1. Extend vendors table with compensation & payout account details
alter table public.vendors add column if not exists profile_id uuid references public.profiles(id) on delete set null;
alter table public.vendors add column if not exists business_name text not null default '';
alter table public.vendors add column if not exists contact_name text not null default '';
alter table public.vendors add column if not exists email text not null default '';
alter table public.vendors add column if not exists phone text not null default '';
alter table public.vendors add column if not exists service_cities text[] not null default array['Berhampur'];
alter table public.vendors add column if not exists specialties text[] not null default array[]::text[];
alter table public.vendors add column if not exists status text not null default 'active';
alter table public.vendors add column if not exists notes text not null default '';
alter table public.vendors add column if not exists monthly_salary numeric(10, 2) not null default 0;
alter table public.vendors add column if not exists commission_rate numeric(5, 2) not null default 0;
alter table public.vendors add column if not exists upi_id text not null default '';
alter table public.vendors add column if not exists bank_details text not null default '';

-- 2. Store vendor's agreed payout share per assigned booking
alter table public.vendor_assignments add column if not exists vendor_payout_amount numeric(10, 2) not null default 0;

-- 3. Vendor Payouts & Salary Ledger (Owner -> Vendor payments)
create table if not exists public.vendor_payouts (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete set null,
  booking_reference text not null default '',
  payout_type text not null default 'Event Payout',
  amount numeric(10, 2) not null default 0 check (amount >= 0),
  payment_mode text not null default 'UPI',
  transaction_ref text not null default '',
  status text not null default 'Paid',
  notes text not null default '',
  paid_at timestamptz not null default timezone('utc', now()),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

-- Safe migrations if public.vendor_payouts already existed with fewer columns
alter table public.vendor_payouts add column if not exists booking_id uuid references public.bookings(id) on delete set null;
alter table public.vendor_payouts add column if not exists booking_reference text not null default '';
alter table public.vendor_payouts add column if not exists payout_type text not null default 'Event Payout';
alter table public.vendor_payouts add column if not exists amount numeric(10, 2) not null default 0;
alter table public.vendor_payouts add column if not exists payment_mode text not null default 'UPI';
alter table public.vendor_payouts add column if not exists transaction_ref text not null default '';
alter table public.vendor_payouts add column if not exists status text not null default 'Paid';
alter table public.vendor_payouts add column if not exists notes text not null default '';
alter table public.vendor_payouts add column if not exists paid_at timestamptz not null default timezone('utc', now());
alter table public.vendor_payouts add column if not exists created_by uuid references public.profiles(id) on delete set null;
alter table public.vendor_payouts add column if not exists created_at timestamptz not null default timezone('utc', now());

create index if not exists idx_vendor_payouts_vendor on public.vendor_payouts (vendor_id, paid_at desc);

alter table public.vendor_payouts enable row level security;

drop policy if exists "Vendors view own payouts" on public.vendor_payouts;
create policy "Vendors view own payouts"
  on public.vendor_payouts for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.vendors v
      where v.id = vendor_id and v.profile_id = auth.uid()
    )
  );

drop policy if exists "Admins manage all vendor payouts" on public.vendor_payouts;
create policy "Admins manage all vendor payouts"
  on public.vendor_payouts for all
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Safe auto-linking RPC: when a vendor signs in with an email invited by Admin,
--    automatically links vendors.profile_id = auth.uid() and marks status = 'active'
create or replace function public.claim_vendor_profile()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_email text;
  v_role text;
  v_vendor public.vendors%rowtype;
begin
  v_uid := auth.uid();
  if v_uid is null then
    return null;
  end if;

  select email, role into v_email, v_role
  from public.profiles
  where id = v_uid;

  if v_role <> 'vendor' then
    return null;
  end if;

  select * into v_vendor
  from public.vendors
  where profile_id = v_uid
  limit 1;

  if found then
    return to_jsonb(v_vendor);
  end if;

  update public.vendors
  set profile_id = v_uid,
      status = case when status = 'invited' then 'active' else status end
  where lower(email) = lower(coalesce(v_email, ''))
    and profile_id is null
  returning * into v_vendor;

  if found then
    return to_jsonb(v_vendor);
  end if;

  return null;
end;
$$;

grant execute on function public.claim_vendor_profile() to authenticated;
