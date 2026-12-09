import React, { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ChevronLeft, ChevronRight, ArrowRight, Flame } from 'lucide-react';
import { formatPriceINR, isEnquiryPrice } from '../config/businessConfig';
import { useCart } from '../context/CartContext';

/**
 * CherishX-inspired Horizontal Side-Scrolling Product Carousel (Screenshots 2 & 3):
 * - Optional wide Glamour Feature Banner directly above the carousel (Screenshot 3)
 * - Centered deep-plum section heading
 * - Smooth horizontal card track with peeking next card & circular left/right arrows
 * - Crisp white cards: top-right heart wishlist, optional Hot Seller badge,
 *   "At your location" + INR price / "*Price on enquiry", royal purple BOOK NOW button
 * - Centered pink underlined "View All ... →" link underneath
 */
export default function HorizontalProductCarousel({
  id,
  title,
  subtitle = '',
  products = [],
  viewAllLabel = 'View All Decorations',
  viewAllTo = '/categories',
  featureBanner = null,
  subcategories = [],
  parentCategorySlug = '',
  tinted = false,
}) {
  const trackRef = useRef(null);
  const navigate = useNavigate();
  const { isWishlisted, toggleWishlist, addToCart } = useCart();

  const scrollTrack = (direction) => {
    if (!trackRef.current) return;
    const cardStep = Math.min(trackRef.current.clientWidth * 0.78, 660);
    trackRef.current.scrollBy({ left: direction * cardStep, behavior: 'smooth' });
  };

  if (!products || products.length === 0) return null;

  return (
    <section
      id={id}
      className={`cherish-carousel-section ${tinted ? 'cherish-carousel-section--tinted' : ''}`}
    >
      <div className="container">
        {/* Optional Full-Width Glamour Occasion Banner (Screenshot 3 style) */}
        {featureBanner && (
          <Link to={featureBanner.ctaLink || viewAllTo} className="glamour-feature-banner">
            <div className="glamour-feature-banner__photo">
              <img src={featureBanner.imageUrl} alt={featureBanner.title} loading="lazy" />
              <div className="glamour-feature-banner__fade" />
            </div>
            <div className="glamour-feature-banner__body">
              <span className="glamour-feature-banner__eyebrow">{featureBanner.eyebrow}</span>
              <h2 className="glamour-feature-banner__title">{featureBanner.title}</h2>
              <p className="glamour-feature-banner__subtitle">{featureBanner.subtitle}</p>
              <span className="btn-gold-glamour">{featureBanner.ctaLabel || 'BOOK NOW'}</span>
            </div>
          </Link>
        )}

        {/* Centered Deep-Plum Heading (Screenshot 2 style) */}
        {!featureBanner && title && (
          <div className="cherish-section-heading">
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
        )}

        {/* Optional Subcategory Quick Chips */}
        {subcategories.length > 0 && parentCategorySlug && (
          <div className="chip-row" style={{ justifyContent: 'center', marginBottom: 22 }}>
            {subcategories.slice(0, 8).map((sub) => (
              <Link
                key={sub.compositeKey}
                to={`/category/${parentCategorySlug}?sub=${sub.slug}`}
                className="chip"
              >
                {sub.name}
              </Link>
            ))}
          </div>
        )}

        {/* Horizontal Side-Scrolling Cards Track */}
        <div className="cherish-carousel-wrap">
          <button
            type="button"
            className="carousel-arrow carousel-arrow--left"
            onClick={() => scrollTrack(-1)}
            aria-label={`Scroll ${title || 'decorations'} left`}
          >
            <ChevronLeft size={20} />
          </button>

          <div className="cherish-carousel-track" ref={trackRef}>
            {products.map((item) => {
              const targetLink = item.link || `/product/${item.slug}`;
              const wishlisted = item.id ? isWishlisted(item.id) : false;
              const imgSrc = item.image_url || item.imageUrl;
              const name = item.name || item.title;
              const badge = item.badge || (item.is_bestseller ? 'Hot Seller' : '');

              const handleBook = () => {
                if (item.slug) {
                  addToCart(item, { quantity: 1 });
                  navigate('/checkout');
                } else if (item.link) {
                  navigate(item.link);
                } else {
                  navigate('/checkout');
                }
              };

              return (
                <article key={item.id || name} className="cherish-card">
                  <div className="cherish-card__media">
                    <Link to={targetLink}>
                      <img
                        src={imgSrc}
                        alt={name}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          if (e.currentTarget.dataset.fallbackApplied) return;
                          e.currentTarget.dataset.fallbackApplied = '1';
                          e.currentTarget.src =
                            item.fallback_image_url || '/images/hero-royal-celebration.jpg';
                        }}
                      />
                    </Link>

                    {badge && (
                      <span className="cherish-card__badge">
                        <Flame size={12} color="#F59E0B" fill="#F59E0B" />
                        <span>{badge}</span>
                      </span>
                    )}

                    <button
                      type="button"
                      className={`cherish-card__heart ${wishlisted ? 'active' : ''}`}
                      onClick={() =>
                        toggleWishlist({
                          id: item.id || name,
                          slug: item.slug || '',
                          name,
                          price: item.price || 0,
                          image_url: imgSrc,
                          category_slug: item.category_slug || parentCategorySlug || '',
                          category_name: item.category_name || title || 'Celebration Decor',
                          subcategory_slug: item.subcategory_slug || '',
                          subcategory_name: item.subcategory_name || '',
                        })
                      }
                      aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                    >
                      <Heart size={18} fill={wishlisted ? '#E11D74' : 'none'} />
                    </button>
                  </div>

                  <div className="cherish-card__body">
                    <Link to={targetLink}>
                      <h3 className="cherish-card__title">{name}</h3>
                    </Link>

                    <div className="cherish-card__meta-row">
                      <span className="cherish-card__location">
                        {item.locationLabel || 'At your location'}
                      </span>
                      <span
                        className={`cherish-card__price ${
                          isEnquiryPrice(item.price) ? 'cherish-card__price--enquiry' : ''
                        }`}
                      >
                        {isEnquiryPrice(item.price) ? '*Price on enquiry' : formatPriceINR(item.price)}
                      </span>
                    </div>

                    <div className="cherish-card__footer">
                      <button type="button" onClick={handleBook} className="btn-plum-book">
                        BOOK NOW
                      </button>
                      <Link to={targetLink} className="cherish-card__details-link">
                        Details
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <button
            type="button"
            className="carousel-arrow carousel-arrow--right"
            onClick={() => scrollTrack(1)}
            aria-label={`Scroll ${title || 'decorations'} right`}
          >
            <ChevronRight size={20} />
          </button>
        </div>

        {/* Centered Pink Underlined "View All ... →" Link */}
        {viewAllTo && (
          <div className="cherish-view-all-row">
            <Link to={viewAllTo} className="cherish-view-all-link">
              <span>{viewAllLabel}</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
