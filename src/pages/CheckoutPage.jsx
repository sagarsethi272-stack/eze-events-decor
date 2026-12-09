import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  CreditCard,
  Smartphone,
  Banknote,
  Calendar,
  MapPin,
  Sparkles,
  CheckCircle2,
  Plus,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useProducts } from '../context/ProductContext';
import {
  BUSINESS_CONFIG,
  formatPriceINR,
  isEnquiryPrice,
} from '../config/businessConfig';
import { createBooking } from '../services/bookingStore';
import { launchEzeRazorpayCheckout } from '../services/razorpayService';
import { fetchOwnerUpiConfig, saveBookingUpiUtr } from '../services/paymentSettingsStore';
import UpiPaymentCard from '../components/UpiPaymentCard';

const TIME_SLOTS = [
  '09:00 AM – 11:00 AM',
  '11:00 AM – 01:00 PM',
  '02:00 PM – 04:00 PM',
  '04:00 PM – 06:00 PM',
  '06:00 PM – 08:00 PM',
  '08:00 PM – 10:00 PM (Surprise Slot)',
];

export default function CheckoutPage() {
  const { cartItems, subtotal, total, hasEnquiryItems, addToCart, clearCart } = useCart();
  const { user, profile, savedAddresses } = useAuth();
  const { activeCategories, getProductsByFilter } = useProducts();
  const navigate = useNavigate();

  // Quick package picker when user visits /checkout directly with empty cart
  const [quickCatSlug, setQuickCatSlug] = useState(activeCategories[0]?.slug || '');
  const selectedQuickCat = activeCategories.find((c) => c.slug === quickCatSlug);
  const [quickSubSlug, setQuickSubSlug] = useState('');
  const quickMatchingProducts = useMemo(() => {
    const exact = getProductsByFilter(quickCatSlug, quickSubSlug || null);
    return exact.length ? exact : getProductsByFilter(quickCatSlug, null);
  }, [quickCatSlug, quickSubSlug, getProductsByFilter]);

  const initialDate = cartItems.find((i) => i.eventDate)?.eventDate || '';
  const initialTime = cartItems.find((i) => i.eventTime)?.eventTime || TIME_SLOTS[3];

  const [form, setForm] = useState({
    customerName: profile?.name || '',
    customerPhone: profile?.phone || '',
    customerEmail: profile?.email || user?.email || '',
    eventDate: initialDate,
    eventTime: initialTime,
    address: profile?.address || '',
    city: profile?.city || BUSINESS_CONFIG.defaultCity,
    pincode: profile?.pincode || '',
    customizationNotes: '',
    paymentMethod: 'cod',
    upiUtr: '',
  });

  const [ownerUpi, setOwnerUpi] = useState({
    ownerUpiId: '',
    ownerUpiName: BUSINESS_CONFIG.name,
    ownerQrUrl: '',
  });

  useEffect(() => {
    fetchOwnerUpiConfig().then(setOwnerUpi);
  }, []);

  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey] = useState(() => `eze-req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  const applySavedAddress = (addr) => {
    setForm((prev) => ({
      ...prev,
      address: addr.full_address,
      city: addr.city || BUSINESS_CONFIG.defaultCity,
      pincode: addr.pincode || '',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrors({});
    setGlobalError('');
    setPaymentNote('');

    const cleanUtr = String(form.upiUtr || '').trim().toUpperCase();
    const combinedNotes = cleanUtr
      ? `${(form.customizationNotes || '').trim()}${form.customizationNotes?.trim() ? ' | ' : ''}[UPI UTR: ${cleanUtr}]`
      : form.customizationNotes;

    const payload = {
      ...form,
      customizationNotes: combinedNotes,
      items: cartItems,
      idempotencyKey,
    };

    const { booking, errors: fieldErrors, error } = await createBooking(payload, user);

    if (fieldErrors) {
      setErrors(fieldErrors);
      setGlobalError(error || 'Please correct the highlighted fields.');
      setSubmitting(false);
      return;
    }

    if (error || !booking) {
      setGlobalError(error || 'Unable to submit booking right now.');
      setSubmitting(false);
      return;
    }

    if (cleanUtr) {
      await saveBookingUpiUtr({
        bookingId: booking.id,
        bookingReference: booking.booking_reference,
        utr: cleanUtr,
      });
    }

    // Direct UPI QR flow (0% fee, no Razorpay required) OR Razorpay gateway if enabled
    const hasDirectUpi = Boolean(ownerUpi.ownerUpiId || ownerUpi.ownerQrUrl);
    const isRazorpayEnabled =
      String(import.meta.env.VITE_PAYMENT_GATEWAY_ENABLED || '').toLowerCase() === 'true' &&
      Boolean(import.meta.env.VITE_RAZORPAY_KEY_ID);

    let gatewayNotice = '';
    let finalBooking = booking;

    if (form.paymentMethod === 'upi' && hasDirectUpi && !isRazorpayEnabled) {
      gatewayNotice = cleanUtr
        ? `Your UPI UTR (${cleanUtr}) has been saved! Payment Status stays Pending until our owner verifies the UPI transfer in their bank account.`
        : 'Booking saved! Scan the Official UPI QR Code or use the UPI ID below to complete payment and enter your 12-digit UTR number.';
    } else if (
      (form.paymentMethod === 'online' || form.paymentMethod === 'upi') &&
      booking.total > 0 &&
      !booking.has_enquiry_items
    ) {
      const rzpResult = await launchEzeRazorpayCheckout(booking);
      gatewayNotice = rzpResult.notice || '';
      if (rzpResult.paid) {
        finalBooking = { ...booking, payment_status: 'Paid' };
      }
    }

    clearCart();
    navigate(`/booking-confirmation/${finalBooking.booking_reference}`, {
      state: { booking: finalBooking, gatewayNotice, submittedUtr: cleanUtr },
    });
  };

  const minDate = new Date().toISOString().split('T')[0];

  return (
    <div className="section-block" style={{ paddingBottom: 112 }}>
      <div className="container">
        <div className="section-head">
          <div>
            <span className="section-eyebrow">
              <Sparkles size={13} />
              Event Booking &amp; Checkout
            </span>
            <h1 className="section-title">Complete Your Celebration Booking</h1>
            <p className="section-subtitle">
              Serving Berhampur, Odisha &amp; Kolkata (subject to date &amp; location availability
              confirmation). Choose full Online/UPI payment or Cash on Delivery / Pay at Event — no
              compulsory 30% advance.
            </p>
          </div>
        </div>

        {/* If cart is empty, let customer pick Category -> Subcategory -> Decoration directly right here! */}
        {cartItems.length === 0 && (
          <div className="card-panel" style={{ marginBottom: 28, background: 'var(--grad-soft-festive)' }}>
            <h2 style={{ margin: '0 0 8px', fontSize: '1.3rem' }}>
              Step 1: Select a Decoration Package to Book
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: '0.88rem', color: 'var(--eze-muted)' }}>
              Your cart is currently empty. Choose a main category and subcategory below to add a
              setup straight into your booking.
            </p>
            <div className="form-grid" style={{ marginBottom: 16 }}>
              <div className="form-field">
                <label className="form-label">Main Category (20 Categories)</label>
                <select
                  className="form-select"
                  value={quickCatSlug}
                  onChange={(e) => {
                    setQuickCatSlug(e.target.value);
                    setQuickSubSlug('');
                  }}
                >
                  {activeCategories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Subcategory</label>
                <select
                  className="form-select"
                  value={quickSubSlug}
                  onChange={(e) => setQuickSubSlug(e.target.value)}
                >
                  <option value="">All Subcategories</option>
                  {(selectedQuickCat?.subcategories || []).map((s) => (
                    <option key={s.compositeKey} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid-3">
              {quickMatchingProducts.slice(0, 3).map((prod) => (
                <div
                  key={prod.id}
                  style={{
                    background: '#fff',
                    borderRadius: 16,
                    padding: 12,
                    border: '1px solid var(--eze-border)',
                    display: 'flex',
                    gap: 12,
                    alignItems: 'center',
                  }}
                >
                  <img
                    src={prod.image_url}
                    alt={prod.name}
                    style={{ width: 64, height: 64, borderRadius: 12, objectFit: 'cover' }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{prod.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--eze-pink-dark)', fontWeight: 700 }}>
                      {formatPriceINR(prod.price)}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => addToCart(prod, { quantity: 1 })}
                  >
                    <Plus size={14} />
                    Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="checkout-layout">
          {/* Left: Event Details, Customer Info & Payment Method */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {/* Event Schedule & Customer Info */}
            <div className="card-panel">
              <h2 style={{ margin: '0 0 18px', fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Calendar size={20} color="#E11D74" />
                Event Schedule &amp; Customer Details
              </h2>

              <div className="form-grid">
                <div className="form-field">
                  <label className="form-label">Event Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    min={minDate}
                    required
                    value={form.eventDate}
                    onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                  />
                  {errors.eventDate && <span className="form-error">{errors.eventDate}</span>}
                </div>

                <div className="form-field">
                  <label className="form-label">Preferred Setup Time *</label>
                  <select
                    className="form-select"
                    required
                    value={form.eventTime}
                    onChange={(e) => setForm({ ...form, eventTime: e.target.value })}
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                  {errors.eventTime && <span className="form-error">{errors.eventTime}</span>}
                </div>

                <div className="form-field">
                  <label className="form-label">Full Name *</label>
                  <input
                    className="form-input"
                    required
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    placeholder="e.g., Subham Panda"
                  />
                  {errors.customerName && <span className="form-error">{errors.customerName}</span>}
                </div>

                <div className="form-field">
                  <label className="form-label">Mobile Number (+91) *</label>
                  <input
                    className="form-input"
                    required
                    value={form.customerPhone}
                    onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                    placeholder="10-digit Indian mobile"
                  />
                  {errors.customerPhone && <span className="form-error">{errors.customerPhone}</span>}
                </div>

                <div className="form-field form-field--full">
                  <label className="form-label">Email Address *</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={form.customerEmail}
                    onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                    placeholder="you@example.com"
                  />
                  {errors.customerEmail && <span className="form-error">{errors.customerEmail}</span>}
                </div>
              </div>
            </div>

            {/* Event Venue Address */}
            <div className="card-panel">
              <h2 style={{ margin: '0 0 14px', fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={20} color="#7C3AED" />
                Indian Event Address &amp; PIN Code
              </h2>

              {savedAddresses.length > 0 && (
                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--eze-muted)', marginBottom: 6 }}>
                    Quick-fill from Saved Addresses:
                  </div>
                  <div className="chip-row">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        className="chip"
                        onClick={() => applySavedAddress(addr)}
                      >
                        {addr.label}: {addr.city} ({addr.pincode})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="form-grid">
                <div className="form-field form-field--full">
                  <label className="form-label">Full Event Address (Flat / House / Venue / Landmark) *</label>
                  <textarea
                    rows={3}
                    className="form-textarea"
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="House/Flat No., Street, Locality, Landmark..."
                  />
                  {errors.address && <span className="form-error">{errors.address}</span>}
                </div>

                <div className="form-field">
                  <label className="form-label">City * (Default: Berhampur)</label>
                  <select
                    className="form-select"
                    required
                    value={
                      BUSINESS_CONFIG.serviceCities.includes(form.city)
                        ? form.city
                        : '__other__'
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '__other__') {
                        setForm({ ...form, city: '' });
                      } else {
                        setForm({ ...form, city: val });
                      }
                    }}
                  >
                    {BUSINESS_CONFIG.serviceCities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    <option value="__other__">Other City (Type Manually)</option>
                  </select>
                  {!BUSINESS_CONFIG.serviceCities.includes(form.city) && (
                    <input
                      className="form-input"
                      style={{ marginTop: 8 }}
                      required
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder="Enter your city / town name"
                    />
                  )}
                  {errors.city && <span className="form-error">{errors.city}</span>}
                </div>

                <div className="form-field">
                  <label className="form-label">PIN Code (6 digits) *</label>
                  <input
                    className="form-input"
                    required
                    maxLength={6}
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '') })}
                    placeholder="e.g., 760001"
                  />
                  {errors.pincode && <span className="form-error">{errors.pincode}</span>}
                </div>

                <div className="form-field form-field--full">
                  <label className="form-label">Customisation Instructions (Optional)</label>
                  <textarea
                    rows={3}
                    className="form-textarea"
                    value={form.customizationNotes}
                    onChange={(e) => setForm({ ...form, customizationNotes: e.target.value })}
                    placeholder="Preferred colours, name/age on banner, room entry timing, surprise coordination notes..."
                  />
                </div>
              </div>
            </div>

            {/* Indian Payment Options (Full Online / UPI / COD — NO compulsory 30% advance) */}
            <div className="card-panel">
              <h2 style={{ margin: '0 0 8px', fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={20} color="#16A34A" />
                Choose Payment Method
              </h2>
              <p style={{ margin: '0 0 16px', fontSize: '0.86rem', color: 'var(--eze-muted)' }}>
                No compulsory 30% advance payment. Payments are only marked <strong>Paid</strong>{' '}
                after verified server-side gateway confirmation or authorised admin confirmation.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  {
                    id: 'cod',
                    title: 'Cash on Delivery / Pay at Event',
                    desc: 'Pay full confirmed amount at the venue via Cash or UPI upon decorator setup. Ideal for both fixed-price and enquiry-priced setups.',
                    icon: Banknote,
                  },
                  {
                    id: 'upi',
                    title: 'Direct UPI Payment (QR Code / GPay / PhonePe / Paytm)',
                    desc: 'Scan our official UPI QR or pay directly to our Business UPI ID (0% gateway fee) and optionally enter your 12-digit UTR number.',
                    icon: Smartphone,
                  },
                  {
                    id: 'online',
                    title: 'Full Online Payment (Card / NetBanking / Razorpay)',
                    desc: 'Pay full confirmed INR amount securely online through the Razorpay payment gateway.',
                    icon: CreditCard,
                  },
                ].map(({ id, title, desc, icon: Icon }) => {
                  const selected = form.paymentMethod === id;
                  return (
                    <label
                      key={id}
                      style={{
                        display: 'flex',
                        gap: 12,
                        alignItems: 'flex-start',
                        padding: 15,
                        borderRadius: 16,
                        cursor: 'pointer',
                        border: selected
                          ? '2px solid var(--eze-pink)'
                          : '1.5px solid var(--eze-border)',
                        background: selected ? 'var(--eze-pink-soft)' : '#fff',
                      }}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={id}
                        checked={selected}
                        onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                        style={{ marginTop: 4 }}
                      />
                      <Icon size={20} color={selected ? '#BE125D' : '#5B4F6E'} style={{ flexShrink: 0, marginTop: 2 }} />
                      <div>
                        <strong style={{ display: 'block', fontSize: '0.94rem' }}>{title}</strong>
                        <span style={{ fontSize: '0.82rem', color: 'var(--eze-muted)' }}>{desc}</span>
                      </div>
                    </label>
                  );
                })}

                {form.paymentMethod === 'upi' && (
                  <div style={{ marginTop: 6 }}>
                    <UpiPaymentCard
                      ownerUpiId={ownerUpi.ownerUpiId}
                      ownerUpiName={ownerUpi.ownerUpiName}
                      ownerQrUrl={ownerUpi.ownerQrUrl}
                      amount={total}
                      utrValue={form.upiUtr}
                      onUtrChange={(val) => setForm((prev) => ({ ...prev, upiUtr: val }))}
                      compact
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Order Review Summary */}
          <aside className="card-panel" style={{ position: 'sticky', top: 136 }}>
            <h2 style={{ margin: '0 0 14px', fontSize: '1.28rem' }}>Order Review</h2>

            {cartItems.length === 0 ? (
              <p style={{ color: 'var(--eze-muted)', fontSize: '0.88rem' }}>
                Add at least one decoration package above or{' '}
                <Link to="/categories" style={{ color: 'var(--eze-pink-dark)', fontWeight: 700 }}>
                  browse categories
                </Link>
                .
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
                {cartItems.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      gap: 10,
                      alignItems: 'center',
                      paddingBottom: 10,
                      borderBottom: '1px solid var(--eze-border)',
                    }}
                  >
                    <img
                      src={item.image_url}
                      alt={item.name}
                      onError={(e) => {
                        if (e.currentTarget.dataset.fallbackApplied) return;
                        e.currentTarget.dataset.fallbackApplied = '1';
                        e.currentTarget.src = '/images/hero-royal-celebration.jpg';
                      }}
                      style={{ width: 52, height: 52, borderRadius: 10, objectFit: 'cover' }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{item.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--eze-muted)' }}>
                        {item.category_name}
                        {item.subcategory_name ? ` • ${item.subcategory_name}` : ''} • Qty {item.quantity}
                      </div>
                    </div>
                    <strong style={{ fontSize: '0.84rem', color: 'var(--eze-pink-dark)' }}>
                      {isEnquiryPrice(item.price)
                        ? 'Enquiry'
                        : formatPriceINR(item.price * item.quantity)}
                    </strong>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.9rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--eze-muted)' }}>Subtotal</span>
                <strong>{subtotal > 0 ? formatPriceINR(subtotal) : 'Price on enquiry'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--eze-muted)' }}>Payment Method</span>
                <strong style={{ textTransform: 'uppercase' }}>
                  {form.paymentMethod === 'cod' ? 'Pay at Event / COD' : form.paymentMethod}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--eze-muted)' }}>Initial Payment Status</span>
                <span className="status-pill status-pill--pending">Pending</span>
              </div>
              <div
                style={{
                  borderTop: '1px solid var(--eze-border)',
                  paddingTop: 12,
                  marginTop: 6,
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '1.1rem',
                }}
              >
                <strong>Full Payable Amount</strong>
                <strong style={{ color: 'var(--eze-pink-dark)' }}>
                  {total > 0 ? formatPriceINR(total) : 'Price on enquiry'}
                </strong>
              </div>
            </div>

            {hasEnquiryItems && (
              <div
                style={{
                  marginTop: 12,
                  padding: 10,
                  borderRadius: 12,
                  background: '#fff7ed',
                  color: '#9a3412',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                }}
              >
                Includes &ldquo;Price on enquiry&rdquo; decoration(s). Our team will confirm exact
                INR quote &amp; availability before execution.
              </div>
            )}

            {errors.items && <p className="form-error" style={{ marginTop: 10 }}>{errors.items}</p>}
            {globalError && <p className="form-error" style={{ marginTop: 10 }}>{globalError}</p>}
            {paymentNote && (
              <p style={{ color: '#9a3412', fontSize: '0.82rem', marginTop: 10 }}>{paymentNote}</p>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 18 }}
              disabled={submitting || cartItems.length === 0}
            >
              <CheckCircle2 size={17} />
              {submitting ? 'Submitting Booking...' : 'Confirm & Submit Booking'}
            </button>

            <p style={{ marginTop: 12, fontSize: '0.76rem', color: 'var(--eze-muted)', textAlign: 'center' }}>
              Service across Odisha &amp; Kolkata is subject to date and PIN availability confirmation.
            </p>
          </aside>
        </form>
      </div>
    </div>
  );
}
