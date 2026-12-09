import React from 'react';
import { Link } from 'react-router-dom';
import { DEFAULT_HOMEPAGE_CMS } from '../services/bannerStore';

/**
 * Editorial Staggered Collage — "Turning Moments Into Everlasting Memories" (Screenshot 4 look)
 * 5-column asymmetrical rounded mosaic with tall hero centerpiece & subtle serif watermark.
 * All 7 photos are editable from Admin -> Banners & Slides.
 */
export default function CelebratingMomentsCollage({ items = null }) {
  const list =
    Array.isArray(items) && items.length >= 7
      ? items
      : DEFAULT_HOMEPAGE_CMS.momentsCollageImages;

  return (
    <section className="moments-collage-section" id="celebration-gallery">
      <div className="container">
        <div className="cherish-section-heading">
          <h2>Turning Moments Into Everlasting Memories</h2>
          <p>
            Real Indian home birthdays, candlelight evenings, Haldi courtyards, baby showers, and
            rooftop proposals styled by EZE EVENTS &amp; DECOR.
          </p>
        </div>

        <div className="moments-collage-stage">
          <div className="moments-watermark moments-watermark--top" aria-hidden="true">
            CELEBRATING MOMENTS
          </div>

          <div className="moments-grid">
            {/* Col 1: Flanking portrait */}
            <Link to={`/category/${list[0].slug}`} className="moments-tile moments-tile--flank">
              <img src={list[0].image} alt={list[0].label} loading="lazy" />
              <span className="moments-tile__tag">{list[0].label}</span>
            </Link>

            {/* Col 2: Stacked twin cards */}
            <div className="moments-col-stack">
              <Link to={`/category/${list[1].slug}`} className="moments-tile moments-tile--half">
                <img src={list[1].image} alt={list[1].label} loading="lazy" />
                <span className="moments-tile__tag">{list[1].label}</span>
              </Link>
              <Link to={`/category/${list[2].slug}`} className="moments-tile moments-tile--half">
                <img src={list[2].image} alt={list[2].label} loading="lazy" />
                <span className="moments-tile__tag">{list[2].label}</span>
              </Link>
            </div>

            {/* Col 3: Tall Centerpiece Hero Portrait */}
            <Link to={`/category/${list[3].slug}`} className="moments-tile moments-tile--center">
              <img src={list[3].image} alt={list[3].label} loading="lazy" />
              <span className="moments-tile__tag">{list[3].label.replace(' (Center Hero)', '')}</span>
            </Link>

            {/* Col 4: Stacked twin cards */}
            <div className="moments-col-stack">
              <Link to={`/category/${list[4].slug}`} className="moments-tile moments-tile--half">
                <img src={list[4].image} alt={list[4].label} loading="lazy" />
                <span className="moments-tile__tag">{list[4].label}</span>
              </Link>
              <Link to={`/category/${list[5].slug}`} className="moments-tile moments-tile--half">
                <img src={list[5].image} alt={list[5].label} loading="lazy" />
                <span className="moments-tile__tag">{list[5].label}</span>
              </Link>
            </div>

            {/* Col 5: Flanking portrait */}
            <Link to={`/category/${list[6].slug}`} className="moments-tile moments-tile--flank">
              <img src={list[6].image} alt={list[6].label} loading="lazy" />
              <span className="moments-tile__tag">{list[6].label}</span>
            </Link>
          </div>

          <div className="moments-overlay-caption" aria-hidden="true">
            CELEBRATING MOMENTS
          </div>
        </div>
      </div>
    </section>
  );
}
