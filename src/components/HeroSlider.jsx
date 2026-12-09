import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles, MapPin } from 'lucide-react';
import { DEFAULT_HOMEPAGE_CMS } from '../services/bannerStore';

/**
 * Top Horizontal Side-Scrolling Occasion Slide Banner.
 * Slides smoothly sideways (left/right) and is 100% configurable from Admin -> Banners & Slides
 * for ANY current occasion (Christmas, Diwali, Birthday, Wedding, Valentine's, New Year, etc.).
 */
export default function HeroSlider({ slides = DEFAULT_HOMEPAGE_CMS.topHeroSlides }) {
  const activeSlides = (slides || []).filter((s) => s.isActive !== false);
  const displaySlides = activeSlides.length > 0 ? activeSlides : DEFAULT_HOMEPAGE_CMS.topHeroSlides;

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (activeIndex >= displaySlides.length) {
      setActiveIndex(0);
    }
  }, [displaySlides.length, activeIndex]);

  useEffect(() => {
    if (paused || displaySlides.length <= 1) return;
    const id = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % displaySlides.length);
    }, 4800);
    return () => clearInterval(id);
  }, [paused, displaySlides.length]);

  const prevSlide = () =>
    setActiveIndex((prev) => (prev - 1 + displaySlides.length) % displaySlides.length);
  const nextSlide = () =>
    setActiveIndex((prev) => (prev + 1) % displaySlides.length);

  return (
    <section
      className="top-sidescroll-hero"
      aria-label="Featured occasion side-scrolling banners"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="container">
        <div className="sidescroll-hero__frame">
          {/* Sideways sliding track */}
          <div
            className="sidescroll-hero__track"
            style={{ transform: `translate3d(-${activeIndex * 100}%, 0, 0)` }}
          >
            {displaySlides.map((slide, idx) => (
              <div
                key={slide.id || idx}
                className={`sidescroll-slide sidescroll-slide--${slide.theme || 'dark-gold'}`}
              >
                <div className="sidescroll-slide__media">
                  <img
                    src={slide.imageUrl}
                    alt={slide.headline || slide.occasion}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                  />
                  <div className="sidescroll-slide__fade" />
                </div>

                <div className="sidescroll-slide__content">
                  <div className="sidescroll-slide__pill">
                    <Sparkles size={13} color="#FDE68A" />
                    <span>{slide.occasion || 'Featured Occasion'}</span>
                  </div>

                  <p className="sidescroll-slide__eyebrow">{slide.eyebrow}</p>

                  {idx === 0 ? (
                    <h1 className="sidescroll-slide__title">{slide.headline}</h1>
                  ) : (
                    <h2 className="sidescroll-slide__title">{slide.headline}</h2>
                  )}

                  <p className="sidescroll-slide__subtext">{slide.subtext}</p>

                  <div className="sidescroll-slide__actions">
                    <Link to={slide.ctaLink || '/categories'} className="btn-gold-glamour">
                      <span>{slide.ctaLabel || 'BOOK NOW'}</span>
                      <ArrowRight size={16} />
                    </Link>
                    <Link to="/checkout" className="btn btn-ghost-light btn-sm">
                      Book Your Decoration
                    </Link>
                    <Link to="/categories" className="btn btn-ghost-light btn-sm">
                      View All 20 Collections
                    </Link>
                  </div>

                  <div className="sidescroll-slide__meta">
                    <MapPin size={14} />
                    <span>
                      Beautiful celebrations, beautiful memories • Berhampur, Odisha &amp; Kolkata
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Left / Right Side-Scroll Arrows */}
          {displaySlides.length > 1 && (
            <>
              <button
                type="button"
                className="carousel-arrow carousel-arrow--left"
                onClick={prevSlide}
                aria-label="Previous occasion slide"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                type="button"
                className="carousel-arrow carousel-arrow--right"
                onClick={nextSlide}
                aria-label="Next occasion slide"
              >
                <ChevronRight size={20} />
              </button>
            </>
          )}

          {/* Slide Indicator Dots */}
          <div className="sidescroll-hero__dots" role="tablist" aria-label="Occasion slides">
            {displaySlides.map((slide, idx) => (
              <button
                key={slide.id || idx}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                aria-label={`Slide ${idx + 1}: ${slide.occasion}`}
                className={`sidescroll-dot ${idx === activeIndex ? 'active' : ''}`}
                onClick={() => setActiveIndex(idx)}
              />
            ))}
          </div>
        </div>

        {/* Occasion Quick Jump Tabs directly below banner */}
        {displaySlides.length > 1 && (
          <div className="sidescroll-occasion-tabs">
            {displaySlides.map((slide, idx) => (
              <button
                key={slide.id || idx}
                type="button"
                className={`sidescroll-tab ${idx === activeIndex ? 'active' : ''}`}
                onClick={() => setActiveIndex(idx)}
              >
                {slide.occasion}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
