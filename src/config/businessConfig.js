export const BUSINESS_CONFIG = {
  name: 'EZE EVENTS & DECOR',
  shortName: 'EZE Events',
  tagline: 'Beautiful celebrations, beautiful memories.',
  location: 'Konisi Ramharinagar, Gaurishankar, Berhampur - 761008, Odisha, India',
  defaultCity: 'Berhampur',
  serviceAreaHeadline: 'Across Odisha & Kolkata',
  serviceAreaDisclaimer:
    'Service across Odisha and Kolkata is subject to date, location & team availability confirmation.',
  currency: 'INR',
  currencySymbol: '₹',
  phoneDisplay: '+91 9674582780',
  phoneHref: 'tel:+919674582780',
  whatsappDisplay: '+91 919674582780',
  whatsappNumber: '919674582780',
  email: 'ezeevent039@gmail.com',
  serviceCities: [
    'Berhampur',
    'Bhubaneswar',
    'Cuttack',
    'Puri',
    'Rourkela',
    'Sambalpur',
    'Balasore',
    'Kolkata',
    'Howrah',
    'Salt Lake / New Town',
  ],
  announcements: [
    'Serving Berhampur, Odisha & Kolkata — Request Date & PIN Availability Today',
    'Custom Birthday, Anniversary, Romantic Room, Proposal & Wedding Decorations',
    'Book Online with Full Payment / UPI or Pay at Event (No Compulsory Advance)',
    'Need a Bespoke Theme? Chat with EZE Events on WhatsApp: +91 919674582780',
  ],
};

/**
 * Formats INR currency cleanly.
 * CRITICAL RULE: A price of ₹0 (or unset) MUST ALWAYS display "Price on enquiry", never ₹0.
 */
export function formatPriceINR(price) {
  const numeric = Number(price);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return 'Price on enquiry';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(numeric);
}

export function isEnquiryPrice(price) {
  const numeric = Number(price);
  return !Number.isFinite(numeric) || numeric <= 0;
}

export function formatIndianDate(dateStr) {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function validateIndianPincode(pincode) {
  return /^[1-9][0-9]{5}$/.test(String(pincode || '').trim());
}

export function validateIndianPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 10) return /^[6-9]\d{9}$/.test(digits);
  if (digits.length === 12 && digits.startsWith('91')) {
    return /^91[6-9]\d{9}$/.test(digits);
  }
  return false;
}

export function normalizeIndianPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 10) return `+91 ${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2)}`;
  }
  return String(phone || '').trim();
}

export function buildWhatsAppUrl(type = 'general', payload = {}) {
  const base = `https://wa.me/${BUSINESS_CONFIG.whatsappNumber}`;
  let text = '';

  switch (type) {
    case 'product':
      text = `Namaste EZE EVENTS & DECOR! I would like to enquire about "${payload.productName || 'a decoration package'}" (${payload.categoryName || 'Celebration Decor'}${payload.subcategoryName ? ` — ${payload.subcategoryName}` : ''}).${payload.eventDate ? ` Preferred Date: ${payload.eventDate}.` : ''}${payload.city ? ` City: ${payload.city}.` : ''} Please share availability and pricing details.`;
      break;
    case 'custom':
      text = `Namaste EZE EVENTS & DECOR! I want to request a custom decoration setup.${payload.occasion ? ` Occasion: ${payload.occasion}.` : ''}${payload.eventDate ? ` Date: ${payload.eventDate}.` : ''}${payload.city ? ` City: ${payload.city}${payload.pincode ? ` (${payload.pincode})` : ''}.` : ''}${payload.notes ? ` Details: ${payload.notes}` : ''}`;
      break;
    case 'availability':
      text = `Namaste EZE EVENTS & DECOR! Please confirm service availability for City: ${payload.city || 'Berhampur'}, PIN Code: ${payload.pincode || '______'}${payload.eventDate ? `, Event Date: ${payload.eventDate}` : ''}.`;
      break;
    case 'booking':
      text = `Namaste EZE EVENTS & DECOR! I need booking assistance${payload.bookingReference ? ` for Booking Reference ${payload.bookingReference}` : ''}.${payload.city ? ` City: ${payload.city}.` : ''}`;
      break;
    case 'general':
    default:
      text = `Namaste EZE EVENTS & DECOR! I am looking for event decoration services in ${payload.city || 'Odisha / Kolkata'}. Please help me explore packages and availability.`;
      break;
  }

  return `${base}?text=${encodeURIComponent(text)}`;
}
