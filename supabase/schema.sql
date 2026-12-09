-- ============================================================================
-- EZE EVENTS & DECOR — COMPLETE SUPABASE SCHEMA, RLS, STORAGE & MIGRATIONS
-- Berhampur, Odisha | Serving Odisha & Kolkata
-- Safe & idempotent: upgrades existing EZE Events tables without deleting data.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. UPDATED_AT TRIGGER HELPER
-- ----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
security definer
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. PROFILES (Linked to Supabase Auth)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null default '',
  phone text not null default '',
  city text not null default 'Berhampur',
  pincode text not null default '',
  address text not null default '',
  role text not null default 'customer',
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Safe migrations for pre-existing profiles tables
alter table public.profiles add column if not exists name text not null default '';
alter table public.profiles add column if not exists email text not null default '';
alter table public.profiles add column if not exists phone text not null default '';
alter table public.profiles add column if not exists city text not null default 'Berhampur';
alter table public.profiles add column if not exists pincode text not null default '';
alter table public.profiles add column if not exists address text not null default '';
alter table public.profiles add column if not exists role text not null default 'customer';
alter table public.profiles add column if not exists is_active boolean not null default true;
alter table public.profiles add column if not exists created_at timestamptz not null default timezone('utc', now());
alter table public.profiles add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.profiles enable row level security;

-- Role helper functions (SECURITY DEFINER to avoid recursive RLS)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and coalesce(is_active, true) = true
  );
$$;

create or replace function public.is_vendor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'vendor'
      and coalesce(is_active, true) = true
  );
$$;

-- Auto-create profile on Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, phone, role, is_active)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    'customer',
    true
  )
  on conflict (id) do update
    set email = excluded.email,
        name = case when coalesce(public.profiles.name, '') = '' then excluded.name else public.profiles.name end;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.handle_updated_at();

-- Profiles RLS
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can update own profile without escalating role" on public.profiles;
create policy "Users can update own profile without escalating role"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

drop policy if exists "Admins can manage all profiles" on public.profiles;
create policy "Admins can manage all profiles"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 3. SAVED CUSTOMER ADDRESSES
-- ----------------------------------------------------------------------------
create table if not exists public.saved_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Home',
  full_address text not null,
  city text not null default 'Berhampur',
  pincode text not null,
  landmark text default '',
  is_default boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.saved_addresses enable row level security;

drop policy if exists "Customers manage own saved addresses" on public.saved_addresses;
create policy "Customers manage own saved addresses"
  on public.saved_addresses for all
  using (auth.uid() = customer_id or public.is_admin())
  with check (auth.uid() = customer_id or public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. CATEGORIES (20 Main Categories) & SUBCATEGORIES (Parent-scoped slugs)
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  image_url text not null default '',
  occasion_group text not null default 'Special Celebrations',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  is_popular boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.categories add column if not exists description text not null default '';
alter table public.categories add column if not exists image_url text not null default '';
alter table public.categories add column if not exists occasion_group text not null default 'Special Celebrations';
alter table public.categories add column if not exists sort_order integer not null default 0;
alter table public.categories add column if not exists is_active boolean not null default true;
alter table public.categories add column if not exists is_popular boolean not null default false;
alter table public.categories add column if not exists created_at timestamptz not null default timezone('utc', now());
alter table public.categories add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.categories enable row level security;

drop trigger if exists set_categories_updated_at on public.categories;
create trigger set_categories_updated_at
  before update on public.categories
  for each row execute procedure public.handle_updated_at();

drop policy if exists "Public can read active categories" on public.categories;
create policy "Public can read active categories"
  on public.categories for select
  using (coalesce(is_active, true) = true or public.is_admin());

drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.subcategories (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  name text not null,
  slug text not null,
  description text not null default '',
  image_url text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (category_id, slug)
);

alter table public.subcategories add column if not exists description text not null default '';
alter table public.subcategories add column if not exists image_url text not null default '';
alter table public.subcategories add column if not exists sort_order integer not null default 0;
alter table public.subcategories add column if not exists is_active boolean not null default true;
alter table public.subcategories add column if not exists created_at timestamptz not null default timezone('utc', now());
alter table public.subcategories add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.subcategories enable row level security;

drop trigger if exists set_subcategories_updated_at on public.subcategories;
create trigger set_subcategories_updated_at
  before update on public.subcategories
  for each row execute procedure public.handle_updated_at();

drop policy if exists "Public can read active subcategories" on public.subcategories;
create policy "Public can read active subcategories"
  on public.subcategories for select
  using (coalesce(is_active, true) = true or public.is_admin());

drop policy if exists "Admins manage subcategories" on public.subcategories;
create policy "Admins manage subcategories"
  on public.subcategories for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 5. PRODUCTS (Exact category_id / category_slug + subcategory_slug mapping)
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  legacy_id text,
  category_id uuid references public.categories(id) on delete set null,
  category_slug text not null default '',
  subcategory_id uuid references public.subcategories(id) on delete set null,
  subcategory_slug text,
  name text not null,
  slug text not null unique,
  description text not null default '',
  price numeric(10, 2) not null default 0 check (price >= 0),
  image_url text not null default '',
  gallery_urls jsonb not null default '[]'::jsonb,
  inclusions jsonb not null default '[]'::jsonb,
  customizations jsonb not null default '[]'::jsonb,
  badge text not null default '',
  is_bestseller boolean not null default false,
  is_new_arrival boolean not null default false,
  is_available boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Safe migrations if upgrading an existing products table
alter table public.products add column if not exists legacy_id text;
alter table public.products add column if not exists category_slug text not null default '';
alter table public.products add column if not exists subcategory_id uuid references public.subcategories(id) on delete set null;
alter table public.products add column if not exists subcategory_slug text;
alter table public.products add column if not exists description text not null default '';
alter table public.products add column if not exists price numeric(10, 2) not null default 0;
alter table public.products add column if not exists image_url text not null default '';
alter table public.products add column if not exists gallery_urls jsonb not null default '[]'::jsonb;
alter table public.products add column if not exists inclusions jsonb not null default '[]'::jsonb;
alter table public.products add column if not exists customizations jsonb not null default '[]'::jsonb;
alter table public.products add column if not exists badge text not null default '';
alter table public.products add column if not exists is_bestseller boolean not null default false;
alter table public.products add column if not exists is_new_arrival boolean not null default false;
alter table public.products add column if not exists is_available boolean not null default true;
alter table public.products add column if not exists created_at timestamptz not null default timezone('utc', now());
alter table public.products add column if not exists updated_at timestamptz not null default timezone('utc', now());

create index if not exists idx_products_category_subcat
  on public.products (category_slug, subcategory_slug);

alter table public.products enable row level security;

drop trigger if exists set_products_updated_at on public.products;
create trigger set_products_updated_at
  before update on public.products
  for each row execute procedure public.handle_updated_at();

drop policy if exists "Public can read available products" on public.products;
create policy "Public can read available products"
  on public.products for select
  using (coalesce(is_available, true) = true or public.is_admin());

drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. VENDORS & VENDOR ASSIGNMENTS
-- ----------------------------------------------------------------------------
create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  business_name text not null,
  contact_name text not null default '',
  email text not null,
  phone text not null,
  service_cities text[] not null default array['Berhampur'],
  specialties text[] not null default array[]::text[],
  status text not null default 'active' check (status in ('invited', 'active', 'inactive', 'suspended')),
  notes text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.vendors add column if not exists profile_id uuid references public.profiles(id) on delete set null;
alter table public.vendors add column if not exists contact_name text not null default '';
alter table public.vendors add column if not exists service_cities text[] not null default array['Berhampur'];
alter table public.vendors add column if not exists specialties text[] not null default array[]::text[];
alter table public.vendors add column if not exists status text not null default 'active';
alter table public.vendors add column if not exists notes text not null default '';
alter table public.vendors add column if not exists created_at timestamptz not null default timezone('utc', now());
alter table public.vendors add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.vendors enable row level security;

drop trigger if exists set_vendors_updated_at on public.vendors;
create trigger set_vendors_updated_at
  before update on public.vendors
  for each row execute procedure public.handle_updated_at();

drop policy if exists "Vendors view own vendor record" on public.vendors;
create policy "Vendors view own vendor record"
  on public.vendors for select
  using (profile_id = auth.uid() or public.is_admin());

drop policy if exists "Vendors update own contact details" on public.vendors;
create policy "Vendors update own contact details"
  on public.vendors for update
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

drop policy if exists "Admins manage vendors" on public.vendors;
create policy "Admins manage vendors"
  on public.vendors for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 7. BOOKINGS & BOOKING ITEMS
-- ----------------------------------------------------------------------------
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_reference text not null unique,
  customer_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text not null,
  event_date date not null,
  event_time text not null,
  address text not null,
  city text not null default 'Berhampur',
  pincode text not null,
  customization_notes text not null default '',
  subtotal numeric(10, 2) not null default 0 check (subtotal >= 0),
  total numeric(10, 2) not null default 0 check (total >= 0),
  has_enquiry_items boolean not null default false,
  payment_method text not null default 'cod',
  payment_status text not null default 'Pending',
  booking_status text not null default 'Pending confirmation',
  assigned_vendor_id uuid references public.vendors(id) on delete set null,
  idempotency_key text unique,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.bookings add column if not exists booking_reference text;
alter table public.bookings add column if not exists customer_id uuid references public.profiles(id) on delete set null;
alter table public.bookings add column if not exists customer_name text not null default '';
alter table public.bookings add column if not exists customer_phone text not null default '';
alter table public.bookings add column if not exists customer_email text not null default '';
alter table public.bookings add column if not exists event_date date;
alter table public.bookings add column if not exists event_time text not null default '';
alter table public.bookings add column if not exists address text not null default '';
alter table public.bookings add column if not exists city text not null default 'Berhampur';
alter table public.bookings add column if not exists pincode text not null default '';
alter table public.bookings add column if not exists customization_notes text not null default '';
alter table public.bookings add column if not exists subtotal numeric(10, 2) not null default 0;
alter table public.bookings add column if not exists total numeric(10, 2) not null default 0;
alter table public.bookings add column if not exists has_enquiry_items boolean not null default false;
alter table public.bookings add column if not exists payment_method text not null default 'cod';
alter table public.bookings add column if not exists payment_status text not null default 'Pending';
alter table public.bookings add column if not exists booking_status text not null default 'Pending confirmation';
alter table public.bookings add column if not exists assigned_vendor_id uuid references public.vendors(id) on delete set null;
alter table public.bookings add column if not exists idempotency_key text;
alter table public.bookings add column if not exists created_at timestamptz not null default timezone('utc', now());
alter table public.bookings add column if not exists updated_at timestamptz not null default timezone('utc', now());

create index if not exists idx_bookings_customer on public.bookings (customer_id, created_at desc);
create index if not exists idx_bookings_vendor on public.bookings (assigned_vendor_id);
create index if not exists idx_bookings_reference on public.bookings (booking_reference);

alter table public.bookings enable row level security;

drop trigger if exists set_bookings_updated_at on public.bookings;
create trigger set_bookings_updated_at
  before update on public.bookings
  for each row execute procedure public.handle_updated_at();

create table if not exists public.booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  product_id text not null,
  product_name text not null,
  category_slug text not null default '',
  category_name text not null default '',
  subcategory_slug text not null default '',
  subcategory_name text not null default '',
  price_snapshot numeric(10, 2) not null default 0 check (price_snapshot >= 0),
  quantity integer not null default 1 check (quantity > 0),
  image_url text not null default '',
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.booking_items add column if not exists category_slug text not null default '';
alter table public.booking_items add column if not exists category_name text not null default '';
alter table public.booking_items add column if not exists subcategory_slug text not null default '';
alter table public.booking_items add column if not exists subcategory_name text not null default '';
alter table public.booking_items add column if not exists price_snapshot numeric(10, 2) not null default 0;
alter table public.booking_items add column if not exists quantity integer not null default 1;
alter table public.booking_items add column if not exists image_url text not null default '';

alter table public.booking_items enable row level security;

create table if not exists public.vendor_assignments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  assignment_status text not null default 'Assigned',
  vendor_notes text not null default '',
  assigned_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.vendor_assignments add column if not exists assignment_status text not null default 'Assigned';
alter table public.vendor_assignments add column if not exists vendor_notes text not null default '';
alter table public.vendor_assignments add column if not exists assigned_at timestamptz not null default timezone('utc', now());
alter table public.vendor_assignments add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.vendor_assignments enable row level security;

drop trigger if exists set_vendor_assignments_updated_at on public.vendor_assignments;
create trigger set_vendor_assignments_updated_at
  before update on public.vendor_assignments
  for each row execute procedure public.handle_updated_at();

-- Helper: check if current vendor is authorized for a booking
create or replace function public.vendor_owns_booking(target_booking_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.bookings b
    join public.vendors v on v.id = b.assigned_vendor_id
    where b.id = target_booking_id
      and v.profile_id = auth.uid()
      and v.status = 'active'
  );
$$;

-- Bookings RLS
drop policy if exists "Customers view own bookings" on public.bookings;
create policy "Customers view own bookings"
  on public.bookings for select
  using (customer_id = auth.uid() or public.is_admin() or public.vendor_owns_booking(id));

drop policy if exists "Authenticated customers create own bookings" on public.bookings;
create policy "Authenticated customers create own bookings"
  on public.bookings for insert
  with check (
    (customer_id = auth.uid() or customer_id is null)
    and payment_status = 'Pending'
    and booking_status = 'Pending confirmation'
  );

drop policy if exists "Admins manage all bookings" on public.bookings;
create policy "Admins manage all bookings"
  on public.bookings for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Assigned vendors can update permitted booking status" on public.bookings;
create policy "Assigned vendors can update permitted booking status"
  on public.bookings for update
  using (public.vendor_owns_booking(id))
  with check (
    public.vendor_owns_booking(id)
    and booking_status in ('Confirmed', 'Completed')
  );

-- Booking Items RLS
drop policy if exists "Authorized users view booking items" on public.booking_items;
create policy "Authorized users view booking items"
  on public.booking_items for select
  using (
    public.is_admin()
    or public.vendor_owns_booking(booking_id)
    or exists (
      select 1 from public.bookings b
      where b.id = booking_id and b.customer_id = auth.uid()
    )
  );

drop policy if exists "Create booking items for own booking" on public.booking_items;
create policy "Create booking items for own booking"
  on public.booking_items for insert
  with check (
    public.is_admin()
    or exists (
      select 1 from public.bookings b
      where b.id = booking_id and (b.customer_id = auth.uid() or b.customer_id is null)
    )
  );

drop policy if exists "Admins manage booking items" on public.booking_items;
create policy "Admins manage booking items"
  on public.booking_items for all
  using (public.is_admin())
  with check (public.is_admin());

-- Vendor Assignments RLS
drop policy if exists "Vendors view own assignments" on public.vendor_assignments;
create policy "Vendors view own assignments"
  on public.vendor_assignments for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.vendors v
      where v.id = vendor_id and v.profile_id = auth.uid()
    )
  );

drop policy if exists "Vendors update own assignment status" on public.vendor_assignments;
create policy "Vendors update own assignment status"
  on public.vendor_assignments for update
  using (
    exists (
      select 1 from public.vendors v
      where v.id = vendor_id and v.profile_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.vendors v
      where v.id = vendor_id and v.profile_id = auth.uid()
    )
  );

drop policy if exists "Admins manage vendor assignments" on public.vendor_assignments;
create policy "Admins manage vendor assignments"
  on public.vendor_assignments for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 8. PAYMENTS (Linked to Booking References; Server/Admin Verified Only)
-- ----------------------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  booking_reference text not null,
  customer_id uuid references public.profiles(id) on delete set null,
  amount numeric(10, 2) not null default 0 check (amount >= 0),
  currency text not null default 'INR',
  payment_method text not null default 'cod',
  payment_status text not null default 'Pending',
  gateway_provider text not null default '',
  gateway_order_id text not null default '',
  gateway_payment_id text not null default '',
  verified_by text not null default '',
  verified_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.payments add column if not exists booking_reference text not null default '';
alter table public.payments add column if not exists customer_id uuid references public.profiles(id) on delete set null;
alter table public.payments add column if not exists amount numeric(10, 2) not null default 0;
alter table public.payments add column if not exists currency text not null default 'INR';
alter table public.payments add column if not exists payment_method text not null default 'cod';
alter table public.payments add column if not exists payment_status text not null default 'Pending';
alter table public.payments add column if not exists gateway_provider text not null default '';
alter table public.payments add column if not exists gateway_order_id text not null default '';
alter table public.payments add column if not exists gateway_payment_id text not null default '';
alter table public.payments add column if not exists verified_by text not null default '';
alter table public.payments add column if not exists verified_at timestamptz;
alter table public.payments add column if not exists created_at timestamptz not null default timezone('utc', now());
alter table public.payments add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.payments enable row level security;

drop trigger if exists set_payments_updated_at on public.payments;
create trigger set_payments_updated_at
  before update on public.payments
  for each row execute procedure public.handle_updated_at();

drop policy if exists "Customers view own payments" on public.payments;
create policy "Customers view own payments"
  on public.payments for select
  using (customer_id = auth.uid() or public.is_admin());

drop policy if exists "Create pending payment record for booking" on public.payments;
create policy "Create pending payment record for booking"
  on public.payments for insert
  with check (
    (customer_id = auth.uid() or customer_id is null)
    and payment_status = 'Pending'
  );

drop policy if exists "Only admins or service role update payments" on public.payments;
create policy "Only admins or service role update payments"
  on public.payments for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 9. WISHLISTS
-- ----------------------------------------------------------------------------
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  product_id text not null,
  product_snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  unique (customer_id, product_id)
);

alter table public.wishlists add column if not exists product_snapshot jsonb not null default '{}'::jsonb;
alter table public.wishlists enable row level security;

drop policy if exists "Customers manage own wishlist" on public.wishlists;
create policy "Customers manage own wishlist"
  on public.wishlists for all
  using (customer_id = auth.uid() or public.is_admin())
  with check (customer_id = auth.uid() or public.is_admin());

-- ----------------------------------------------------------------------------
-- 10. SPECIAL DATE REMINDERS
-- ----------------------------------------------------------------------------
create table if not exists public.customer_reminders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  occasion_name text not null,
  person_name text not null,
  reminder_date date not null,
  notes text not null default '',
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.customer_reminders add column if not exists notes text not null default '';
alter table public.customer_reminders enable row level security;

drop policy if exists "Customers manage own reminders" on public.customer_reminders;
create policy "Customers manage own reminders"
  on public.customer_reminders for all
  using (customer_id = auth.uid() or public.is_admin())
  with check (customer_id = auth.uid() or public.is_admin());

-- ----------------------------------------------------------------------------
-- 11. CUSTOM ENQUIRIES, AVAILABILITY REQUESTS & VERIFIED REVIEWS
-- ----------------------------------------------------------------------------
create table if not exists public.custom_enquiries (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.profiles(id) on delete set null,
  enquiry_type text not null default 'custom_decor',
  name text not null,
  phone text not null,
  email text not null default '',
  occasion text not null default '',
  event_date date,
  city text not null default 'Berhampur',
  pincode text not null default '',
  budget_range text not null default '',
  message text not null default '',
  status text not null default 'New',
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.custom_enquiries enable row level security;

drop policy if exists "Anyone can submit enquiry" on public.custom_enquiries;
create policy "Anyone can submit enquiry"
  on public.custom_enquiries for insert
  with check (true);

drop policy if exists "Admins manage enquiries" on public.custom_enquiries;
create policy "Admins manage enquiries"
  on public.custom_enquiries for select
  using (public.is_admin() or customer_id = auth.uid());

drop policy if exists "Admins update enquiries" on public.custom_enquiries;
create policy "Admins update enquiries"
  on public.custom_enquiries for update
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.verified_reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete set null,
  customer_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  city text not null default 'Berhampur',
  occasion text not null default '',
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  is_published boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.verified_reviews enable row level security;

drop policy if exists "Public reads published verified reviews" on public.verified_reviews;
create policy "Public reads published verified reviews"
  on public.verified_reviews for select
  using (is_published = true or customer_id = auth.uid() or public.is_admin());

drop policy if exists "Authenticated customers submit reviews" on public.verified_reviews;
create policy "Authenticated customers submit reviews"
  on public.verified_reviews for insert
  with check (customer_id = auth.uid() and is_published = false);

drop policy if exists "Admins moderate reviews" on public.verified_reviews;
create policy "Admins moderate reviews"
  on public.verified_reviews for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 12. BUSINESS SETTINGS & HOMEPAGE BANNERS/SLIDES CMS
-- ----------------------------------------------------------------------------
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.site_settings enable row level security;

drop policy if exists "Public reads site settings" on public.site_settings;
create policy "Public reads site settings"
  on public.site_settings for select
  using (true);

drop policy if exists "Admins manage site settings" on public.site_settings;
create policy "Admins manage site settings"
  on public.site_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 13. STORAGE BUCKET FOR PRODUCT, CATEGORY & BANNER IMAGES
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('decor-images', 'decor-images', true)
on conflict (id) do nothing;

drop policy if exists "Public read decor images" on storage.objects;
create policy "Public read decor images"
  on storage.objects for select
  using (bucket_id = 'decor-images');

drop policy if exists "Admins upload decor images" on storage.objects;
create policy "Admins upload decor images"
  on storage.objects for insert
  with check (bucket_id = 'decor-images' and public.is_admin());

drop policy if exists "Admins update decor images" on storage.objects;
create policy "Admins update decor images"
  on storage.objects for update
  using (bucket_id = 'decor-images' and public.is_admin());

drop policy if exists "Admins delete decor images" on storage.objects;
create policy "Admins delete decor images"
  on storage.objects for delete
  using (bucket_id = 'decor-images' and public.is_admin());


-- ----------------------------------------------------------------------------
-- 14. PRODUCT CLASSIFICATION AUDIT HISTORY (ADMIN-ONLY, STRICT RLS)
-- Records every safe subcategory assignment & correction without exposing
-- audit history to customers or vendors.
-- ----------------------------------------------------------------------------
create table if not exists public.product_classification_audit (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  product_name text not null default '',
  previous_category_id uuid,
  previous_category_slug text not null default '',
  previous_subcategory_slug text,
  new_category_slug text not null,
  new_subcategory_slug text not null,
  admin_user_id uuid references public.profiles(id) on delete set null,
  admin_email text not null default '',
  change_mode text not null default 'individual' check (change_mode in ('individual', 'bulk', 'correction')),
  changed_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_product_classification_audit_product
  on public.product_classification_audit (product_id, changed_at desc);

alter table public.product_classification_audit enable row level security;

drop policy if exists "Only admins read classification audit" on public.product_classification_audit;
create policy "Only admins read classification audit"
  on public.product_classification_audit for select
  using (public.is_admin());

drop policy if exists "Only admins insert classification audit" on public.product_classification_audit;
create policy "Only admins insert classification audit"
  on public.product_classification_audit for insert
  with check (public.is_admin());
