import React, { useState } from 'react';
import { MessageCircle, X, Sparkles, MapPin, CalendarCheck2, HelpCircle } from 'lucide-react';
import { BUSINESS_CONFIG, buildWhatsAppUrl } from '../config/businessConfig';

export default function WhatsAppFloat() {
  const [open, setOpen] = useState(false);

  const quickLinks = [
    { label: 'General Celebration Enquiry', type: 'general', icon: HelpCircle },
    { label: 'Request Custom Decoration', type: 'custom', icon: Sparkles },
    { label: 'Check Odisha / Kolkata PIN Availability', type: 'availability', icon: MapPin },
    { label: 'Booking Assistance', type: 'booking', icon: CalendarCheck2 },
  ];

  return (
    <div className="whatsapp-float">
      {open && (
        <div className="whatsapp-float__menu" role="dialog" aria-label="WhatsApp quick enquiry">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <strong style={{ fontSize: '0.92rem' }}>Chat with EZE Events</strong>
              <div style={{ fontSize: '0.75rem', color: 'var(--eze-muted)' }}>
                {BUSINESS_CONFIG.whatsappDisplay}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4 }}
              aria-label="Close WhatsApp menu"
            >
              <X size={16} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {quickLinks.map(({ label, type, icon: Icon }) => (
              <a
                key={type}
                href={buildWhatsAppUrl(type)}
                target="_blank"
                rel="noopener noreferrer"
                className="mega-cat-item"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  background: '#f0fdf4',
                  color: '#166534',
                }}
              >
                <Icon size={15} />
                <span>{label}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        className="whatsapp-float__btn"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open WhatsApp chat options"
      >
        <MessageCircle size={20} />
        <span>WhatsApp Us</span>
      </button>
    </div>
  );
}
