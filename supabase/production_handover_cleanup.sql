-- ============================================================================
-- EZE EVENTS & DECOR — PRODUCTION HANDOVER & DEMO DATA CLEANUP SCRIPT
-- ============================================================================
-- WHAT THIS SCRIPT CLEANS (all testing / demo operational data):
--   - All test bookings, booking_items, and payments
--   - All test custom_enquiries and verified_reviews
--   - All test vendors, vendor_assignments, and vendor_payouts
--   - All test saved_addresses and special_date_reminders
--   - All test security_audit_log entries
--
-- WHAT THIS SCRIPT 100% PRESERVES (NEVER DELETED):
--   - public.products (all your real decoration products, photos & prices)
--   - public.categories & public.subcategories (all 20 categories & subcategories)
--   - public.site_settings (homepage hero slides, banners & business profile)
--   - Supabase Storage bucket `decor-images` (all uploaded photos)
--
-- BEFORE RUNNING:
--   1. Ask the ACTUAL OWNER to create their account first at /auth?mode=signup
--      (or create their user in Supabase Dashboard -> Authentication -> Users).
--   2. Replace the two placeholder emails in STEP 2 below with the real emails.
--   3. Run this script once in Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- STEP 1: CLEAN ALL TEST / DEMO OPERATIONAL DATA (PRESERVES CATALOGUE & IMAGES)
-- ----------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'booking_items',
    'payments',
    'vendor_assignments',
    'vendor_payouts',
    'bookings',
    'custom_enquiries',
    'verified_reviews',
    'special_date_reminders',
    'saved_addresses',
    'vendors',
    'portal_notifications',
    'security_audit_log'
  ]
  loop
    if exists (
      select 1 from information_schema.tables
      where table_schema = 'public' and table_name = tbl
    ) then
      execute format('delete from public.%I', tbl);
    end if;
  end loop;
end;
$$;

-- ----------------------------------------------------------------------------
-- STEP 2: TRANSFER ADMIN OWNERSHIP TO ACTUAL OWNER & REMOVE DEVELOPER ADMIN
-- ----------------------------------------------------------------------------
-- >>> ACTUAL OWNER EMAIL PRE-FILLED — EDIT DEVELOPER EMAIL IF NEEDED <<<
do $$
declare
  v_owner_email text := 'ezeevent039@gmail.com';
  v_dev_email   text := 'REPLACE_WITH_YOUR_DEV_GMAIL@gmail.com';
  v_owner_id    uuid;
begin
  -- Ensure the actual owner already has an account in auth.users
  select id into v_owner_id
  from auth.users
  where lower(email) = lower(trim(v_owner_email))
  limit 1;

  if v_owner_id is null then
    raise exception 'Owner email "%" was not found in Supabase Authentication -> Users. Create the owner user first so you do not get locked out of Admin!', v_owner_email;
  end if;

  -- Upsert & promote actual owner as active Admin
  insert into public.profiles (id, email, name, role, is_active)
  values (v_owner_id, lower(trim(v_owner_email)), 'EZE Studio Owner', 'admin', true)
  on conflict (id) do update
    set role = 'admin',
        is_active = true,
        email = lower(trim(v_owner_email));

  -- Remove admin access from developer Gmail (and any other test admins)
  update public.profiles
  set role = 'customer',
      is_active = false
  where id <> v_owner_id
    and (role = 'admin' or lower(email) = lower(trim(v_dev_email)));

  -- Reassign any uploaded Supabase Storage files (product/banner images) to the new Owner
  -- so deleting old developer/test auth.users NEVER fails and ZERO images are lost!
  update storage.objects
  set owner = v_owner_id,
      owner_id = v_owner_id::text
  where owner is not null and owner <> v_owner_id;

  -- Clear any remaining audit references pointing to old users
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'product_classification_audit') then
    update public.product_classification_audit
    set admin_user_id = v_owner_id
    where admin_user_id is not null and admin_user_id <> v_owner_id;
  end if;

  -- Remove test customer/developer profiles (keeps ONLY the new Owner profile)
  delete from public.profiles
  where id <> v_owner_id;

  -- Cleanly delete all old test & developer users from Supabase Auth (keeps ONLY ezeevent039@gmail.com)
  delete from auth.users
  where id <> v_owner_id;

  -- Refresh official business_profile email & address in site_settings (preserves any saved UPI/QR)
  update public.site_settings
  set value = coalesce(value, '{}'::jsonb) || jsonb_build_object(
    'email', 'ezeevent039@gmail.com',
    'location', 'Konisi Ramharinagar, Gaurishankar, Berhampur - 761008, Odisha, India'
  )
  where key = 'business_profile';

  raise notice 'SUCCESS: "%" is now the ONLY active Admin!', v_owner_email;
end;
$$;

-- ----------------------------------------------------------------------------
-- STEP 3: FINAL VERIFICATION REPORT (CHECK OUTPUT TABLE BELOW)
-- ----------------------------------------------------------------------------
select 'bookings (should be 0)' as check_item, count(*)::text as result from public.bookings
union all
select 'payments (should be 0)', count(*)::text from public.payments
union all
select 'custom_enquiries (should be 0)', count(*)::text from public.custom_enquiries
union all
select 'vendors (should be 0)', count(*)::text from public.vendors
union all
select 'products (PRESERVED)', count(*)::text from public.products
union all
select 'active_admins', coalesce(string_agg(email, ', '), 'NONE') from public.profiles where role = 'admin' and is_active = true;
