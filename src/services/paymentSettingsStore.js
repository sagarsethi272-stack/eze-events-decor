import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { BUSINESS_CONFIG } from '../config/businessConfig';

const LOCAL_PAYMENT_SETTINGS_KEY = 'eze_public_upi_settings_v1';

export function buildUpiDeepLink({ upiId, payeeName, amount = 0, note = '' }) {
  const pa = String(upiId || '').trim();
  if (!pa) return '';
  const pn = String(payeeName || BUSINESS_CONFIG.name).trim();
  const params = new URLSearchParams();
  params.set('pa', pa);
  params.set('pn', pn);
  params.set('cu', 'INR');
  if (Number(amount) > 0) {
    params.set('am', Number(amount).toFixed(2));
  }
  if (note) {
    params.set('tn', String(note).slice(0, 60));
  }
  return `upi://pay?${params.toString()}`;
}

export async function fetchOwnerUpiConfig() {
  let cached = null;
  try {
    const raw = localStorage.getItem(LOCAL_PAYMENT_SETTINGS_KEY);
    if (raw) cached = JSON.parse(raw);
  } catch {
    // ignore storage errors
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'business_profile')
      .maybeSingle();

    if (!error && data?.value) {
      const v = data.value;
      const publicConfig = {
        businessName: v.businessName || BUSINESS_CONFIG.name,
        ownerUpiId: String(v.ownerUpiId || '').trim(),
        ownerUpiName: String(v.ownerUpiName || v.ownerAccountHolder || v.businessName || BUSINESS_CONFIG.name).trim(),
        ownerQrUrl: String(v.ownerQrUrl || '').trim(),
      };
      try {
        localStorage.setItem(LOCAL_PAYMENT_SETTINGS_KEY, JSON.stringify(publicConfig));
      } catch {
        // ignore storage errors
      }
      return publicConfig;
    }
  }

  return (
    cached || {
      businessName: BUSINESS_CONFIG.name,
      ownerUpiId: '',
      ownerUpiName: BUSINESS_CONFIG.name,
      ownerQrUrl: '',
    }
  );
}

/**
 * Records the customer's submitted 12-digit UPI UTR / Transaction Reference
 * for Owner reconciliation in Admin -> Payments.
 * NEVER marks payment_status as Paid on its own — Owner verifies bank receipt first.
 */
export async function saveBookingUpiUtr({ bookingId, bookingReference, utr }) {
  const cleanUtr = String(utr || '').trim().toUpperCase();
  if (!cleanUtr || cleanUtr.length < 6) {
    return { ok: false, error: 'Please enter a valid UPI Transaction ID / 12-digit UTR number.' };
  }

  if (!isSupabaseConfigured || !supabase || !bookingId) {
    return { ok: true, utr: cleanUtr };
  }

  // Update payments.gateway_payment_id if a payments row exists (status stays Pending!)
  const { error: payErr } = await supabase
    .from('payments')
    .update({
      gateway_provider: 'direct-upi-qr',
      gateway_payment_id: cleanUtr,
    })
    .eq('booking_id', bookingId);

  // Also record UTR as a customer payment notification enquiry so Admin sees it even for guest bookings
  if (payErr) {
    await supabase.from('custom_enquiries').insert({
      customer_id: null,
      enquiry_type: 'upi_utr_submission',
      name: bookingReference || 'Customer',
      phone: '',
      occasion: `UPI Payment UTR for ${bookingReference || bookingId}`,
      message: `Customer submitted UPI UTR / Ref: ${cleanUtr} for Booking ${bookingReference || bookingId}. Verify in bank/UPI app before marking Paid.`,
    });
  }

  return { ok: true, utr: cleanUtr };
}
