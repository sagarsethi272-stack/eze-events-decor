import React, { useState } from 'react';
import { MapPin, Phone, MessageCircle, Mail, Send } from 'lucide-react';
import { BUSINESS_CONFIG, buildWhatsAppUrl } from '../config/businessConfig';
import { submitEnquiry } from '../services/bookingStore';
import { useAuth } from '../context/AuthContext';

export default function ContactPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    city: BUSINESS_CONFIG.defaultCity,
    pincode: '',
    occasion: '',
    message: '',
  });
  const [status, setStatus] = useState({ loading: false, ok: false, error: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ loading: true, ok: false, error: '' });
    const res = await submitEnquiry({ ...form, enquiry_type: 'contact' }, user);
    if (!res.ok) {
      setStatus({ loading: false, ok: false, error: res.error });
    } else {
      setStatus({ loading: false, ok: true, error: '' });
      setForm({ name: '', phone: '', email: '', city: BUSINESS_CONFIG.defaultCity, pincode: '', occasion: '', message: '' });
    }
  };

  return (
    <div className="section-block">
      <div className="container">
        <div className="grid-2" style={{ gap: 32, alignItems: 'start' }}>
          <div>
            <span className="section-eyebrow">Contact EZE EVENTS &amp; DECOR</span>
            <h1 className="section-title">We&apos;re Here to Help Plan Your Celebration</h1>
            <p className="section-subtitle" style={{ marginTop: 10 }}>
              {BUSINESS_CONFIG.serviceAreaDisclaimer}
            </p>

            <div className="card-panel" style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <MapPin size={20} color="#E11D74" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Registered Business Address</strong>
                  <div style={{ color: 'var(--eze-muted)', fontSize: '0.92rem' }}>{BUSINESS_CONFIG.location}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <Phone size={20} color="#7C3AED" />
                <div>
                  <strong>Call Desk</strong>
                  <div>
                    <a href={BUSINESS_CONFIG.phoneHref} style={{ color: 'var(--eze-pink-dark)', fontWeight: 700 }}>
                      {BUSINESS_CONFIG.phoneDisplay}
                    </a>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <MessageCircle size={20} color="#16A34A" />
                <div>
                  <strong>WhatsApp Enquiries</strong>
                  <div>
                    <a
                      href={buildWhatsAppUrl('general')}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#15803d', fontWeight: 700 }}
                    >
                      {BUSINESS_CONFIG.whatsappDisplay}
                    </a>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <Mail size={20} color="#F97316" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Email</strong>
                  <div>
                    <a
                      href={`mailto:${BUSINESS_CONFIG.email}`}
                      style={{ color: 'var(--eze-pink-dark)', fontWeight: 700, fontSize: '0.92rem' }}
                    >
                      {BUSINESS_CONFIG.email}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <form className="card-panel" onSubmit={handleSubmit}>
            <h2 style={{ margin: '0 0 16px', fontSize: '1.45rem' }}>Send a Message or Availability Request</h2>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label">Full Name *</label>
                <input
                  className="form-input"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Mobile Number (+91) *</label>
                <input
                  className="form-input"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="10-digit mobile"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Occasion</label>
                <input
                  className="form-input"
                  value={form.occasion}
                  onChange={(e) => setForm({ ...form, occasion: e.target.value })}
                  placeholder="Birthday, Proposal, Wedding..."
                />
              </div>
              <div className="form-field">
                <label className="form-label">City</label>
                <input
                  className="form-input"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">PIN Code</label>
                <input
                  className="form-input"
                  maxLength={6}
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '') })}
                />
              </div>
              <div className="form-field form-field--full">
                <label className="form-label">Message *</label>
                <textarea
                  rows={4}
                  required
                  className="form-textarea"
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Share your date, venue type, theme ideas, or questions..."
                />
              </div>
            </div>

            {status.error && <p className="form-error" style={{ marginTop: 10 }}>{status.error}</p>}
            {status.ok && (
              <p style={{ color: '#15803d', fontWeight: 700, fontSize: '0.88rem', marginTop: 10 }}>
                Message received! Our Berhampur team will respond promptly.
              </p>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 16 }} disabled={status.loading}>
              <Send size={16} />
              {status.loading ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
