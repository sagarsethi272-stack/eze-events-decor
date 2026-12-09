import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, FileText, RotateCcw, Truck, Mail, Phone, MapPin } from 'lucide-react';
import { BUSINESS_CONFIG } from '../config/businessConfig';

const POLICY_CONTENT = {
  terms: {
    eyebrow: 'Legal & Service Terms',
    title: 'Terms & Conditions',
    icon: FileText,
    updated: 'December 2026',
    intro: `Welcome to ${BUSINESS_CONFIG.name}. By browsing our website or submitting an event decoration booking, you agree to the following Terms & Conditions governing our celebration styling services across Odisha and Kolkata.`,
    sections: [
      {
        heading: '1. Scope of Services & Availability',
        points: [
          `${BUSINESS_CONFIG.name} provides on-site event decoration, balloon artistry, floral backdrops, romantic room styling, wedding setups, and custom celebration themes from our base in ${BUSINESS_CONFIG.location}.`,
          'All bookings submitted online are subject to date, time-slot, venue access, and PIN code availability confirmation by our Berhampur coordination desk.',
          'Photographs shown on the website represent our styling portfolio; minor seasonal variations in fresh flowers, balloon shades, or prop availability may occur while preserving the overall theme and quality.',
        ],
      },
      {
        heading: '2. Pricing, Payments & No Compulsory Advance',
        points: [
          'All fixed package prices are displayed in Indian Rupees (INR ₹). Packages marked "Price on enquiry" require custom quote confirmation based on venue dimensions and requirements.',
          'Customers may choose Full Online / UPI Payment or Cash on Delivery / Pay at Event. Online payments are processed via authorized UPI or Razorpay payment channels and marked Paid only after verified confirmation.',
          'Any last-minute venue add-ons, extended rental hours, or extra props requested on-site will be billed transparently with customer approval.',
        ],
      },
      {
        heading: '3. Venue Access, Safety & Rental Props',
        points: [
          'The customer is responsible for arranging timely venue entry, electricity access, and hotel/society permission (where applicable) at least 60–120 minutes prior to the event start time.',
          'Reusable structural props such as metal stands, neon signs, pedestals, spotlights, and mandap frames remain the property of EZE EVENTS & DECOR and are collected after the event at a mutually agreed pickup slot.',
          'Customers are requested to handle rented electrical lighting and decorative stands with care; accidental loss or major damage to rented hardware may incur repair or replacement charges.',
        ],
      },
      {
        heading: '4. Governing Law & Jurisdiction',
        points: [
          'These terms are governed by the laws of India. Any disputes arising from bookings or services shall be subject to the exclusive jurisdiction of the courts in Berhampur, Ganjam, Odisha.',
        ],
      },
    ],
  },
  privacy: {
    eyebrow: 'Data Protection & Security',
    title: 'Privacy Policy',
    icon: ShieldCheck,
    updated: 'December 2026',
    intro: `${BUSINESS_CONFIG.name} respects your privacy and is committed to protecting the personal information you share when planning celebrations with us.`,
    sections: [
      {
        heading: '1. Information We Collect',
        points: [
          'Booking & Contact Details: Full name, mobile number (+91), email address, event venue address, city, PIN code, preferred date/time slot, and customisation notes.',
          'Account & Reminder Details: Saved delivery addresses, wishlist items, and optional Special Date Reminders you choose to store in your customer account.',
          'Payment References: Payment method, transaction status, and UPI UTR / Razorpay order references. We NEVER store your credit/debit card numbers, CVV, UPI PIN, or net-banking passwords on our servers.',
        ],
      },
      {
        heading: '2. How We Use Your Information',
        points: [
          'To confirm date and location availability, dispatch our verified decorator team to your venue, and coordinate setup timing via phone or WhatsApp.',
          'To verify online or UPI payments securely and provide booking confirmations, invoices, and customer support.',
          'To send optional celebration reminders only when you explicitly add them in your account.',
        ],
      },
      {
        heading: '3. Data Security & Access Controls',
        points: [
          'Your booking records are stored in Supabase with strict Row Level Security (RLS) so customers can view only their own bookings, and assigned decorator partners see only the venue details needed for their assigned job.',
          'We never sell, rent, or trade customer personal data to third-party marketers.',
        ],
      },
      {
        heading: '4. Your Rights & Data Deletion',
        points: [
          `You may request access to, correction of, or deletion of your account and personal data at any time by emailing ${BUSINESS_CONFIG.email} or contacting ${BUSINESS_CONFIG.phoneDisplay}.`,
        ],
      },
    ],
  },
  refund: {
    eyebrow: 'Fair & Transparent Policy',
    title: 'Cancellation & Refund Policy',
    icon: RotateCcw,
    updated: 'December 2026',
    intro: `We understand that celebration plans can sometimes change. Below is our clear cancellation, rescheduling, and refund policy for bookings made with ${BUSINESS_CONFIG.name}.`,
    sections: [
      {
        heading: '1. Free Rescheduling',
        points: [
          'Requests to reschedule an event date or time slot made at least 24 hours before the scheduled setup time are accommodated free of charge, subject to decorator availability for the new slot.',
        ],
      },
      {
        heading: '2. Cancellation Timeline & Refunds',
        points: [
          '48+ Hours Before Event Slot: 100% refund of any prepaid online/UPI amount (excluding any non-refundable custom-printed flex/vinyl banners already printed with customer approval).',
          '24 to 48 Hours Before Event Slot: 75% refund of any prepaid amount, or 100% credit toward a rescheduled booking within 90 days.',
          'Less Than 24 Hours Before Event Slot or Same-Day Cancellation: Up to 50% deduction to cover fresh flowers, helium, customized props, and reserved decorator team allocation; remaining balance is refunded.',
          'Once our decorator team has arrived at the venue and begun setup, bookings are non-refundable.',
        ],
      },
      {
        heading: '3. Cancellation by EZE EVENTS & DECOR',
        points: [
          'If we are unable to fulfill a confirmed booking due to unforeseen operational emergencies or unserviceable location constraints, 100% of any prepaid amount is refunded immediately.',
        ],
      },
      {
        heading: '4. Refund Processing Timeline',
        points: [
          'Approved refunds are initiated to the original UPI ID / bank account / Razorpay payment source within 3–5 business days (typically reflected in 5–7 working days depending on your bank).',
          `To request a cancellation or reschedule, contact our Berhampur desk on ${BUSINESS_CONFIG.phoneDisplay} or email ${BUSINESS_CONFIG.email} with your Booking Reference.`,
        ],
      },
    ],
  },
  shipping: {
    eyebrow: 'On-Site Execution & Delivery',
    title: 'Shipping / Service Delivery Policy',
    icon: Truck,
    updated: 'December 2026',
    intro: `${BUSINESS_CONFIG.name} delivers on-site event decoration and celebration setup services directly to your home, hotel, banquet hall, or office — we do not ship physical parcels via courier.`,
    sections: [
      {
        heading: '1. Service Coverage Areas',
        points: [
          `Primary Hub: ${BUSINESS_CONFIG.location}.`,
          `Active Service Cities: ${BUSINESS_CONFIG.serviceCities.join(', ')}, and nearby towns across Odisha & Kolkata (subject to date and PIN code availability confirmation).`,
        ],
      },
      {
        heading: '2. Service Delivery & Setup Timeline',
        points: [
          'Every booking includes a customer-selected 2-hour setup window (between 09:00 AM and 10:00 PM).',
          'Our decoration team arrives with all balloons, backdrops, lighting, flowers, and props and typically completes room/home setups within 60–120 minutes, and larger wedding/mandap stages within 3–6 hours prior to event start.',
          'For same-day urgent bookings, please call or WhatsApp our desk directly to confirm decorator availability before completing payment.',
        ],
      },
      {
        heading: '3. Travel & Outstation Logistics',
        points: [
          'Standard city-limit setups in Berhampur include local transport. For outstation venues or long-distance locations across Odisha and Kolkata, any applicable travel/transport fee is confirmed upfront before booking confirmation.',
        ],
      },
      {
        heading: '4. Post-Event Teardown & Prop Pickup',
        points: [
          'Balloons and fresh flowers remain with the customer after the celebration. Reusable rental frames, stands, lights, and neon signage are collected by our team the next day or at the agreed teardown time.',
        ],
      },
    ],
  },
};

export default function PolicyPage({ type = 'terms' }) {
  const policy = POLICY_CONTENT[type] || POLICY_CONTENT.terms;
  const Icon = policy.icon;

  return (
    <div className="section-block">
      <div className="container" style={{ maxWidth: 880 }}>
        <div className="card-panel" style={{ padding: '32px 28px' }}>
          <span className="section-eyebrow">
            <Icon size={14} />
            {policy.eyebrow}
          </span>
          <h1 className="section-title" style={{ marginTop: 4 }}>
            {policy.title}
          </h1>
          <p style={{ fontSize: '0.84rem', color: 'var(--eze-muted)', marginTop: 6 }}>
            Last updated: {policy.updated} • Applicable to {BUSINESS_CONFIG.name} ({BUSINESS_CONFIG.location})
          </p>
          <p style={{ marginTop: 16, fontSize: '1rem', lineHeight: 1.7 }}>
            {policy.intro}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 22, marginTop: 26 }}>
            {policy.sections.map((sec) => (
              <section key={sec.heading}>
                <h2 style={{ margin: '0 0 10px', fontSize: '1.22rem', color: 'var(--eze-purple-deep)' }}>
                  {sec.heading}
                </h2>
                <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {sec.points.map((pt, idx) => (
                    <li key={idx} style={{ color: 'var(--eze-charcoal)', lineHeight: 1.65 }}>
                      {pt}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <div
            style={{
              marginTop: 30,
              padding: 18,
              borderRadius: 16,
              background: 'var(--eze-cream)',
              border: '1px solid var(--eze-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              fontSize: '0.9rem',
            }}
          >
            <strong>Customer Support &amp; Grievance Contact — {BUSINESS_CONFIG.name}</strong>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <MapPin size={15} color="#E11D74" /> {BUSINESS_CONFIG.location}
            </span>
            <a href={BUSINESS_CONFIG.phoneHref} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Phone size={15} color="#E11D74" /> {BUSINESS_CONFIG.phoneDisplay}
            </a>
            <a href={`mailto:${BUSINESS_CONFIG.email}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Mail size={15} color="#E11D74" /> {BUSINESS_CONFIG.email}
            </a>
          </div>

          <div className="chip-row" style={{ marginTop: 22 }}>
            <Link to="/terms-and-conditions" className={`chip ${type === 'terms' ? 'active' : ''}`}>
              Terms &amp; Conditions
            </Link>
            <Link to="/privacy-policy" className={`chip ${type === 'privacy' ? 'active' : ''}`}>
              Privacy Policy
            </Link>
            <Link to="/cancellation-and-refund-policy" className={`chip ${type === 'refund' ? 'active' : ''}`}>
              Cancellation &amp; Refund Policy
            </Link>
            <Link to="/shipping-service-delivery-policy" className={`chip ${type === 'shipping' ? 'active' : ''}`}>
              Shipping / Service Delivery Policy
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
