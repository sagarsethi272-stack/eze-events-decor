// Supabase Edge Function: create-payment-order
// Creates an authoritative Razorpay order server-side from the booking total in Supabase.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID');
    const razorpaySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!razorpayKeyId || !razorpaySecret) {
      return new Response(
        JSON.stringify({ error: 'Online payment gateway credentials are not configured yet.' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { booking_id } = await req.json();
    if (!booking_id) {
      return new Response(JSON.stringify({ error: 'booking_id is required.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const { data: booking, error } = await supabase
      .from('bookings')
      .select('id, booking_reference, total, has_enquiry_items')
      .eq('id', booking_id)
      .single();

    if (error || !booking) {
      return new Response(JSON.stringify({ error: 'Booking not found.' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (booking.total <= 0 || booking.has_enquiry_items) {
      return new Response(
        JSON.stringify({ error: 'Enquiry-priced bookings cannot be charged online before quote confirmation.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const amountPaise = Math.round(Number(booking.total) * 100);
    const authHeader = 'Basic ' + btoa(`${razorpayKeyId}:${razorpaySecret}`);

    const orderRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: booking.booking_reference,
      }),
    });

    const orderData = await orderRes.json();
    if (!orderRes.ok) {
      return new Response(JSON.stringify({ error: orderData?.error?.description || 'Gateway order error' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: existingPay } = await supabase
      .from('payments')
      .select('id')
      .eq('booking_id', booking.id)
      .maybeSingle();

    if (existingPay?.id) {
      await supabase
        .from('payments')
        .update({
          gateway_provider: 'razorpay',
          gateway_order_id: orderData.id,
        })
        .eq('id', existingPay.id);
    } else {
      await supabase.from('payments').insert({
        booking_id: booking.id,
        booking_reference: booking.booking_reference,
        amount: booking.total,
        currency: 'INR',
        payment_method: 'online',
        payment_status: 'Pending',
        gateway_provider: 'razorpay',
        gateway_order_id: orderData.id,
      });
    }

    return new Response(
      JSON.stringify({
        order_id: orderData.id,
        amount: orderData.amount,
        currency: orderData.currency,
        key_id: razorpayKeyId,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unexpected server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
