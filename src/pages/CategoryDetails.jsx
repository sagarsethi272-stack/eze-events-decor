import React from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChevronRight, MessageCircle, Sparkles, SlidersHorizontal } from 'lucide-react';
import { useProducts } from '../context/ProductContext';
import ProductCard from '../components/ProductCard';
import { buildWhatsAppUrl } from '../config/businessConfig';

export default function CategoryDetails() {
  const { categorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSubSlug = searchParams.get('sub') || '';

  const { activeCategories, getProductsByFilter } = useProducts();
  const category = activeCategories.find((c) => c.slug === categorySlug);

  if (!category) {
    return (
      <div className="container" style={{ padding: '72px 20px', textAlign: 'center' }}>
        <h1>Category Not Found</h1>
        <p style={{ color: 'var(--eze-muted)' }}>
          The requested decoration category could not be located. Explore all 20 EZE Events
          categories below.
        </p>
        <Link to="/categories" className="btn btn-primary" style={{ marginTop: 12 }}>
          View All 20 Categories
        </Link>
      </div>
    );
  }

  const activeSubcategory = category.subcategories.find((s) => s.slug === activeSubSlug) || null;

  // Exact relationship filtering: NEVER fuzzy/generic keyword matching!
  const exactFilteredProducts = getProductsByFilter(category.slug, activeSubSlug || null);
  const allCategoryProducts = getProductsByFilter(category.slug, null);

  const selectSubcategory = (slug) => {
    if (!slug) {
      setSearchParams({});
    } else {
      setSearchParams({ sub: slug });
    }
  };

  return (
    <div className="section-block">
      <div className="container">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.84rem',
            color: 'var(--eze-muted)',
            marginBottom: 18,
            flexWrap: 'wrap',
          }}
        >
          <Link to="/">Home</Link>
          <ChevronRight size={14} />
          <Link to="/categories">All Categories</Link>
          <ChevronRight size={14} />
          <span style={{ color: 'var(--eze-charcoal)', fontWeight: 700 }}>{category.name}</span>
          {activeSubcategory && (
            <>
              <ChevronRight size={14} />
              <span style={{ color: 'var(--eze-pink-dark)', fontWeight: 700 }}>
                {activeSubcategory.name}
              </span>
            </>
          )}
        </nav>

        {/* Category Hero Card */}
        <div className="card-panel category-hero-card">
          <div style={{ padding: 30, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <span className="section-eyebrow" style={{ width: 'fit-content' }}>
              <Sparkles size={13} />
              {category.occasionGroup}
            </span>
            <h1 className="section-title" style={{ marginTop: 4 }}>
              {activeSubcategory ? `${activeSubcategory.name}` : category.name}
            </h1>
            <p style={{ color: 'var(--eze-muted)', marginTop: 10 }}>
              {activeSubcategory
                ? `Exact ${category.name} → ${activeSubcategory.name} collection styled by EZE EVENTS & DECOR across Odisha & Kolkata.`
                : category.description}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
              <a
                href={buildWhatsAppUrl('product', {
                  categoryName: category.name,
                  subcategoryName: activeSubcategory?.name,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp btn-sm"
              >
                <MessageCircle size={15} />
                Enquire on WhatsApp
              </a>
              <Link to="/checkout" className="btn btn-secondary btn-sm">
                Custom Booking Request
              </Link>
            </div>
          </div>
          <div style={{ minHeight: 240 }}>
            <img
              src={activeSubcategory?.image_url || category.image_url}
              alt={activeSubcategory?.name || category.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        </div>

        {/* Exact Subcategory Selector Chips */}
        <div className="card-panel" style={{ padding: 18, marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <SlidersHorizontal size={16} color="#E11D74" />
            <strong style={{ fontSize: '0.92rem' }}>
              Exact Subcategories in {category.name} ({category.subcategories.length})
            </strong>
          </div>
          <div className="chip-row">
            <button
              type="button"
              className={`chip ${!activeSubSlug ? 'active' : ''}`}
              onClick={() => selectSubcategory('')}
            >
              All in {category.name} ({allCategoryProducts.length})
            </button>
            {category.subcategories.map((sub) => {
              const count = getProductsByFilter(category.slug, sub.slug).length;
              return (
                <button
                  key={sub.compositeKey}
                  type="button"
                  className={`chip ${activeSubSlug === sub.slug ? 'active' : ''}`}
                  onClick={() => selectSubcategory(sub.slug)}
                >
                  <span>{sub.name}</span>
                  {count > 0 && (
                    <span style={{ opacity: 0.78, fontSize: '0.76rem' }}>({count})</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Exact Matched Products Grid */}
        {exactFilteredProducts.length > 0 ? (
          <div className="grid-4">
            {exactFilteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="card-panel" style={{ textAlign: 'center', padding: 44 }}>
            <h2 style={{ margin: '0 0 10px', fontSize: '1.45rem' }}>
              We are preparing new designs for this collection.
            </h2>
            <p style={{ color: 'var(--eze-muted)', maxWidth: 600, margin: '0 auto 20px' }}>
              We are preparing new designs for{' '}
              <strong>
                {category.name}
                {activeSubcategory ? ` → ${activeSubcategory.name}` : ''}
              </strong>
              . Contact us for a custom decoration.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
              <a
                href={buildWhatsAppUrl('product', {
                  categoryName: category.name,
                  subcategoryName: activeSubcategory?.name,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp"
              >
                <MessageCircle size={17} />
                Enquire on WhatsApp for {activeSubcategory?.name || category.name}
              </a>
              {activeSubSlug && (
                <button
                  type="button"
                  onClick={() => selectSubcategory('')}
                  className="btn btn-secondary"
                >
                  Show All {category.name} Setups
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
