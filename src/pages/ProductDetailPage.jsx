import React, { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  Heart,
  ShoppingBag,
  CalendarCheck2,
  MessageCircle,
  CheckCircle2,
  MapPin,
  Sparkles,
  Plus,
  Minus,
} from 'lucide-react';
import { useProducts } from '../context/ProductContext';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/ProductCard';
import {
  BUSINESS_CONFIG,
  formatPriceINR,
  buildWhatsAppUrl,
  validateIndianPincode,
} from '../config/businessConfig';

const TIME_SLOTS = [
  '09:00 AM – 11:00 AM',
  '11:00 AM – 01:00 PM',
  '02:00 PM – 04:00 PM',
  '04:00 PM – 06:00 PM',
  '06:00 PM – 08:00 PM',
  '08:00 PM – 10:00 PM (Surprise Slot)',
];

export default function ProductDetailPage() {
  const { productSlug } = useParams();
  const navigate = useNavigate();
  const { getProductByIdOrSlug, getProductsByFilter } = useProducts();
  const { addToCart, isWishlisted, toggleWishlist } = useCart();

  const product = getProductByIdOrSlug(productSlug);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState(TIME_SLOTS[3]);
  const [checkCity, setCheckCity] = useState(BUSINESS_CONFIG.defaultCity);
  const [checkPin, setCheckPin] = useState('');
  const [pinMsg, setPinMsg] = useState('');
  const [addedToast, setAddedToast] = useState(false);

  if (!product) {
    return (
      <div className="container" style={{ padding: '72px 20px', textAlign: 'center' }}>
        <h1>Decoration Package Not Found</h1>
        <Link to="/categories" className="btn btn-primary" style={{ marginTop: 12 }}>
          Browse All Categories
        </Link>
      </div>
    );
  }

  const gallery = product.gallery_urls?.length ? product.gallery_urls : [product.image_url];
  const wishlisted = isWishlisted(product.id);

  const related = getProductsByFilter(product.category_slug, null)
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  const handleAddToCart = () => {
    addToCart(product, { quantity, eventDate, eventTime });
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 3000);
  };

  const handleBookNow = () => {
    addToCart(product, { quantity, eventDate, eventTime });
    navigate('/checkout');
  };

  const handleCheckPin = (e) => {
    e.preventDefault();
    if (!validateIndianPincode(checkPin)) {
      setPinMsg('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    setPinMsg(
      `Location enquiry ready for ${checkCity} (${checkPin}). Service across Odisha & Kolkata is subject to availability confirmation on booking or WhatsApp.`
    );
  };

  return (
    <div className="section-block">
      <div className="container">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.84rem',
            color: 'var(--eze-muted)',
            marginBottom: 20,
            flexWrap: 'wrap',
          }}
        >
          <Link to="/">Home</Link>
          <ChevronRight size={14} />
          <Link to={`/category/${product.category_slug}`}>{product.category_name}</Link>
          {product.subcategory_name && (
            <>
              <ChevronRight size={14} />
              <Link to={`/category/${product.category_slug}?sub=${product.subcategory_slug}`}>
                {product.subcategory_name}
              </Link>
            </>
          )}
          <ChevronRight size={14} />
          <span style={{ color: 'var(--eze-charcoal)', fontWeight: 700 }}>{product.name}</span>
        </nav>

        <div className="grid-2" style={{ gap: 36, alignItems: 'start' }}>
          {/* Left: Large Image Gallery */}
          <div>
            <div
              style={{
                borderRadius: 26,
                overflow: 'hidden',
                boxShadow: 'var(--shadow-card)',
                background: 'var(--eze-ivory)',
                aspectRatio: '4 / 4.2',
                position: 'relative',
              }}
            >
              <img
                src={gallery[activeImageIdx] || product.image_url}
                alt={product.name}
                onError={(e) => {
                  if (e.currentTarget.dataset.fallbackApplied) return;
                  e.currentTarget.dataset.fallbackApplied = '1';
                  e.currentTarget.src =
                    product.fallback_image_url || '/images/hero-royal-celebration.jpg';
                }}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              {product.badge && (
                <span className="product-card__badge" style={{ fontSize: '0.8rem', padding: '6px 14px' }}>
                  {product.badge}
                </span>
              )}
            </div>

            {gallery.length > 1 && (
              <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    style={{
                      width: 78,
                      height: 78,
                      padding: 0,
                      borderRadius: 14,
                      overflow: 'hidden',
                      border:
                        idx === activeImageIdx
                          ? '2.5px solid var(--eze-pink)'
                          : '1.5px solid var(--eze-border)',
                      cursor: 'pointer',
                    }}
                  >
                    <img src={imgUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Booking-Oriented Product Details */}
          <div className="card-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <span className="section-eyebrow" style={{ marginBottom: 6 }}>
                  {product.category_name}
                  {product.subcategory_name ? ` • ${product.subcategory_name}` : ''}
                </span>
                <h1 style={{ margin: 0, fontSize: 'clamp(1.6rem, 2.4vw, 2.15rem)', lineHeight: 1.18 }}>
                  {product.name}
                </h1>
              </div>
              <button
                type="button"
                className="icon-pill"
                onClick={() => toggleWishlist(product)}
                aria-label="Toggle wishlist"
              >
                <Heart size={18} color="#E11D74" fill={wishlisted ? '#E11D74' : 'none'} />
              </button>
            </div>

            <div
              style={{
                margin: '16px 0',
                padding: '14px 16px',
                borderRadius: 16,
                background: 'var(--grad-soft-festive)',
                border: '1px solid var(--eze-border-warm)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--eze-muted)' }}>
                  PACKAGE PRICE (INR)
                </div>
                <div style={{ fontSize: '1.55rem', fontWeight: 800, color: 'var(--eze-pink-dark)' }}>
                  {formatPriceINR(product.price)}
                </div>
              </div>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--eze-purple)' }}>
                Online / UPI or Pay at Event • No compulsory advance
              </span>
            </div>

            <p style={{ color: 'var(--eze-muted)', fontSize: '0.95rem' }}>{product.description}</p>

            {/* Event Date, Time & Quantity Selector */}
            <div className="form-grid" style={{ marginTop: 18 }}>
              <div className="form-field">
                <label className="form-label">Event Date</label>
                <input
                  type="date"
                  className="form-input"
                  min={new Date().toISOString().split('T')[0]}
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Preferred Time Slot</label>
                <select
                  className="form-select"
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quantity */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16 }}>
              <span className="form-label">Quantity / Setups:</span>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  border: '1.5px solid var(--eze-border)',
                  borderRadius: 999,
                  padding: '3px 6px',
                  gap: 10,
                }}
              >
                <button
                  type="button"
                  className="qty-stepper-btn"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4 }}
                  aria-label="Decrease quantity"
                >
                  <Minus size={15} />
                </button>
                <strong style={{ minWidth: 20, textAlign: 'center' }}>{quantity}</strong>
                <button
                  type="button"
                  className="qty-stepper-btn"
                  onClick={() => setQuantity((q) => q + 1)}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4 }}
                  aria-label="Increase quantity"
                >
                  <Plus size={15} />
                </button>
              </div>
            </div>

            {/* Primary Actions */}
            <div className="pdp-actions-row">
              <button type="button" onClick={handleAddToCart} className="btn btn-secondary">
                <ShoppingBag size={17} />
                {addedToast ? 'Added to Cart!' : 'Add to Cart'}
              </button>
              <button type="button" onClick={handleBookNow} className="btn btn-primary">
                <CalendarCheck2 size={17} />
                Book Now
              </button>
            </div>

            <a
              href={buildWhatsAppUrl('product', {
                productName: product.name,
                categoryName: product.category_name,
                subcategoryName: product.subcategory_name,
                eventDate,
                city: checkCity,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp"
              style={{ width: '100%', marginTop: 10 }}
            >
              <MessageCircle size={17} />
              Enquire About This Setup on WhatsApp
            </a>

            {/* Location & PIN Availability Box */}
            <form
              onSubmit={handleCheckPin}
              style={{
                marginTop: 22,
                padding: 16,
                borderRadius: 16,
                background: 'var(--eze-cream)',
                border: '1px solid var(--eze-border)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: '0.88rem', marginBottom: 10 }}>
                <MapPin size={16} color="#E11D74" />
                <span>Odisha &amp; Kolkata Availability Request</span>
              </div>
              <div className="pdp-pin-grid">
                <input
                  className="form-input"
                  value={checkCity}
                  onChange={(e) => setCheckCity(e.target.value)}
                  placeholder="City (e.g. Berhampur)"
                />
                <input
                  className="form-input"
                  maxLength={6}
                  value={checkPin}
                  onChange={(e) => setCheckPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="6-digit PIN"
                />
                <button type="submit" className="btn btn-secondary btn-sm">
                  Check
                </button>
              </div>
              {pinMsg && (
                <p style={{ margin: '10px 0 0', fontSize: '0.82rem', color: 'var(--eze-purple-deep)', fontWeight: 600 }}>
                  {pinMsg}
                </p>
              )}
            </form>

            {/* Package Inclusions & Customisations */}
            {product.inclusions?.length > 0 && (
              <div style={{ marginTop: 22 }}>
                <h3 style={{ margin: '0 0 10px', fontSize: '1.08rem' }}>Package Inclusions</h3>
                <ul style={{ margin: 0, paddingLeft: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {product.inclusions.map((inc, idx) => (
                    <li key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.9rem' }}>
                      <CheckCircle2 size={16} color="#16A34A" style={{ flexShrink: 0, marginTop: 3 }} />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {product.customizations?.length > 0 && (
              <div style={{ marginTop: 20 }}>
                <h3 style={{ margin: '0 0 10px', fontSize: '1.08rem' }}>Available Customisations</h3>
                <ul style={{ margin: 0, paddingLeft: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {product.customizations.map((cust, idx) => (
                    <li key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.9rem', color: 'var(--eze-muted)' }}>
                      <Sparkles size={15} color="#7C3AED" style={{ flexShrink: 0, marginTop: 3 }} />
                      <span>{cust}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Related Decorations */}
        {related.length > 0 && (
          <section style={{ marginTop: 56 }}>
            <div className="section-head">
              <div>
                <span className="section-eyebrow">Related Decorations</span>
                <h2 className="section-title">More in {product.category_name}</h2>
              </div>
              <Link to={`/category/${product.category_slug}`} className="btn btn-secondary btn-sm">
                View Full Category
              </Link>
            </div>
            <div className="grid-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
