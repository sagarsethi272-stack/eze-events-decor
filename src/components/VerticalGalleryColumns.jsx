import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, Sparkles, ArrowRight } from 'lucide-react';
import { VERTICAL_GALLERY_COLUMNS } from '../data/occasionCatalog';

/**
 * Dedicated Automatic Vertical Image Columns Gallery (separate from Hero Slider).
 * - 3 independent vertical columns moving continuously at different speeds
 * - Opposite scroll directions (Col 1 & 3 scroll UP, Col 2 scrolls DOWN)
 * - Duplicated image tracks for seamless infinite loop
 * - Varied editorial portrait heights, rounded corners, subtle shadows
 * - Pauses on hover, offers explicit Pause/Play toggle, and respects prefers-reduced-motion
 */
export default function VerticalGalleryColumns() {
  const [isPaused, setIsPaused] = useState(false);

  return (
    <section
      className="vertical-gallery-section"
      aria-label="Live Celebration Inspiration Wall"
    >
      <div className="container">
        <div className="vertical-gallery-layout">
          {/* Editorial Copy Column */}
          <div>
            <span className="section-eyebrow">
              <Sparkles size={13} />
              Celebration Lookbook
            </span>
            <h2 className="section-title">
              Every Indian Celebration, Styled to Feel Unforgettable
            </h2>
            <p className="section-subtitle" style={{ marginTop: 14 }}>
              From intimate candlelight bedroom surprises and first birthdays to rooftop proposals,
              pastel baby showers, Haldi courtyards, and grand wedding stages — explore our real
              celebration aesthetics crafted for homes and venues across Odisha &amp; Kolkata.
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12,
                margin: '24px 0',
              }}
            >
              <div className="card-panel" style={{ padding: 14 }}>
                <strong style={{ fontSize: '1.35rem', color: 'var(--eze-pink-dark)', fontFamily: 'var(--font-display)' }}>
                  20
                </strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--eze-muted)', fontWeight: 600 }}>
                  Curated Celebration Categories
                </div>
              </div>
              <div className="card-panel" style={{ padding: 14 }}>
                <strong style={{ fontSize: '1.35rem', color: 'var(--eze-purple)', fontFamily: 'var(--font-display)' }}>
                  200+
                </strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--eze-muted)', fontWeight: 600 }}>
                  Exact Theme Subcategories
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <Link to="/categories" className="btn btn-primary">
                Browse All 20 Categories
                <ArrowRight size={16} />
              </Link>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setIsPaused((p) => !p)}
                aria-pressed={isPaused}
              >
                {isPaused ? <Play size={15} /> : <Pause size={15} />}
                <span>{isPaused ? 'Resume Motion' : 'Pause Motion'}</span>
              </button>
            </div>
          </div>

          {/* 3-Column Automatically Scrolling Portrait Stage */}
          <div className={`vertical-columns-stage ${isPaused ? 'is-paused' : ''}`}>
            <div className="vertical-columns-grid">
              {VERTICAL_GALLERY_COLUMNS.map((col) => {
                // Duplicate items seamlessly for continuous infinite scroll
                const loopedItems = [...col.items, ...col.items];
                return (
                  <div key={col.id} className="vertical-col-viewport">
                    <div
                      className={`vertical-col-track ${
                        col.direction === 'down' ? 'vertical-col-track--down' : 'vertical-col-track--up'
                      }`}
                      style={{ '--col-duration': `${col.durationSec}s` }}
                    >
                      {loopedItems.map((card, i) => (
                        <Link
                          key={`${col.id}-${card.title}-${i}`}
                          to={`/category/${card.slug}`}
                          className={`vertical-photo-card vertical-photo-card--${card.heightClass}`}
                        >
                          <img
                            src={card.image}
                            alt={`${card.title} — ${card.category}`}
                            loading="lazy"
                            decoding="async"
                          />
                          <div className="vertical-photo-card__caption">
                            <span className="vertical-photo-card__title">{card.title}</span>
                            <span className="vertical-photo-card__cat">{card.category}</span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
