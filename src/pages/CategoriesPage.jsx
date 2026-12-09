import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight, Sparkles } from 'lucide-react';
import { useProducts } from '../context/ProductContext';
import { OCCASION_GROUPS } from '../data/occasionCatalog';

export default function CategoriesPage() {
  const { activeCategories } = useProducts();
  const [selectedGroup, setSelectedGroup] = useState('All');
  const [query, setQuery] = useState('');

  const filtered = activeCategories.filter((cat) => {
    if (selectedGroup !== 'All' && cat.occasionGroup !== selectedGroup) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      cat.name.toLowerCase().includes(q) ||
      cat.description.toLowerCase().includes(q) ||
      cat.subcategories.some((s) => s.name.toLowerCase().includes(q))
    );
  });

  return (
    <div className="section-block">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="section-eyebrow">
              <Sparkles size={13} />
              Complete Catalogue
            </span>
            <h1 className="section-title">All {activeCategories.length} EZE Events Decoration Categories</h1>
            <p className="section-subtitle">
              Browse every celebration category and jump straight into exact subcategory themes for
              Indian homes, hotels, rooftops, and event venues.
            </p>
          </div>
          <div style={{ minWidth: 260, flex: '0 1 340px' }}>
            <div className="header-search__box">
              <Search size={17} color="#9333EA" />
              <input
                type="search"
                className="header-search__input"
                placeholder="Filter categories or themes..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="chip-row" style={{ marginBottom: 28 }}>
          <button
            type="button"
            className={`chip ${selectedGroup === 'All' ? 'active' : ''}`}
            onClick={() => setSelectedGroup('All')}
          >
            All Occasions ({activeCategories.length})
          </button>
          {OCCASION_GROUPS.map((group) => (
            <button
              key={group}
              type="button"
              className={`chip ${selectedGroup === group ? 'active' : ''}`}
              onClick={() => setSelectedGroup(group)}
            >
              {group}
            </button>
          ))}
        </div>

        <div className="grid-3">
          {filtered.map((cat) => (
            <article key={cat.slug} className="category-card">
              <Link to={`/category/${cat.slug}`} className="category-card__media">
                <img src={cat.image_url} alt={cat.name} loading="lazy" />
              </Link>
              <div className="category-card__body">
                <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--eze-purple)' }}>
                  {cat.occasionGroup}
                </span>
                <Link to={`/category/${cat.slug}`}>
                  <h2 className="category-card__name" style={{ fontSize: '1.18rem' }}>
                    {cat.name}
                  </h2>
                </Link>
                <p style={{ margin: '2px 0 8px', fontSize: '0.85rem', color: 'var(--eze-muted)' }}>
                  {cat.description}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                  {cat.subcategories.slice(0, 5).map((sub) => (
                    <Link
                      key={sub.compositeKey}
                      to={`/category/${cat.slug}?sub=${sub.slug}`}
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        padding: '3px 9px',
                        borderRadius: 999,
                        background: 'var(--eze-cream)',
                        border: '1px solid var(--eze-border)',
                      }}
                    >
                      {sub.name}
                    </Link>
                  ))}
                  {cat.subcategories.length > 5 && (
                    <span style={{ fontSize: '0.74rem', color: 'var(--eze-pink-dark)', fontWeight: 700, alignSelf: 'center' }}>
                      +{cat.subcategories.length - 5} more
                    </span>
                  )}
                </div>
                <Link
                  to={`/category/${cat.slug}`}
                  className="btn btn-secondary btn-sm"
                  style={{ marginTop: 'auto' }}
                >
                  Explore {cat.subcategories.length} Subcategories
                  <ArrowRight size={14} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
