import React, { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  ChevronLeft,
  MessageCircle,
  Sparkles,
  Heart,
  ArrowUpDown,
  Layers,
} from 'lucide-react';
import { useProducts } from '../context/ProductContext';
import { useCart } from '../context/CartContext';
import { buildWhatsAppUrl, formatPriceINR, isEnquiryPrice } from '../config/businessConfig';

function CleanProductTile({ product }) {
  const { isWishlisted, toggleWishlist, addToCart } = useCart();
  const navigate = useNavigate();

  if (!product) return null;
  const wishlisted = isWishlisted(product.id);

  const handleBookNow = (e) => {
    e.preventDefault();
    addToCart(product, { quantity: 1 });
    navigate('/checkout');
  };

  return (
    <article className="cat-prod-card">
      <div className="cat-prod-card__media">
        <Link to={`/product/${product.slug}`} aria-label={product.name}>
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            decoding="async"
            onError={(e) => {
              if (e.currentTarget.dataset.fallbackApplied) return;
              e.currentTarget.dataset.fallbackApplied = '1';
              e.currentTarget.src =
                product.fallback_image_url || '/images/hero-royal-celebration.jpg';
            }}
          />
        </Link>
        {product.badge && <span className="cat-prod-card__badge">{product.badge}</span>}
        <button
          type="button"
          className={`cat-prod-card__heart ${wishlisted ? 'active' : ''}`}
          onClick={() => toggleWishlist(product)}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart size={16} fill={wishlisted ? '#E11D74' : 'none'} />
        </button>
      </div>

      <div className="cat-prod-card__body">
        <Link to={`/product/${product.slug}`} className="cat-prod-card__title">
          {product.name}
        </Link>

        <div className="cat-prod-card__meta">
          <span className="cat-prod-card__loc">At your location</span>
          <span
            className={
              isEnquiryPrice(product.price)
                ? 'cat-prod-card__price cat-prod-card__price--enquiry'
                : 'cat-prod-card__price'
            }
          >
            {isEnquiryPrice(product.price) ? '*Price on enquiry' : formatPriceINR(product.price)}
          </span>
        </div>

        <div className="cat-prod-card__footer">
          <button type="button" onClick={handleBookNow} className="btn-plum-book cat-prod-card__book">
            BOOK NOW
          </button>
          <Link to={`/product/${product.slug}`} className="cat-prod-card__details">
            Details
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function CategoryDetails() {
  const { categorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSubSlug = searchParams.get('sub') || '';
  const [sortBy, setSortBy] = useState('featured');

  const { activeCategories, getProductsByFilter } = useProducts();
  const category = activeCategories.find((c) => c.slug === categorySlug);

  const activeSubcategory = useMemo(
    () => (category ? category.subcategories.find((s) => s.slug === activeSubSlug) || null : null),
    [category, activeSubSlug]
  );

  // Exact relationship filtering — NEVER uses fuzzy keyword matching!
  const exactFilteredProducts = useMemo(() => {
    if (!category) return [];
    const list = getProductsByFilter(category.slug, activeSubSlug || null);
    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => (Number(a.price) || 9999999) - (Number(b.price) || 9999999));
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    }
    return list;
  }, [category, activeSubSlug, getProductsByFilter, sortBy]);

  // Enrich each subcategory with its real assigned product count & preview photo
  const visualSubcategories = useMemo(() => {
    if (!category) return [];
    return category.subcategories.map((sub) => {
      const subProducts = getProductsByFilter(category.slug, sub.slug);
      const previewImg = subProducts[0]?.image_url || sub.image_url || category.image_url;
      return {
        ...sub,
        productCount: subProducts.length,
        previewImg,
      };
    });
  }, [category, getProductsByFilter]);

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

  const selectSubcategory = (slug) => {
    setSortBy('featured');
    if (!slug) {
      setSearchParams({});
    } else {
      setSearchParams({ sub: slug });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="cat-browse-page">
      <div className="container">
        {/* Clean Clickable Breadcrumb */}
        <nav aria-label="Breadcrumb" className="cat-breadcrumb">
          <Link to="/">Home</Link>
          <ChevronRight size={14} />
          <Link to="/categories">Categories</Link>
          <ChevronRight size={14} />
          {activeSubcategory ? (
            <>
              <button
                type="button"
                className="cat-breadcrumb__btn"
                onClick={() => selectSubcategory('')}
              >
                {category.name}
              </button>
              <ChevronRight size={14} />
              <span className="cat-breadcrumb__current">{activeSubcategory.name}</span>
            </>
          ) : (
            <span className="cat-breadcrumb__current">{category.name}</span>
          )}
        </nav>

        {/* =====================================================================
            VIEW A: SUBCATEGORY SELECTED -> CLEAN PRODUCT GALLERY ONLY!
            No crowdy subcategory wall — customer immediately sees real designs.
           ===================================================================== */}
        {activeSubcategory ? (
          <>
            <div className="subcat-topbar">
              <div className="subcat-topbar__left">
                <button
                  type="button"
                  className="subcat-back-link"
                  onClick={() => selectSubcategory('')}
                >
                  <ChevronLeft size={16} />
                  <span>All {category.name} Themes</span>
                </button>
                <h1 className="subcat-topbar__title">{activeSubcategory.name}</h1>
                <p className="subcat-topbar__sub">
                  {exactFilteredProducts.length > 0
                    ? `${exactFilteredProducts.length} curated decoration design${exactFilteredProducts.length > 1 ? 's' : ''} • Styled at your venue across Odisha & Kolkata`
                    : `${category.name} collection • Custom setups available across Odisha & Kolkata`}
                </p>
              </div>

              <div className="subcat-topbar__controls">
                {exactFilteredProducts.length > 1 && (
                  <label className="cat-sort-pill" aria-label="Sort designs">
                    <ArrowUpDown size={14} color="#7C3AED" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="cat-sort-pill__select"
                    >
                      <option value="featured">Sort: Featured</option>
                      <option value="price-asc">Price: Low to High</option>
                      <option value="price-desc">Price: High to Low</option>
                    </select>
                  </label>
                )}
                <a
                  href={buildWhatsAppUrl('product', {
                    categoryName: category.name,
                    subcategoryName: activeSubcategory.name,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp btn-sm"
                >
                  <MessageCircle size={15} />
                  Custom Quote
                </a>
              </div>
            </div>

            {exactFilteredProducts.length > 0 ? (
              <div className="cat-prod-grid">
                {exactFilteredProducts.map((product) => (
                  <CleanProductTile key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="card-panel" style={{ textAlign: 'center', padding: '44px 22px', marginTop: 12 }}>
                <h2 style={{ margin: '0 0 10px', fontSize: '1.4rem' }}>
                  We are preparing new designs for this collection.
                </h2>
                <p style={{ color: 'var(--eze-muted)', maxWidth: 560, margin: '0 auto 22px' }}>
                  We are preparing new designs for{' '}
                  <strong>
                    {category.name} → {activeSubcategory.name}
                  </strong>
                  . Contact us for a custom decoration.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
                  <a
                    href={buildWhatsAppUrl('product', {
                      categoryName: category.name,
                      subcategoryName: activeSubcategory.name,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-whatsapp"
                  >
                    <MessageCircle size={17} />
                    Enquire on WhatsApp for {activeSubcategory.name}
                  </a>
                  <button
                    type="button"
                    onClick={() => selectSubcategory('')}
                    className="btn btn-secondary"
                  >
                    ← Back to {category.name} Themes
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          /* =====================================================================
             VIEW B: MAIN CATEGORY SELECTED -> CHERISHX / 7EVENTZZ VISUAL THEMES!
             Compact editorial header + Clean visual subcategory photo cards
             + Curated designs grid below.
             ===================================================================== */
          <>
            <div className="cat-header-strip">
              <div className="cat-header-strip__info">
                <span className="section-eyebrow" style={{ marginBottom: 6 }}>
                  <Sparkles size={13} />
                  {category.occasionGroup}
                </span>
                <h1 className="cat-header-strip__title">{category.name}</h1>
                <p className="cat-header-strip__desc">{category.description}</p>
              </div>
              <div className="cat-header-strip__actions">
                <a
                  href={buildWhatsAppUrl('product', { categoryName: category.name })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp btn-sm"
                >
                  <MessageCircle size={15} />
                  WhatsApp Enquiry
                </a>
                <Link to="/checkout" className="btn btn-secondary btn-sm">
                  Custom Request
                </Link>
              </div>
            </div>

            {/* Clean Visual Subcategory Cards Grid (CherishX / 7eventzz Style) */}
            <section className="cat-subcats-section" aria-label={`Themes in ${category.name}`}>
              <div className="cat-subcats-section__head">
                <h2 className="cat-subcats-section__title">
                  <Layers size={18} color="#E11D74" />
                  <span>Explore {category.name} Themes</span>
                </h2>
                <span className="cat-subcats-section__count">
                  {visualSubcategories.length} Collections
                </span>
              </div>

              <div className="subcat-visual-grid">
                {visualSubcategories.map((sub) => (
                  <button
                    key={sub.compositeKey}
                    type="button"
                    className="subcat-visual-card"
                    onClick={() => selectSubcategory(sub.slug)}
                  >
                    <div className="subcat-visual-card__media">
                      <img
                        src={sub.previewImg}
                        alt={sub.name}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          if (e.currentTarget.dataset.fallbackApplied) return;
                          e.currentTarget.dataset.fallbackApplied = '1';
                          e.currentTarget.src = category.image_url || '/images/hero-royal-celebration.jpg';
                        }}
                      />
                      {sub.productCount > 0 && (
                        <span className="subcat-visual-card__pill">
                          {sub.productCount} {sub.productCount === 1 ? 'Design' : 'Designs'}
                        </span>
                      )}
                    </div>
                    <div className="subcat-visual-card__body">
                      <span className="subcat-visual-card__name">{sub.name}</span>
                      <span className="subcat-visual-card__cta">
                        {sub.productCount > 0 ? 'View Designs' : 'Explore'}
                        <ChevronRight size={14} />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Featured / All Designs in This Category */}
            {exactFilteredProducts.length > 0 && (
              <section className="cat-all-designs-section" aria-label={`All designs in ${category.name}`}>
                <div className="cat-subcats-section__head">
                  <h2 className="cat-subcats-section__title">
                    All Designs in {category.name} ({exactFilteredProducts.length})
                  </h2>
                  <label className="cat-sort-pill" aria-label="Sort designs">
                    <ArrowUpDown size={14} color="#7C3AED" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="cat-sort-pill__select"
                    >
                      <option value="featured">Sort: Featured</option>
                      <option value="price-asc">Price: Low to High</option>
                      <option value="price-desc">Price: High to Low</option>
                    </select>
                  </label>
                </div>

                <div className="cat-prod-grid">
                  {exactFilteredProducts.map((product) => (
                    <CleanProductTile key={product.id} product={product} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
