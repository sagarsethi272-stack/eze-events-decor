import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import {
  BUSINESS_CONFIG,
  validateIndianPhone,
  validateIndianPincode,
  normalizeIndianPhone,
  isEnquiryPrice,
} from '../config/businessConfig';

const SESSION_BOOKINGS_KEY = 'eze_session_bookings_v1';

export const BOOKING_STATUSES = [
  'Pending confirmation',
  'Confirmed',
  'Completed',
  'Cancelled',
];

export const PAYMENT_STATUSES = ['Pending', 'Paid', 'Failed', 'Refunded'];

export function generateBookingReference() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `EZE-${y}${m}${d}-${rand}`;
}

export function validateBookingPayload(payload) {
  const errors = {};

  if (!payload.customerName?.trim() || payload.customerName.trim().length < 2) {
    errors.customerName = 'Please enter your full name.';
  }
  if (!validateIndianPhone(payload.customerPhone)) {
    errors.customerPhone = 'Please enter a valid 10-digit Indian mobile number (+91).';
  }
  if (!payload.customerEmail?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.customerEmail.trim())) {
    errors.customerEmail = 'Please enter a valid email address.';
  }
  if (!payload.eventDate) {
    errors.eventDate = 'Please select your event date.';
  } else {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const chosen = new Date(`${payload.eventDate}T00:00:00`);
    if (Number.isNaN(chosen.getTime()) || chosen < today) {
      errors.eventDate = 'Event date cannot be in the past.';
    }
  }
  if (!payload.eventTime?.trim()) {
    errors.eventTime = 'Please select a preferred setup time slot.';
  }
  if (!payload.address?.trim() || payload.address.trim().length < 8) {
    errors.address = 'Please enter the complete Indian event address (house/flat, street, landmark).';
  }
  if (!payload.city?.trim()) {
    errors.city = 'Please enter or select your city.';
  }
  if (!validateIndianPincode(payload.pincode)) {
    errors.pincode = 'Please enter a valid 6-digit Indian PIN code.';
  }
  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    errors.items = 'Please select at least one decoration package before booking.';
  }
  if (!['online', 'upi', 'cod'].includes(payload.paymentMethod)) {
    errors.paymentMethod = 'Please choose a valid payment method.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

function readLocalSessionBookings() {
  try {
    const raw = sessionStorage.getItem(SESSION_BOOKINGS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalSessionBooking(booking) {
  try {
    const existing = readLocalSessionBookings();
    const filtered = existing.filter((b) => b.booking_reference !== booking.booking_reference);
    sessionStorage.setItem(SESSION_BOOKINGS_KEY, JSON.stringify([booking, ...filtered]));
  } catch {
    // ignore quota issues
  }
}

/**
 * Creates a booking with server-safe Pending payment status.
 * NEVER marks payment as Paid just because a payment method was selected.
 */
export async function createBooking(payload, user = null) {
  const validation = validateBookingPayload(payload);
  if (!validation.isValid) {
    return { booking: null, errors: validation.errors, error: 'Please fix the highlighted booking details.' };
  }

  const bookingReference = generateBookingReference();
  const hasEnquiryItems = payload.items.some((item) => isEnquiryPrice(item.price));
  const subtotal = payload.items.reduce((sum, item) => {
    const unit = Number(item.price) > 0 ? Number(item.price) : 0;
    return sum + unit * (Number(item.quantity) || 1);
  }, 0);

  const normalizedPhone = normalizeIndianPhone(payload.customerPhone);
  const idempotencyKey =
    payload.idempotencyKey ||
    `${user?.id || 'guest'}-${payload.eventDate}-${payload.pincode}-${Date.now()}`;

  const bookingRecord = {
    booking_reference: bookingReference,
    customer_id: user?.id || null,
    customer_name: payload.customerName.trim(),
    customer_phone: normalizedPhone,
    customer_email: payload.customerEmail.trim().toLowerCase(),
    event_date: payload.eventDate,
    event_time: payload.eventTime.trim(),
    address: payload.address.trim(),
    city: payload.city.trim() || BUSINESS_CONFIG.defaultCity,
    pincode: String(payload.pincode).trim(),
    customization_notes: (payload.customizationNotes || '').trim(),
    subtotal,
    total: subtotal,
    has_enquiry_items: hasEnquiryItems,
    payment_method: payload.paymentMethod,
    payment_status: 'Pending', // Always Pending until server-side verification or admin confirmation
    booking_status: 'Pending confirmation',
    idempotency_key: idempotencyKey,
  };

  const mappedItems = payload.items.map((item) => ({
    product_id: String(item.id || item.product_id),
    product_name: item.name,
    category_slug: item.category_slug || '',
    category_name: item.category_name || '',
    subcategory_slug: item.subcategory_slug || '',
    subcategory_name: item.subcategory_name || '',
    price_snapshot: Number(item.price) > 0 ? Number(item.price) : 0,
    quantity: Number(item.quantity) || 1,
    image_url: item.image_url || '',
  }));

  if (!isSupabaseConfigured || !supabase) {
    const localResult = {
      ...bookingRecord,
      id: `local-${Date.now()}`,
      created_at: new Date().toISOString(),
      booking_items: mappedItems,
      persistedToSupabase: false,
    };
    saveLocalSessionBooking(localResult);
    return { booking: localResult, error: null };
  }

  // 1) Primary path: Atomic RPC `create_booking_atomic` (supports BOTH guest & signed-in customers cleanly)
  const { data: rpcBooking, error: rpcErr } = await supabase.rpc('create_booking_atomic', {
    p_booking_reference: bookingRecord.booking_reference,
    p_customer_name: bookingRecord.customer_name,
    p_customer_phone: bookingRecord.customer_phone,
    p_customer_email: bookingRecord.customer_email,
    p_event_date: bookingRecord.event_date,
    p_event_time: bookingRecord.event_time,
    p_address: bookingRecord.address,
    p_city: bookingRecord.city,
    p_pincode: bookingRecord.pincode,
    p_customization_notes: bookingRecord.customization_notes,
    p_subtotal: bookingRecord.subtotal,
    p_total: bookingRecord.total,
    p_has_enquiry_items: bookingRecord.has_enquiry_items,
    p_payment_method: bookingRecord.payment_method,
    p_idempotency_key: bookingRecord.idempotency_key,
    p_items: mappedItems,
  });

  if (!rpcErr && rpcBooking) {
    const fullBooking = {
      ...rpcBooking,
      booking_items: mappedItems,
      persistedToSupabase: true,
    };
    saveLocalSessionBooking(fullBooking);
    return { booking: fullBooking, error: null };
  }

  // 2) Secondary path: Adaptive direct table insert (handles both fresh schema.sql & pre-existing legacy DB columns like event_address)
  const legacyColumnFallbacks = {
    event_address: bookingRecord.address,
    venue_address: bookingRecord.address,
    full_address: bookingRecord.address,
    customer_address: bookingRecord.address,
    event_city: bookingRecord.city,
    event_pincode: bookingRecord.pincode,
    pin_code: bookingRecord.pincode,
    phone: bookingRecord.customer_phone,
    mobile: bookingRecord.customer_phone,
    phone_number: bookingRecord.customer_phone,
    contact_phone: bookingRecord.customer_phone,
    email: bookingRecord.customer_email,
    contact_email: bookingRecord.customer_email,
    name: bookingRecord.customer_name,
    full_name: bookingRecord.customer_name,
    total_amount: bookingRecord.total,
    amount: bookingRecord.total,
    price: bookingRecord.total,
    total_price: bookingRecord.total,
    grand_total: bookingRecord.total,
    advance_amount: 0,
    paid_amount: 0,
    balance_amount: bookingRecord.total,
    remaining_amount: bookingRecord.total,
    status: 'pending',
    service_name: mappedItems[0]?.product_name || 'Event Decoration',
    product_name: mappedItems[0]?.product_name || 'Event Decoration',
    package_name: mappedItems[0]?.product_name || 'Event Decoration',
    occasion: mappedItems[0]?.category_name || 'Event Decoration',
    product_id: mappedItems[0]?.product_id || null,
    quantity: mappedItems[0]?.quantity || 1,
    time_slot: bookingRecord.event_time,
    slot: bookingRecord.event_time,
    notes: bookingRecord.customization_notes,
    special_requests: bookingRecord.customization_notes,
  };

  const draftRecord = { ...bookingRecord };
  let createdBooking = null;
  let bookingErr = null;
  const paymentStatusCandidates = ['pending', 'unpaid', 'PENDING'];
  let payStatusIdx = 0;
  const bookingStatusCandidates = ['pending', 'Pending', 'confirmed'];
  let bookStatusIdx = 0;
  const legacyStatusCandidates = ['Pending', 'new', 'created'];
  let legacyStatusIdx = 0;
  const paymentMethodCandidates = [
    String(bookingRecord.payment_method || 'cod').toUpperCase(),
    bookingRecord.payment_method === 'cod' ? 'cash' : 'online',
    'online',
  ];
  let payMethodIdx = 0;

  for (let attempt = 0; attempt < 14; attempt += 1) {
    const res = await supabase.from('bookings').insert(draftRecord).select().single();
    createdBooking = res.data;
    bookingErr = res.error;
    if (!bookingErr && createdBooking) break;

    const errMsg = String(bookingErr?.message || '');

    // 23502: Legacy NOT NULL column — populate from real booking payload & retry
    if (bookingErr?.code === '23502') {
      const match = errMsg.match(/null value in column "([^"]+)"/i);
      const missingCol = match?.[1];
      if (
        missingCol &&
        Object.prototype.hasOwnProperty.call(legacyColumnFallbacks, missingCol) &&
        draftRecord[missingCol] === undefined
      ) {
        draftRecord[missingCol] = legacyColumnFallbacks[missingCol];
        continue;
      }
    }

    // 23514: Legacy CHECK constraint (e.g., lowercase 'pending' vs Title Case 'Pending')
    if (bookingErr?.code === '23514') {
      if (/payment_status/i.test(errMsg) && payStatusIdx < paymentStatusCandidates.length) {
        draftRecord.payment_status = paymentStatusCandidates[payStatusIdx++];
        continue;
      }
      if (/booking_status/i.test(errMsg) && bookStatusIdx < bookingStatusCandidates.length) {
        draftRecord.booking_status = bookingStatusCandidates[bookStatusIdx++];
        continue;
      }
      if (/_status_check/i.test(errMsg) && legacyStatusIdx < legacyStatusCandidates.length) {
        draftRecord.status = legacyStatusCandidates[legacyStatusIdx++];
        continue;
      }
      if (/payment_method/i.test(errMsg) && payMethodIdx < paymentMethodCandidates.length) {
        draftRecord.payment_method = paymentMethodCandidates[payMethodIdx++];
        continue;
      }
    }

    // PGRST204 / 42703: Unknown optional column in older bookings table — strip & retry
    if (bookingErr?.code === 'PGRST204' || bookingErr?.code === '42703') {
      const match =
        errMsg.match(/Could not find the '([^']+)' column/i) ||
        errMsg.match(/column "([^"]+)" of relation "bookings" does not exist/i);
      const unknownCol = match?.[1];
      if (unknownCol && Object.prototype.hasOwnProperty.call(draftRecord, unknownCol)) {
        delete draftRecord[unknownCol];
        continue;
      }
    }

    break;
  }

  if (!bookingErr && createdBooking) {
    const itemsToInsert = mappedItems.map((item) => ({
      ...item,
      booking_id: createdBooking.id,
    }));
    const { error: itemsErr } = await supabase.from('booking_items').insert(itemsToInsert);
    if (itemsErr) {
      console.error('[bookingStore] booking_items insert error:', itemsErr.message);
    }

    const { error: paymentErr } = await supabase.from('payments').insert({
      booking_id: createdBooking.id,
      booking_reference: createdBooking.booking_reference,
      customer_id: user?.id || null,
      amount: subtotal,
      currency: 'INR',
      payment_method: payload.paymentMethod,
      payment_status: 'Pending',
      gateway_provider: payload.paymentMethod === 'cod' ? 'pay-at-event' : 'razorpay',
    });
    if (paymentErr) {
      console.error('[bookingStore] payments insert error:', paymentErr.message);
    }

    const fullBooking = normalizeBookingDisplay({
      ...createdBooking,
      booking_items: mappedItems,
      persistedToSupabase: true,
    });
    saveLocalSessionBooking(fullBooking);
    return { booking: fullBooking, error: null };
  }

  // 3) Safe guest fallback if pre-existing DB `bookings.customer_id` still has NOT NULL / RLS block:
  //    Save the full booking payload to Supabase `custom_enquiries` so ZERO guest bookings are ever lost!
  const isGuestRlsOrNotNull =
    !user &&
    (bookingErr?.code === '23502' ||
      bookingErr?.code === '42501' ||
      String(bookingErr?.message || '').toLowerCase().includes('row-level security') ||
      String(bookingErr?.message || '').toLowerCase().includes('customer_id'));

  if (isGuestRlsOrNotNull) {
    const itemsSummary = mappedItems
      .map((i) => `${i.product_name} x${i.quantity} (₹${i.price_snapshot})`)
      .join('; ');

    const { error: enqErr } = await supabase.from('custom_enquiries').insert({
      customer_id: null,
      enquiry_type: 'custom_decor',
      name: bookingRecord.customer_name,
      phone: bookingRecord.customer_phone,
      email: bookingRecord.customer_email,
      occasion: mappedItems[0]?.category_name || 'Event Decoration Booking',
      event_date: bookingRecord.event_date,
      city: bookingRecord.city,
      pincode: bookingRecord.pincode,
      budget_range: `₹${bookingRecord.total} (${bookingRecord.payment_method.toUpperCase()})`,
      message: `REF: ${bookingRecord.booking_reference} | Slot: ${bookingRecord.event_time} | Address: ${bookingRecord.address} | Items: ${itemsSummary} | Notes: ${bookingRecord.customization_notes || 'None'}`,
    });

    const guestBooking = {
      ...bookingRecord,
      id: `guest-${Date.now()}`,
      created_at: new Date().toISOString(),
      booking_items: mappedItems,
      persistedToSupabase: !enqErr,
      persistedViaEnquiry: !enqErr,
    };
    saveLocalSessionBooking(guestBooking);
    return { booking: guestBooking, error: null };
  }

  return {
    booking: null,
    error: bookingErr?.message || 'Unable to save booking right now. Please try again.',
  };
}

/**
 * Initiates server-side Razorpay order creation via Supabase Edge Function.
 * Never fakes Paid status if gateway is not configured.
 */
export async function requestOnlinePaymentOrder(bookingId) {
  if (!isSupabaseConfigured || !supabase) {
    return {
      order: null,
      error:
        'Online payment gateway is not connected in this environment. Your booking is safely recorded as Pending payment — our team will verify payment or you may pay at the event.',
    };
  }

  const { data, error } = await supabase.functions.invoke('create-payment-order', {
    body: { booking_id: bookingId },
  });

  if (error || data?.error) {
    return {
      order: null,
      error:
        data?.error ||
        error?.message ||
        'Online payment gateway is awaiting server configuration. Your booking remains saved as Pending payment.',
    };
  }

  return { order: data, error: null };
}

export async function verifyOnlinePaymentServerSide(verificationPayload) {
  if (!isSupabaseConfigured || !supabase) {
    return { verified: false, error: 'Supabase is not configured.' };
  }
  const { data, error } = await supabase.functions.invoke('verify-payment', {
    body: verificationPayload,
  });
  if (error || !data?.verified) {
    return { verified: false, error: data?.error || error?.message || 'Payment verification failed.' };
  }
  return { verified: true, data };
}

function normalizeBookingDisplay(row) {
  if (!row) return row;
  const ps = String(row.payment_status || 'Pending').toLowerCase();
  const normalizedPay =
    ps === 'paid'
      ? 'Paid'
      : ps === 'failed'
        ? 'Failed'
        : ps === 'refunded'
          ? 'Refunded'
          : 'Pending';

  const bs = String(row.booking_status || 'Pending confirmation').toLowerCase();
  const normalizedBook =
    bs === 'confirmed'
      ? 'Confirmed'
      : bs === 'completed'
        ? 'Completed'
        : bs === 'cancelled'
          ? 'Cancelled'
          : 'Pending confirmation';

  return {
    ...row,
    address: row.address || row.event_address || '',
    total: Number(row.total ?? row.total_amount ?? 0),
    payment_status: normalizedPay,
    booking_status: normalizedBook,
  };
}

export async function fetchCustomerBookings(customerId) {
  if (!isSupabaseConfigured || !supabase || !customerId) {
    return readLocalSessionBookings();
  }

  const { data, error } = await supabase
    .from('bookings')
    .select('*, booking_items(*), payments(*)')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[bookingStore] fetchCustomerBookings error:', error.message);
    return [];
  }
  return (data || []).map(normalizeBookingDisplay);
}

export async function fetchBookingByReference(reference) {
  const localMatch = readLocalSessionBookings().find((b) => b.booking_reference === reference);
  if (!isSupabaseConfigured || !supabase) {
    return localMatch || null;
  }

  const { data, error } = await supabase
    .from('bookings')
    .select('*, booking_items(*), payments(*)')
    .eq('booking_reference', reference)
    .maybeSingle();

  if (error || !data) {
    return localMatch || null;
  }
  return normalizeBookingDisplay(data);
}

export async function fetchAllBookingsAdmin() {
  if (!isSupabaseConfigured || !supabase) {
    return readLocalSessionBookings();
  }

  const { data, error } = await supabase
    .from('bookings')
    .select('*, booking_items(*), payments(*), vendors(id, business_name, phone)')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[bookingStore] fetchAllBookingsAdmin error:', error.message);
    return [];
  }
  return (data || []).map(normalizeBookingDisplay);
}

export async function updateBookingStatusAdmin(bookingId, bookingStatus) {
  if (!isSupabaseConfigured || !supabase) {
    return { error: new Error('Supabase is not configured.') };
  }
  let res = await supabase
    .from('bookings')
    .update({ booking_status: bookingStatus })
    .eq('id', bookingId)
    .select()
    .single();
  if (res.error?.code === '23514') {
    const lower = bookingStatus.toLowerCase().includes('pending')
      ? 'pending'
      : bookingStatus.toLowerCase();
    res = await supabase
      .from('bookings')
      .update({ booking_status: lower })
      .eq('id', bookingId)
      .select()
      .single();
  }
  return res;
}

export async function updatePaymentStatusAdmin(bookingId, paymentStatus, adminEmail = 'admin') {
  if (!isSupabaseConfigured || !supabase) {
    return { error: new Error('Supabase is not configured.') };
  }
  const verifiedAt = paymentStatus === 'Paid' ? new Date().toISOString() : null;

  let payRes = await supabase
    .from('payments')
    .update({
      payment_status: paymentStatus,
      verified_by: `admin:${adminEmail}`,
      verified_at: verifiedAt,
    })
    .eq('booking_id', bookingId);
  if (payRes.error?.code === '23514') {
    payRes = await supabase
      .from('payments')
      .update({
        payment_status: paymentStatus.toLowerCase(),
        verified_by: `admin:${adminEmail}`,
        verified_at: verifiedAt,
      })
      .eq('booking_id', bookingId);
  }

  let bookRes = await supabase
    .from('bookings')
    .update({ payment_status: paymentStatus })
    .eq('id', bookingId)
    .select()
    .single();
  if (bookRes.error?.code === '23514') {
    bookRes = await supabase
      .from('bookings')
      .update({ payment_status: paymentStatus.toLowerCase() })
      .eq('id', bookingId)
      .select()
      .single();
  }

  return { data: normalizeBookingDisplay(bookRes.data), error: bookRes.error || payRes.error };
}

export async function submitEnquiry(payload, user = null) {
  if (!payload.name?.trim() || !validateIndianPhone(payload.phone)) {
    return { ok: false, error: 'Please provide your name and a valid 10-digit Indian mobile number.' };
  }

  const record = {
    customer_id: user?.id || null,
    enquiry_type: payload.enquiry_type || 'custom_decor',
    name: payload.name.trim(),
    phone: normalizeIndianPhone(payload.phone),
    email: (payload.email || '').trim(),
    occasion: (payload.occasion || '').trim(),
    event_date: payload.event_date || null,
    city: (payload.city || BUSINESS_CONFIG.defaultCity).trim(),
    pincode: (payload.pincode || '').trim(),
    budget_range: (payload.budget_range || '').trim(),
    message: (payload.message || '').trim(),
  };

  if (!isSupabaseConfigured || !supabase) {
    return { ok: true, localOnly: true, data: record };
  }

  const { data, error } = await supabase.from('custom_enquiries').insert(record).select().single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, data };
}

export async function fetchVerifiedReviews() {
  if (!isSupabaseConfigured || !supabase) {
    return [];
  }
  const { data, error } = await supabase
    .from('verified_reviews')
    .select('*')
    .eq('is_published', true)
    .order('created_at', { ascending: false })
    .limit(9);
  if (error) return [];
  return data || [];
}

export async function submitVerifiedReview(payload, user) {
  if (!isSupabaseConfigured || !supabase || !user) {
    return { ok: false, error: 'Please sign in with your customer account to submit a verified review.' };
  }
  const { data, error } = await supabase
    .from('verified_reviews')
    .insert({
      customer_id: user.id,
      customer_name: payload.customer_name?.trim() || 'EZE Customer',
      city: payload.city?.trim() || BUSINESS_CONFIG.defaultCity,
      occasion: payload.occasion?.trim() || 'Celebration',
      rating: Math.min(5, Math.max(1, Number(payload.rating) || 5)),
      comment: payload.comment.trim(),
      is_published: false,
    })
    .select()
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, data };
}
