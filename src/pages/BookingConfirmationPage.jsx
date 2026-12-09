import React, { useEffect, useState } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import {
  CheckCircle2,
  MessageCircle,
  Calendar,
  MapPin,
  ShieldCheck,
  ArrowRight,
  CreditCard,
} from 'lucide-react';
import { fetchBookingByReference } from '../services/bookingStore';
import { launchEzeRazorpayCheckout } from '../services/razorpayService';
import { fetchOwnerUpiConfig, saveBookingUpiUtr } from '../services/paymentSettingsStore';
import UpiPaymentCard from '../components/UpiPaymentCard';
import { formatPriceINR, formatIndianDate, buildWhatsAppUrl } from '../config/businessConfig';

export default function BookingConfirmationPage() {
  const { bookingReference } = useParams();
  const location = useLocation();
  const [booking, setBooking] = useState(location.state?.booking || null);
  const [gatewayNotice, setGatewayNotice] = useState(location.state?.gatewayNotice || '');
  const [retryingPayment, setRetryingPayment] = useState(false);
  const [ownerUpi, setOwnerUpi] = useState({ ownerUpiId: '', ownerUpiName: '', ownerQrUrl: '' });
  const [utrInput, setUtrInput] = useState(location.state?.submittedUtr || '');
  const [utrSubmitted, setUtrSubmitted] = useState(location.state?.submittedUtr || '');
  const [savingUtr, setSavingUtr] = useState(false);
  const [loading, setLoading] = useState(!location.state?.booking);

  useEffect(() => {
    fetchOwnerUpiConfig().then(setOwnerUpi);
  }, []);

  const handleSaveUtr = async () => {
    if (!booking || !utrInput.trim() || savingUtr) return;
    setSavingUtr(true);
    const res = await saveBookingUpiUtr({
      bookingId: booking.id,
      bookingReference: booking.booking_reference,
      utr: utrInput,
    });
    if (res.ok) {
      setUtrSubmitted(res.utr);
      setGatewayNotice(
        `UTR ${res.utr} submitted! Our owner will confirm receipt in their bank/UPI app and update Payment Status to Paid.`
      );
    } else if (res.error) {
      setGatewayNotice(res.error);
    }
    setSavingUtr(false);
  };

  const handleRetryOnlinePayment = async () => {
    if (!booking || retryingPayment) return;
    setRetryingPayment(true);
    const rzpResult = await launchEzeRazorpayCheckout(booking);
    setGatewayNotice(rzpResult.notice || '');
    if (rzpResult.paid) {
      setBooking((prev) => (prev ? { ...prev, payment_status: 'Paid' } : prev));
    }
    setRetryingPayment(false);
  };

  useEffect(() => {
    if (!booking && bookingReference) {
      fetchBookingByReference(bookingReference).then((found) => {
        setBooking(found);
        setLoading(false);
      });
    }
  }, [booking, bookingReference]);

  if (loading) {
    return (
      <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <p style={{ color: 'var(--eze-muted)' }}>Loading booking confirmation...</p>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <h1>Booking Reference Not Found</h1>
        <p style={{ color: 'var(--eze-muted)' }}>
          Reference <strong>{bookingReference}</strong> could not be located in this session. Sign
          in to view all bookings under your account.
        </p>
        <Link to="/account" className="btn btn-primary" style={{ marginTop: 12 }}>
          Go to My Bookings
        </Link>
      </div>
    );
  }

  return (
    <div className="section-block">
      <div className="container" style={{ maxWidth: 820 }}>
        <div className="card-panel" style={{ padding: 34 }}>
          <div style={{ textAlign: 'center', marginBottom: 26 }}>
            <CheckCircle2 size={54} color="#16A34A" style={{ margin: '0 auto 12px' }} />
            <span className="section-eyebrow">Booking Submitted</span>
            <h1 style={{ margin: '4px 0 8px', fontSize: 'clamp(1.7rem, 3vw, 2.3rem)' }}>
              Thank You, {booking.customer_name}!
            </h1>
            <p style={{ margin: 0, color: 'var(--eze-muted)' }}>
              Your celebration booking reference is{' '}
              <strong style={{ color: 'var(--eze-pink-dark)', fontSize: '1.08rem' }}>
                {booking.booking_reference}
              </strong>
            </p>
          </div>

          {gatewayNotice && (
            <div
              style={{
                padding: 16,
                borderRadius: 16,
                background: booking.payment_status === 'Paid' ? '#f0fdf4' : '#fff7ed',
                border:
                  booking.payment_status === 'Paid' ? '1px solid #86efac' : '1px solid #fed7aa',
                color: booking.payment_status === 'Paid' ? '#166534' : '#9a3412',
                fontSize: '0.88rem',
                fontWeight: 600,
                marginBottom: 20,
              }}
            >
              {gatewayNotice}
            </div>
          )}

          <div className="grid-2" style={{ marginBottom: 24 }}>
            <div style={{ padding: 16, borderRadius: 16, background: 'var(--eze-cream)' }}>
              <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <Calendar size={16} color="#E11D74" />
                Event Schedule
              </div>
              <div style={{ fontSize: '0.9rem' }}>
                <strong>Date:</strong> {formatIndianDate(booking.event_date)}
                <br />
                <strong>Time Slot:</strong> {booking.event_time}
                <br />
                <strong>Booking Status:</strong>{' '}
                <span className="status-pill status-pill--pending">{booking.booking_status}</span>
              </div>
            </div>

            <div style={{ padding: 16, borderRadius: 16, background: 'var(--eze-cream)' }}>
              <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <MapPin size={16} color="#7C3AED" />
                Venue &amp; Payment
              </div>
              <div style={{ fontSize: '0.9rem' }}>
                <strong>Location:</strong>{' '}
                {booking.address?.toLowerCase().includes((booking.city || '').toLowerCase())
                  ? `${booking.address} — ${booking.pincode}`
                  : `${booking.address}, ${booking.city} — ${booking.pincode}`}
                <br />
                <strong>Payment Method:</strong>{' '}
                {booking.payment_method === 'cod'
                  ? 'Cash on Delivery / Pay at Event'
                  : booking.payment_method.toUpperCase()}
                <br />
                <strong>Payment Status:</strong>{' '}
                <span
                  className={`status-pill ${
                    booking.payment_status === 'Paid'
                      ? 'status-pill--confirmed'
                      : booking.payment_status === 'Failed'
                        ? 'status-pill--cancelled'
                        : 'status-pill--pending'
                  }`}
                >
                  {booking.payment_status}
                </span>
              </div>
            </div>
          </div>

          {/* Booked Items */}
          <div style={{ marginBottom: 22 }}>
            <h3 style={{ margin: '0 0 10px' }}>Booked Decorations</h3>
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Decoration</th>
                    <th>Category / Subcategory</th>
                    <th>Qty</th>
                    <th>Price Snapshot</th>
                  </tr>
                </thead>
                <tbody>
                  {(booking.booking_items || []).map((item, idx) => (
                    <tr key={`${item.product_id}-${idx}`}>
                      <td><strong>{item.product_name}</strong></td>
                      <td>
                        {item.category_name}
                        {item.subcategory_name ? ` → ${item.subcategory_name}` : ''}
                      </td>
                      <td>{item.quantity}</td>
                      <td>{formatPriceINR(item.price_snapshot)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, fontSize: '1.08rem' }}>
              <strong>Total Amount</strong>
              <strong style={{ color: 'var(--eze-pink-dark)' }}>{formatPriceINR(booking.total)}</strong>
            </div>
          </div>

          {/* Direct UPI QR Payment Box (when UPI / Online chosen and not yet Paid) */}
          {(booking.payment_method === 'upi' || booking.payment_method === 'online') &&
            booking.payment_status !== 'Paid' &&
            Number(booking.total) > 0 &&
            !booking.has_enquiry_items &&
            (ownerUpi.ownerUpiId || ownerUpi.ownerQrUrl) && (
              <div style={{ marginBottom: 22 }}>
                <UpiPaymentCard
                  ownerUpiId={ownerUpi.ownerUpiId}
                  ownerUpiName={ownerUpi.ownerUpiName}
                  ownerQrUrl={ownerUpi.ownerQrUrl}
                  amount={booking.total}
                  bookingReference={booking.booking_reference}
                  utrValue={utrInput}
                  onUtrChange={setUtrInput}
                  onSubmitUtr={handleSaveUtr}
                  submittingUtr={savingUtr}
                  utrSubmitted={utrSubmitted}
                />
              </div>
            )}

          <div
            style={{
              padding: 14,
              borderRadius: 14,
              background: '#f5f3ff',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: '0.85rem',
              color: 'var(--eze-purple-deep)',
              marginBottom: 22,
            }}
          >
            <ShieldCheck size={20} style={{ flexShrink: 0 }} />
            <span>
              Our Berhampur booking coordinator will verify date &amp; location availability and
              update your booking status to <strong>Confirmed</strong>.
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
            {(booking.payment_method === 'online' ||
              (booking.payment_method === 'upi' &&
                String(import.meta.env.VITE_PAYMENT_GATEWAY_ENABLED || '').toLowerCase() === 'true')) &&
              booking.payment_status !== 'Paid' &&
              Number(booking.total) > 0 &&
              !booking.has_enquiry_items && (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={retryingPayment}
                  onClick={handleRetryOnlinePayment}
                >
                  <CreditCard size={17} />
                  {retryingPayment ? 'Opening Razorpay...' : 'Pay Online Now (Razorpay)'}
                </button>
              )}
            <a
              href={buildWhatsAppUrl('booking', {
                bookingReference: booking.booking_reference,
                city: booking.city,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp"
            >
              <MessageCircle size={17} />
              Share Reference on WhatsApp
            </a>
            <Link to="/account" className="btn btn-primary">
              View in My Bookings
              <ArrowRight size={16} />
            </Link>
            <Link to="/" className="btn btn-secondary">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
