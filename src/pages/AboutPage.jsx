import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, MapPin, ShieldCheck, Heart, MessageCircle } from 'lucide-react';
import { BUSINESS_CONFIG, buildWhatsAppUrl } from '../config/businessConfig';

export default function AboutPage() {
  return (
    <div className="section-block">
      <div className="container">
        <div className="grid-2" style={{ alignItems: 'center', marginBottom: 48 }}>
          <div>
            <span className="section-eyebrow">
              <Sparkles size={13} />
              About Us
            </span>
            <h1 className="section-title">
              EZE EVENTS &amp; DECOR — Berhampur&apos;s Modern Celebration Partner
            </h1>
            <p style={{ color: 'var(--eze-muted)', marginTop: 14 }}>
              Born in <strong>Berhampur, Odisha</strong>, EZE EVENTS &amp; DECOR was created to make
              luxury, colourful Indian celebration styling simple, reliable, and transparently
              bookable online.
            </p>
            <p style={{ color: 'var(--eze-muted)' }}>
              From midnight birthday bedroom surprises and romantic candlelight dinners to baby
              homecomings, Haldi &amp; Mehendi courtyards, engagement stages, and corporate
              inaugurations, our decorators bring genuine Indian warmth and editorial polish to every
              corner we style across <strong>Odisha and Kolkata</strong> (subject to availability
              confirmation).
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 20 }}>
              <Link to="/categories" className="btn btn-primary">
                Explore All 20 Categories
              </Link>
              <a
                href={buildWhatsAppUrl('general')}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp"
              >
                <MessageCircle size={17} />
                WhatsApp Our Team
              </a>
            </div>
          </div>

          <div style={{ borderRadius: 26, overflow: 'hidden', boxShadow: 'var(--shadow-hover)' }}>
            <img
              src="/images/hero-royal-celebration.jpg"
              alt="EZE EVENTS & DECOR setup"
              style={{ width: '100%', height: 420, objectFit: 'cover' }}
            />
          </div>
        </div>

        <div className="grid-3">
          <div className="card-panel">
            <MapPin size={26} color="#E11D74" style={{ marginBottom: 10 }} />
            <h3 style={{ margin: '0 0 8px' }}>Odisha &amp; Kolkata Coverage</h3>
            <p style={{ margin: 0, color: 'var(--eze-muted)', fontSize: '0.92rem' }}>
              Based at <strong>{BUSINESS_CONFIG.location}</strong> with active celebration operations
              across Odisha and Kolkata. Reach us anytime at{' '}
              <a href={`mailto:${BUSINESS_CONFIG.email}`} style={{ color: 'var(--eze-pink-dark)', fontWeight: 700 }}>
                {BUSINESS_CONFIG.email}
              </a>.
            </p>
          </div>
          <div className="card-panel">
            <ShieldCheck size={26} color="#7C3AED" style={{ marginBottom: 10 }} />
            <h3 style={{ margin: '0 0 8px' }}>Honest Pricing &amp; Flexible Payment</h3>
            <p style={{ margin: 0, color: 'var(--eze-muted)', fontSize: '0.92rem' }}>
              Clear Indian Rupee pricing or custom quote transparency, with online/UPI payment or
              Pay at Event (COD) and zero compulsory advance fees.
            </p>
          </div>
          <div className="card-panel">
            <Heart size={26} color="#F97316" style={{ marginBottom: 10 }} />
            <h3 style={{ margin: '0 0 8px' }}>Tailored Indian Aesthetics</h3>
            <p style={{ margin: 0, color: 'var(--eze-muted)', fontSize: '0.92rem' }}>
              Designed for real Indian apartments, bedrooms, rooftops, courtyards, and banquet halls
              — never generic Western-only templates.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
