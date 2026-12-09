// Supabase Edge Function: verify-payment
// Verifies online payment signatures server-side (e.g., Razorpay HMAC-SHA256)
// before updating payments & bookings to 'Paid'.
// Never trust client-side payment status alone.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function computeHmacSha256(secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const razorpaySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!razorpaySecret) {
      return new Response(
        JSON.stringify({
          verified: false,
          error: 'Payment gateway secret is not configured on the server.',
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { booking_id, booking_reference, razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      await req.json();

    if (!booking_id || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return new Response(
        JSON.stringify({ verified: false, error: 'Missing payment verification parameters.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const expectedSignature = await computeHmacSha256(
      razorpaySecret,
      `${razorpay_order_id}|${razorpay_payment_id}`
    );

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    if (expectedSignature !== razorpay_signature) {
      await supabase
        .from('payments')
        .update({ payment_status: 'Failed', gateway_payment_id: razorpay_payment_id })
        .eq('booking_id', booking_id);

      await supabase
        .from('bookings')
        .update({ payment_status: 'Failed' })
        .eq('id', booking_id);

      return new Response(
        JSON.stringify({ verified: false, error: 'Invalid payment signature.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const verifiedAt = new Date().toISOString();

    await supabase
      .from('payments')
      .update({
        payment_status: 'Paid',
        gateway_order_id: razorpay_order_id,
        gateway_payment_id: razorpay_payment_id,
        verified_by: 'server:razorpay-hmac',
        verified_at: verifiedAt,
      })
      .eq('booking_id', booking_id);

    await supabase
      .from('bookings')
      .update({ payment_status: 'Paid' })
      .eq('id', booking_id);

    return new Response(
      JSON.stringify({ verified: true, booking_reference, verified_at: verifiedAt }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ verified: false, error: err instanceof Error ? err.message : 'Verification error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
