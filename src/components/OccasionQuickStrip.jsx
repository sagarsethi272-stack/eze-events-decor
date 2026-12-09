import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const TOP_FEATURED_CARDS = [
  {
    title: 'Birthday',
    slug: 'birthday-balloon-decoration',
    image: '/images/cat-birthday.jpg',
    tint: 'peach',
  },
  {
    title: 'Baby Welcome',
    slug: 'welcome-baby-decoration',
    image: '/images/cat-baby-shower.jpg',
    tint: 'sky',
  },
  {
    title: 'Baby Shower',
    slug: 'baby-shower-balloon-decoration',
    image: '/images/cat-baby-shower.jpg',
    tint: 'warm',
  },
  {
    title: 'Candlelight Dinner',
    slug: 'romantic-balloon-decoration',
    image: '/images/cat-romantic.jpg',
    tint: 'rose',
  },
];

const QUICK_BLOB_OCCASIONS = [
  { label: 'Seasonal & Festive', slug: 'new-year-balloon-decoration', image: '/images/cat-corporate.jpg' },
  { label: 'Kids Birthday Decor', slug: 'kids-theme-balloon-decoration', image: '/images/cat-kids-theme.jpg' },
  { label: 'Anniversary Decor', slug: 'anniversary-balloon-decoration', image: '/images/cat-anniversary.jpg' },
  { label: 'Haldi & Wedding', slug: 'wedding-decoration', image: '/images/cat-wedding.jpg' },
  { label: 'Proposal Setup', slug: 'proposal-balloon-decoration', image: '/images/cat-proposal.jpg' },
  { label: 'Engagement Stage', slug: 'engagement-balloon-decoration', image: '/images/cat-engagement.jpg' },
  { label: 'Corporate Events', slug: 'corporate-balloon-decoration', image: '/images/cat-corporate.jpg' },
  { label: 'Balloon Arches', slug: 'balloon-arch-decoration', image: '/images/hero-royal-celebration.jpg' },
  { label: 'Balloon Ceilings', slug: 'balloon-ceiling-decoration', image: '/images/cat-romantic.jpg' },
  { label: 'Gender Reveal', slug: 'gender-reveal-decoration', image: '/images/cat-baby-shower.jpg' },
  { label: 'Welcome Home', slug: 'welcome-home-balloon-decoration', image: '/images/hero-royal-celebration.jpg' },
  { label: 'Special LED Decor', slug: 'special-balloon-decoration', image: '/images/hero-wedding-mandap.jpg' },
];

/**
 * CherishX-inspired Occasion Visual Grid (Screenshot 1):
 * - Row 1: 4 large soft-peach rounded celebration cards with bold labels underneath
 * - Row 2: Side-scrolling organic pastel-blob quick-occasion row with arrows
 */
export default function OccasionQuickStrip({ seasonalTitle = '', featuredCards = null }) {
  const stripRef = useRef(null);
  const topCards =
    Array.isArray(featuredCards) && featuredCards.length === 4 ? featuredCards : TOP_FEATURED_CARDS;

  const scrollStrip = (dir) => {
    if (!stripRef.current) return;
    stripRef.current.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  return (
    <section className="cherish-occasion-strip" id="shop-by-occasion">
      <div className="container">
        {/* Row 1: 4 Large Peach-Tinted Featured Celebration Cards */}
        <div className="peach-featured-grid">
          {topCards.map((card) => (
            <Link key={card.slug} to={`/category/${card.slug}`} className="peach-featured-card">
              <div className={`peach-featured-card__box peach-featured-card__box--${card.tint}`}>
                <img src={card.image} alt={card.title} loading="lazy" decoding="async" />
              </div>
              <span className="peach-featured-card__label">{card.title}</span>
            </Link>
          ))}
        </div>

        {/* Row 2: Horizontal Side-Scrolling Organic Blob Occasion Strip */}
        <div className="blob-strip-wrap">
          <button
            type="button"
            className="blob-strip-arrow blob-strip-arrow--left"
            onClick={() => scrollStrip(-1)}
            aria-label="Scroll occasions left"
          >
            <ChevronLeft size={18} />
          </button>

          <div className="blob-strip-track" ref={stripRef}>
            {QUICK_BLOB_OCCASIONS.map((item, idx) => (
              <Link key={item.slug} to={`/category/${item.slug}`} className="blob-occasion-item">
                <div className={`blob-occasion-item__shape blob-shape-${(idx % 4) + 1}`}>
                  <img src={item.image} alt={item.label} loading="lazy" decoding="async" />
                </div>
                <span className="blob-occasion-item__label">
                  {idx === 0 && seasonalTitle ? seasonalTitle.split(' ').slice(0, 2).join(' ') : item.label}
                </span>
              </Link>
            ))}
          </div>

          <button
            type="button"
            className="blob-strip-arrow blob-strip-arrow--right"
            onClick={() => scrollStrip(1)}
            aria-label="Scroll occasions right"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
