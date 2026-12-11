import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { MAIN_CATEGORIES } from '../data/occasionCatalog';

const BASE_URL = 'https://www.ezeevent.in';
const DEFAULT_TITLE =
  'Balloon Decoration at Home | Birthday, Anniversary & Party Decoration – EZE EVENTS & DECOR';
const DEFAULT_DESCRIPTION =
  'Book balloon decoration at home across India with EZE EVENTS & DECOR. Birthday, anniversary, baby shower, kids theme & surprise setups from ₹999. 100+ cities. Same-day booking available.';

const STATIC_ROUTE_META = {
  '/': {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  '/categories': {
    title: 'Services & All Occasions – EZE EVENTS & DECOR',
    description:
      'Explore all 20 event & balloon decoration categories by EZE EVENTS & DECOR: Birthday, Wedding, Anniversary, Romantic Room, Baby Shower, Proposal, Kids Themes & Corporate Decor.',
  },
  '/about': {
    title: 'About Us – EZE EVENTS & DECOR',
    description:
      'Learn about EZE EVENTS & DECOR — Berhampur, Odisha & Kolkata’s trusted celebration styling and balloon decoration team with verified decorators and on-time setup.',
  },
  '/contact': {
    title: 'Contact Us – EZE EVENTS & DECOR',
    description:
      'Contact EZE EVENTS & DECOR in Berhampur, Odisha & Kolkata for custom birthday, wedding, anniversary, and event decorations. Call or WhatsApp +91 9674582780.',
  },
  '/collections/bestsellers': {
    title: 'Bestselling Decorations – EZE EVENTS & DECOR',
    description:
      'Discover the most booked birthday, romantic, anniversary, and wedding balloon decorations from EZE EVENTS & DECOR.',
  },
  '/collections/new-arrivals': {
    title: 'New Decoration Themes – EZE EVENTS & DECOR',
    description:
      'Explore the newest luxury balloon arches, kids themes, wedding decor, and celebration setups by EZE EVENTS & DECOR.',
  },
  '/terms-and-conditions': {
    title: 'Terms & Conditions – EZE EVENTS & DECOR',
    description: 'Booking terms and service conditions for EZE EVENTS & DECOR.',
  },
  '/privacy-policy': {
    title: 'Privacy Policy – EZE EVENTS & DECOR',
    description: 'How EZE EVENTS & DECOR protects customer booking and contact information.',
  },
  '/cancellation-and-refund-policy': {
    title: 'Cancellation & Refund Policy – EZE EVENTS & DECOR',
    description: 'Cancellation, rescheduling, and refund guidelines for EZE EVENTS & DECOR bookings.',
  },
  '/shipping-service-delivery-policy': {
    title: 'Service Delivery Policy – EZE EVENTS & DECOR',
    description: 'On-site decoration setup and service delivery timelines for EZE EVENTS & DECOR.',
  },
};

const NOINDEX_PREFIXES = [
  '/admin',
  '/vendor',
  '/cart',
  '/checkout',
  '/account',
  '/auth',
  '/wishlist',
  '/booking-confirmation',
];

function upsertMeta(selector, attrName, attrValue, content) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export default function RouteSeoManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    const isNoIndex = NOINDEX_PREFIXES.some(
      (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)
    );

    let title = DEFAULT_TITLE;
    let description = DEFAULT_DESCRIPTION;

    if (STATIC_ROUTE_META[cleanPath]) {
      title = STATIC_ROUTE_META[cleanPath].title;
      description = STATIC_ROUTE_META[cleanPath].description;
    } else if (cleanPath.startsWith('/category/')) {
      const slug = cleanPath.replace('/category/', '');
      const cat = MAIN_CATEGORIES.find((c) => c.slug === slug);
      if (cat) {
        title = `${cat.name} – EZE EVENTS & DECOR`;
        description =
          cat.description ||
          `Book ${cat.name} at home or venue with EZE EVENTS & DECOR across Odisha & Kolkata. Transparent pricing, verified decorators & on-time setup.`;
      }
    } else if (cleanPath.startsWith('/product/')) {
      const slug = cleanPath.replace('/product/', '');
      const readable = slug
        .split('-')
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      if (readable) {
        title = `${readable} – EZE EVENTS & DECOR`;
        description = `Book ${readable} with EZE EVENTS & DECOR. Verified decorators, transparent pricing, and on-time celebration setup across Odisha & Kolkata.`;
      }
    }

    const canonicalUrl = `${BASE_URL}${cleanPath === '/' ? '/' : cleanPath}`;

    document.title = title;
    upsertMeta('meta[name="description"]', 'name', 'description', description);
    upsertMeta(
      'meta[name="robots"]',
      'name',
      'robots',
      isNoIndex ? 'noindex, nofollow' : 'index, follow'
    );
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', description);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    upsertCanonical(canonicalUrl);
  }, [pathname]);

  return null;
}
