import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, MessageCircle, MapPin, Mail } from 'lucide-react';
import { BUSINESS_CONFIG, buildWhatsAppUrl } from '../config/businessConfig';
import { useProducts } from '../context/ProductContext';

export default function Footer() {
  const { activeCategories } = useProducts();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand-logo" style={{ marginBottom: 14 }}>
              <div className="brand-logo__mark">E</div>
              <div className="brand-logo__text">
                <span className="brand-logo__name" style={{ color: '#fff' }}>
                  {BUSINESS_CONFIG.name}
                </span>
                <span className="brand-logo__sub" style={{ color: '#FDBA74' }}>
                  Berhampur, Odisha • India
                </span>
              </div>
            </div>
            <p style={{ fontSize: '0.88rem', lineHeight: 1.65, color: 'rgba(255,248,240,0.75)' }}>
              Premium Indian celebration styling, balloon artistry, romantic room setups, wedding
              mandaps, and corporate event decorations serving across Odisha and Kolkata, subject
              to availability confirmation.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14, fontSize: '0.86rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={15} color="#FDBA74" /> {BUSINESS_CONFIG.location}
              </span>
              <a href={BUSINESS_CONFIG.phoneHref} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Phone size={15} color="#FDBA74" /> {BUSINESS_CONFIG.phoneDisplay}
              </a>
              <a
                href={buildWhatsAppUrl('general')}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
              >
                <MessageCircle size={15} color="#4ADE80" /> WhatsApp: {BUSINESS_CONFIG.whatsappDisplay}
              </a>
              <a
                href={`mailto:${BUSINESS_CONFIG.email}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
              >
                <Mail size={15} color="#FDBA74" /> {BUSINESS_CONFIG.email}
              </a>
            </div>
          </div>

          <div>
            <h4 className="footer-heading">Top Celebration Categories</h4>
            {activeCategories.slice(0, 10).map((cat) => (
              <Link key={cat.slug} to={`/category/${cat.slug}`} className="footer-link">
                {cat.name}
              </Link>
            ))}
          </div>

          <div>
            <h4 className="footer-heading">More Balloon &amp; Theme Decor</h4>
            {activeCategories.slice(10, 20).map((cat) => (
              <Link key={cat.slug} to={`/category/${cat.slug}`} className="footer-link">
                {cat.name}
              </Link>
            ))}
          </div>

          <div>
            <h4 className="footer-heading">Customer Care &amp; Quick Links</h4>
            <Link to="/categories" className="footer-link">All 20 Categories</Link>
            <Link to="/collections/bestsellers" className="footer-link">Bestselling Decorations</Link>
            <Link to="/collections/new-arrivals" className="footer-link">New Arrivals</Link>
            <Link to="/checkout" className="footer-link">Book Your Decoration</Link>
            <Link to="/account" className="footer-link">My Account &amp; Bookings</Link>
            <Link to="/account?tab=reminders" className="footer-link">Special Date Reminders</Link>
            <Link to="/about" className="footer-link">About EZE Events</Link>
            <Link to="/contact" className="footer-link">Contact &amp; Availability</Link>
            <Link to="/terms-and-conditions" className="footer-link">Terms &amp; Conditions</Link>
            <Link to="/privacy-policy" className="footer-link">Privacy Policy</Link>
            <Link to="/cancellation-and-refund-policy" className="footer-link">Cancellation &amp; Refund Policy</Link>
            <Link to="/shipping-service-delivery-policy" className="footer-link">Shipping / Service Delivery Policy</Link>
          </div>
        </div>

        <div
          style={{
            marginTop: 40,
            paddingTop: 20,
            borderTop: '1px solid rgba(255,255,255,0.12)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 12,
            fontSize: '0.82rem',
            color: 'rgba(255,248,240,0.65)',
          }}
        >
          <span>© {new Date().getFullYear()} {BUSINESS_CONFIG.name}. All rights reserved.</span>
          <span>Service Area: Across Odisha &amp; Kolkata (Subject to Availability Confirmation) • Currency: INR (₹)</span>
        </div>
      </div>
    </footer>
  );
}
