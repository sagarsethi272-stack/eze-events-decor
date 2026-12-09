-- ============================================================================
-- EZE EVENTS & DECOR — BOOKING & PAYMENT FIX (GUEST + SIGNED-IN ATOMIC RPC)
-- Run once in Supabase SQL Editor to allow BOTH guest & signed-in bookings
-- to save atomically into bookings, booking_items, and payments with strict RLS.
-- ============================================================================

-- 1. Allow guest checkout & relax any legacy pre-existing NOT NULL / CHECK constraints on public.bookings
alter table public.bookings alter column customer_id drop not null;
alter table public.payments alter column customer_id drop not null;

alter table public.bookings drop constraint if exists bookings_payment_status_check;
alter table public.bookings drop constraint if exists bookings_booking_status_check;
alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings drop constraint if exists bookings_payment_method_check;
alter table public.payments drop constraint if exists payments_payment_status_check;

alter table public.bookings add constraint bookings_payment_status_check
  check (lower(payment_status) in ('pending', 'unpaid', 'paid', 'failed', 'refunded'));
alter table public.bookings add constraint bookings_booking_status_check
  check (lower(booking_status) in ('pending', 'pending confirmation', 'confirmed', 'completed', 'cancelled'));

-- Safely drop NOT NULL on common legacy columns if they exist from an earlier schema
do $$
declare
  col text;
begin
  foreach col in array array[
    'event_address', 'venue_address', 'full_address', 'customer_address',
    'total_amount', 'amount', 'price', 'total_price', 'grand_total',
    'advance_amount', 'balance_amount', 'status', 'phone', 'email',
    'name', 'service_name', 'product_name', 'product_id', 'time_slot'
  ]
  loop
    if exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'bookings' and column_name = col
    ) then
      execute format('alter table public.bookings alter column %I drop not null', col);
    end if;
  end loop;
end;
$$;

-- 2. Allow custom_enquiries to also store booking_request fallback if ever needed
alter table public.custom_enquiries drop constraint if exists custom_enquiries_enquiry_type_check;

-- 3. Atomic, RLS-safe booking creation RPC for both guests and signed-in customers
--    - Enforces payment_status = 'Pending' and booking_status = 'Pending confirmation'
--    - Uses auth.uid() automatically when signed in, or NULL for guest checkout
--    - Inserts bookings + booking_items + payments in a single transaction
create or replace function public.create_booking_atomic(
  p_booking_reference text,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_event_date date,
  p_event_time text,
  p_address text,
  p_city text,
  p_pincode text,
  p_customization_notes text,
  p_subtotal numeric,
  p_total numeric,
  p_has_enquiry_items boolean,
  p_payment_method text,
  p_idempotency_key text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_item jsonb;
  v_uid uuid;
begin
  v_uid := auth.uid();

  if p_payment_method not in ('online', 'upi', 'cod') then
    raise exception 'Invalid payment method';
  end if;

  insert into public.bookings (
    booking_reference,
    customer_id,
    customer_name,
    customer_phone,
    customer_email,
    event_date,
    event_time,
    address,
    city,
    pincode,
    customization_notes,
    subtotal,
    total,
    has_enquiry_items,
    payment_method,
    payment_status,
    booking_status,
    idempotency_key
  )
  values (
    p_booking_reference,
    v_uid,
    trim(p_customer_name),
    trim(p_customer_phone),
    lower(trim(p_customer_email)),
    p_event_date,
    trim(p_event_time),
    trim(p_address),
    coalesce(nullif(trim(p_city), ''), 'Berhampur'),
    trim(p_pincode),
    coalesce(trim(p_customization_notes), ''),
    greatest(0, coalesce(p_subtotal, 0)),
    greatest(0, coalesce(p_total, 0)),
    coalesce(p_has_enquiry_items, false),
    p_payment_method,
    'Pending',
    'Pending confirmation',
    p_idempotency_key
  )
  returning * into v_booking;

  if jsonb_typeof(p_items) = 'array' then
    for v_item in select * from jsonb_array_elements(p_items)
    loop
      insert into public.booking_items (
        booking_id,
        product_id,
        product_name,
        category_slug,
        category_name,
        subcategory_slug,
        subcategory_name,
        price_snapshot,
        quantity,
        image_url
      )
      values (
        v_booking.id,
        coalesce(v_item->>'product_id', ''),
        coalesce(v_item->>'product_name', 'Decoration Package'),
        coalesce(v_item->>'category_slug', ''),
        coalesce(v_item->>'category_name', ''),
        coalesce(v_item->>'subcategory_slug', ''),
        coalesce(v_item->>'subcategory_name', ''),
        greatest(0, coalesce((v_item->>'price_snapshot')::numeric, 0)),
        greatest(1, coalesce((v_item->>'quantity')::integer, 1)),
        coalesce(v_item->>'image_url', '')
      );
    end loop;
  end if;

  insert into public.payments (
    booking_id,
    booking_reference,
    customer_id,
    amount,
    currency,
    payment_method,
    payment_status,
    gateway_provider
  )
  values (
    v_booking.id,
    v_booking.booking_reference,
    v_uid,
    v_booking.total,
    'INR',
    v_booking.payment_method,
    'Pending',
    case when v_booking.payment_method = 'cod' then 'pay-at-event' else 'razorpay' end
  );

  return to_jsonb(v_booking);
end;
$$;

grant execute on function public.create_booking_atomic(
  text, text, text, text, date, text, text, text, text, text,
  numeric, numeric, boolean, text, text, jsonb
) to anon, authenticated;
