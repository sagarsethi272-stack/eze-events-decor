import { requestOnlinePaymentOrder, verifyOnlinePaymentServerSide } from './bookingStore';

export function loadRazorpayCheckoutScript() {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function isUuid(val) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(val || ''));
}

/**
 * Full Razorpay Online / UPI Checkout flow for EZE EVENTS & DECOR:
 * 1. Creates authoritative order via Supabase Edge Function `create-payment-order`
 * 2. Loads & opens official Razorpay Checkout modal (Cards / UPI / NetBanking / Wallets)
 * 3. Verifies signature server-side via `verify-payment` Edge Function before marking Paid
 * NEVER marks payment as Paid without verified server confirmation.
 * Presents clean customer-friendly guidance if live Razorpay gateway is not yet enabled.
 */
export async function launchEzeRazorpayCheckout(booking) {
  const friendlyPendingNotice =
    'Your booking has been saved with Payment Status: Pending. Once our Berhampur desk confirms date & location availability, you will receive our official Razorpay / UPI payment link (or you may settle at the event).';

  if (!booking?.id || !isUuid(booking.id)) {
    return {
      paid: false,
      gatewayPending: true,
      notice: friendlyPendingNotice,
    };
  }

  const { order, error: orderErr } = await requestOnlinePaymentOrder(booking.id);
  if (orderErr || !order?.order_id) {
    return {
      paid: false,
      gatewayPending: true,
      notice: friendlyPendingNotice,
    };
  }

  const loaded = await loadRazorpayCheckoutScript();
  if (!loaded || !window.Razorpay) {
    return {
      paid: false,
      gatewayPending: true,
      notice:
        'Unable to open the Razorpay checkout popup right now. Your booking is safely saved with Payment Status: Pending — our team will send your verified payment link shortly.',
    };
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const rzp = new window.Razorpay({
      key: order.key_id || import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: order.amount,
      currency: order.currency || 'INR',
      name: 'EZE EVENTS & DECOR',
      description: `Celebration Booking ${booking.booking_reference}`,
      order_id: order.order_id,
      prefill: {
        name: booking.customer_name,
        email: booking.customer_email,
        contact: booking.customer_phone,
        ...(booking.payment_method === 'upi' ? { method: 'upi' } : {}),
      },
      notes: {
        booking_reference: booking.booking_reference,
        city: booking.city || '',
      },
      theme: {
        color: '#E11D74',
      },
      modal: {
        ondismiss: () => {
          finish({
            paid: false,
            gatewayPending: true,
            notice:
              'Razorpay checkout was closed before payment completed. Your booking remains safely saved with Payment Status: Pending — you can retry payment below.',
          });
        },
      },
      handler: async (response) => {
        const verification = await verifyOnlinePaymentServerSide({
          booking_id: booking.id,
          booking_reference: booking.booking_reference,
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        });

        if (!verification.verified) {
          finish({
            paid: false,
            gatewayPending: true,
            notice:
              'Online payment verification is pending server confirmation. Our Berhampur desk will reconcile your booking shortly.',
          });
          return;
        }

        finish({
          paid: true,
          paymentId: response.razorpay_payment_id,
          notice: `Razorpay payment verified (${response.razorpay_payment_id}).`,
        });
      },
    });

    rzp.on('payment.failed', (resp) => {
      const reason = resp?.error?.description || 'Payment did not complete.';
      finish({
        paid: false,
        gatewayPending: true,
        notice: `Online payment failed: ${reason} Your booking is saved as Pending — you can retry payment below or pay at the event.`,
      });
    });

    rzp.open();
  });
}
