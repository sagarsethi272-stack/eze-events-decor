import React from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, Sparkles } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatPriceINR, isEnquiryPrice } from '../config/businessConfig';

export default function CartPage() {
  const { cartItems, subtotal, total, hasEnquiryItems, updateQuantity, removeFromCart } = useCart();

  if (cartItems.length === 0) {
    return (
      <div className="section-block">
        <div className="container" style={{ maxWidth: 680 }}>
          <div className="card-panel" style={{ textAlign: 'center', padding: 48 }}>
            <ShoppingBag size={44} color="#E11D74" style={{ margin: '0 auto 14px' }} />
            <h1 style={{ margin: '0 0 10px' }}>Your Celebration Cart is Empty</h1>
            <p style={{ color: 'var(--eze-muted)', marginBottom: 22 }}>
              Explore our 20 curated decoration categories and add your favourite birthday,
              romantic, proposal, baby shower, or wedding setups to begin booking.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/categories" className="btn btn-primary">
                Explore All 20 Categories
              </Link>
              <Link to="/checkout" className="btn btn-secondary">
                Direct Quick Booking
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section-block">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="section-eyebrow">
              <Sparkles size={13} />
              Celebration Cart
            </span>
            <h1 className="section-title">Review Your Selected Decorations</h1>
          </div>
          <Link to="/categories" className="btn btn-secondary btn-sm">
            Continue Browsing
          </Link>
        </div>

        <div className="cart-layout">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {cartItems.map((item) => (
              <div key={item.id} className="card-panel cart-item-row">
                <Link to={`/product/${item.slug}`}>
                  <img
                    src={item.image_url}
                    alt={item.name}
                    onError={(e) => {
                      if (e.currentTarget.dataset.fallbackApplied) return;
                      e.currentTarget.dataset.fallbackApplied = '1';
                      e.currentTarget.src = '/images/hero-royal-celebration.jpg';
                    }}
                    style={{ width: 104, height: 104, borderRadius: 14, objectFit: 'cover' }}
                  />
                </Link>

                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--eze-purple)' }}>
                    {item.category_name}
                    {item.subcategory_name ? ` • ${item.subcategory_name}` : ''}
                  </div>
                  <Link to={`/product/${item.slug}`}>
                    <h3 style={{ margin: '4px 0 6px', fontSize: '1.08rem' }}>{item.name}</h3>
                  </Link>
                  <div style={{ fontWeight: 800, color: 'var(--eze-pink-dark)', fontSize: '0.98rem' }}>
                    {formatPriceINR(item.price)}
                    {!isEnquiryPrice(item.price) && item.quantity > 1 && (
                      <span style={{ marginLeft: 8, fontSize: '0.82rem', color: 'var(--eze-muted)', fontWeight: 600 }}>
                        × {item.quantity} = {formatPriceINR(item.price * item.quantity)}
                      </span>
                    )}
                  </div>
                  {(item.eventDate || item.eventTime) && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--eze-muted)', marginTop: 4 }}>
                      Preferred: {item.eventDate || 'Date TBD'} {item.eventTime ? `• ${item.eventTime}` : ''}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10 }}>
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
                      onClick={() => updateQuantity(item.id, -1)}
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4 }}
                      aria-label="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>
                    <strong>{item.quantity}</strong>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, 1)}
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4 }}
                      aria-label="Increase quantity"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: '#dc2626',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={14} />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="card-panel">
            <h2 style={{ margin: '0 0 16px', fontSize: '1.3rem' }}>Booking Summary</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.92rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--eze-muted)' }}>Subtotal</span>
                <strong>{subtotal > 0 ? formatPriceINR(subtotal) : 'Price on enquiry'}</strong>
              </div>
              {hasEnquiryItems && (
                <div
                  style={{
                    padding: 10,
                    borderRadius: 12,
                    background: '#fff7ed',
                    color: '#9a3412',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                  }}
                >
                  One or more selected setups are &ldquo;Price on enquiry&rdquo;. Final quote will
                  be confirmed by our Berhampur team before event execution.
                </div>
              )}
              <div
                style={{
                  borderTop: '1px solid var(--eze-border)',
                  paddingTop: 12,
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '1.08rem',
                }}
              >
                <strong>Total</strong>
                <strong style={{ color: 'var(--eze-pink-dark)' }}>
                  {total > 0 ? formatPriceINR(total) : 'Price on enquiry'}
                </strong>
              </div>
            </div>

            <p style={{ fontSize: '0.8rem', color: 'var(--eze-muted)', marginTop: 14 }}>
              Full online payment / UPI or Pay at Event (COD) available at checkout. No compulsory
              30% advance required.
            </p>

            <Link to="/checkout" className="btn btn-primary" style={{ width: '100%', marginTop: 10 }}>
              Proceed to Event Booking
              <ArrowRight size={17} />
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
