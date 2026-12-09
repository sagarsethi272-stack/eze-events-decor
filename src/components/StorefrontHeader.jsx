import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  Menu,
  X,
  ChevronDown,
  Phone,
  MessageCircle,
  Sparkles,
  LogOut,
  ShieldCheck,
  Briefcase,
  CalendarHeart,
} from 'lucide-react';
import { BUSINESS_CONFIG, buildWhatsAppUrl, formatPriceINR } from '../config/businessConfig';
import { OCCASION_GROUPS } from '../data/occasionCatalog';
import { useProducts } from '../context/ProductContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function StorefrontHeader() {
  const { activeCategories, searchCatalog } = useProducts();
  const { cartCount, wishlistCount } = useCart();
  const { isAuthenticated, profile, isAdmin, isVendor, signOut } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [announcementIdx, setAnnouncementIdx] = useState(0);
  const [megaOpen, setMegaOpen] = useState(false);
  const [megaPinned, setMegaPinned] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setAnnouncementIdx((prev) => (prev + 1) % BUSINESS_CONFIG.announcements.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setMegaOpen(false);
    setMegaPinned(false);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setMegaOpen(false);
        setMegaPinned(false);
        setAccountMenuOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const searchResults = searchQuery.trim().length >= 2 ? searchCatalog(searchQuery) : null;

  const groupedCategories = OCCASION_GROUPS.map((group) => ({
    group,
    items: activeCategories.filter((c) => c.occasionGroup === group),
  })).filter((g) => g.items.length > 0);

  return (
    <>
      {/* 1. Announcement Bar */}
      <div className="announcement-bar" role="region" aria-label="Promotional announcements">
        <div className="announcement-bar__inner">
          <div className="announcement-bar__msg">
            <Sparkles size={15} />
            <span>{BUSINESS_CONFIG.announcements[announcementIdx]}</span>
          </div>
          <a
            href={BUSINESS_CONFIG.phoneHref}
            className="desktop-only"
            style={{ fontSize: '0.8rem', whiteSpace: 'nowrap', opacity: 0.95 }}
          >
            Call: {BUSINESS_CONFIG.phoneDisplay}
          </a>
        </div>
      </div>

      {/* 2. Main Header & Navigation with Mega-Menu */}
      <header
        className="site-header"
        onMouseLeave={() => {
          if (!megaPinned) setMegaOpen(false);
        }}
      >
        <div className="container">
          <div className="header-main">
            {/* Brand Logo */}
            <Link to="/" className="brand-logo" aria-label="EZE EVENTS & DECOR Home">
              <div className="brand-logo__mark">E</div>
              <div className="brand-logo__text">
                <span className="brand-logo__name">EZE EVENTS &amp; DECOR</span>
                <span className="brand-logo__sub">Berhampur • Odisha &amp; Kolkata</span>
              </div>
            </Link>

            {/* Large Search Bar */}
            <div className="header-search" ref={searchRef}>
              <div className="header-search__box">
                <Search size={18} color="#9333EA" />
                <input
                  type="search"
                  className="header-search__input"
                  placeholder="Search birthdays, romantic rooms, baby shower, mandap, balloon arch..."
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  aria-label="Search decorations and categories"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 2 }}
                    aria-label="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              {searchOpen && searchResults && (
                <div className="search-dropdown">
                  {searchResults.categories.length === 0 && searchResults.products.length === 0 ? (
                    <p style={{ margin: 4, fontSize: '0.88rem', color: 'var(--eze-muted)' }}>
                      No exact matches for &ldquo;{searchQuery}&rdquo;. Try browsing all 20 categories or
                      requesting a custom setup on WhatsApp.
                    </p>
                  ) : (
                    <>
                      {searchResults.categories.length > 0 && (
                        <div style={{ marginBottom: 12 }}>
                          <div className="mega-group__title">Categories ({searchResults.categories.length})</div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {searchResults.categories.slice(0, 6).map((cat) => (
                              <Link
                                key={cat.slug}
                                to={`/category/${cat.slug}`}
                                className="chip"
                                style={{ padding: '5px 11px', fontSize: '0.8rem' }}
                              >
                                {cat.name}
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                      {searchResults.products.length > 0 && (
                        <div>
                          <div className="mega-group__title">Decorations ({searchResults.products.length})</div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {searchResults.products.slice(0, 5).map((prod) => (
                              <Link
                                key={prod.id}
                                to={`/product/${prod.slug}`}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 10,
                                  padding: 6,
                                  borderRadius: 10,
                                  background: 'var(--eze-cream)',
                                }}
                              >
                                <img
                                  src={prod.image_url}
                                  alt={prod.name}
                                  style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover' }}
                                />
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{prod.name}</div>
                                  <div style={{ fontSize: '0.76rem', color: 'var(--eze-muted)' }}>
                                    {prod.category_name}
                                    {prod.subcategory_name ? ` • ${prod.subcategory_name}` : ''}
                                  </div>
                                </div>
                                <span style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--eze-pink-dark)' }}>
                                  {formatPriceINR(prod.price)}
                                </span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Right Utility Actions */}
            <div className="header-actions">
              <a
                href={buildWhatsAppUrl('general')}
                target="_blank"
                rel="noopener noreferrer"
                className="icon-pill desktop-only"
                title={`WhatsApp ${BUSINESS_CONFIG.whatsappDisplay}`}
              >
                <MessageCircle size={17} color="#16A34A" />
                <span>WhatsApp</span>
              </a>

              <Link to="/wishlist" className="icon-pill" aria-label="Wishlist">
                <Heart size={17} color="#E11D74" />
                <span className="desktop-only">Wishlist</span>
                {wishlistCount > 0 && <span className="count-badge">{wishlistCount}</span>}
              </Link>

              <Link to="/cart" className="icon-pill" aria-label="Shopping Cart">
                <ShoppingBag size={17} color="#7C3AED" />
                <span className="desktop-only">Cart</span>
                {cartCount > 0 && <span className="count-badge">{cartCount}</span>}
              </Link>

              {isAuthenticated ? (
                <div style={{ position: 'relative' }}>
                  <button
                    type="button"
                    className="icon-pill"
                    onClick={() => setAccountMenuOpen((o) => !o)}
                    aria-expanded={accountMenuOpen}
                  >
                    <User size={17} color="#E11D74" />
                    <span className="desktop-only">
                      {profile?.name ? profile.name.split(' ')[0] : 'Account'}
                    </span>
                    <ChevronDown size={14} />
                  </button>
                  {accountMenuOpen && (
                    <div
                      style={{
                        position: 'absolute',
                        right: 0,
                        top: 'calc(100% + 8px)',
                        width: 230,
                        background: '#fff',
                        borderRadius: 16,
                        border: '1px solid var(--eze-border)',
                        boxShadow: '0 20px 44px rgba(30,22,41,0.16)',
                        padding: 10,
                        zIndex: 130,
                      }}
                    >
                      <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--eze-border)', marginBottom: 6 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                          {profile?.name || 'EZE Customer'}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--eze-muted)' }}>{profile?.email}</div>
                      </div>
                      <Link to="/account" className="mega-cat-item">
                        My Profile &amp; Bookings
                      </Link>
                      <Link to="/account?tab=reminders" className="mega-cat-item">
                        <CalendarHeart size={14} style={{ display: 'inline', marginRight: 6 }} />
                        Special Date Reminders
                      </Link>
                      <Link to="/wishlist" className="mega-cat-item">
                        Saved Wishlist
                      </Link>
                      {isVendor && (
                        <Link to="/vendor" className="mega-cat-item" style={{ color: 'var(--eze-purple)' }}>
                          <Briefcase size={14} style={{ display: 'inline', marginRight: 6 }} />
                          Vendor Portal
                        </Link>
                      )}
                      {isAdmin && (
                        <Link to="/admin" className="mega-cat-item" style={{ color: 'var(--eze-pink-dark)' }}>
                          <ShieldCheck size={14} style={{ display: 'inline', marginRight: 6 }} />
                          Admin Dashboard
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          await signOut();
                          navigate('/');
                        }}
                        className="mega-cat-item"
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          border: 'none',
                          background: 'transparent',
                          cursor: 'pointer',
                          color: '#dc2626',
                        }}
                      >
                        <LogOut size={14} style={{ display: 'inline', marginRight: 6 }} />
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="desktop-only" style={{ display: 'inline-flex', gap: 6 }}>
                  <Link to="/auth?mode=login" className="icon-pill">
                    <User size={16} />
                    <span>Login</span>
                  </Link>
                  <Link to="/auth?mode=signup" className="btn btn-primary btn-sm">
                    Sign Up
                  </Link>
                </div>
              )}

              <button
                type="button"
                className="icon-pill mobile-only mobile-menu-toggle"
                onClick={() => setMobileMenuOpen((o) => !o)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>

          {/* Primary Navigation Bar */}
          <nav className="header-nav desktop-only" aria-label="Main navigation">
            <div className="header-nav__list">
              <div className="header-nav__links">
                <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>
                  Home
                </Link>
                <button
                  type="button"
                  className={`nav-link ${megaOpen || location.pathname.startsWith('/categor') ? 'active' : ''}`}
                  onMouseEnter={() => setMegaOpen(true)}
                  onClick={() => {
                    if (megaPinned && megaOpen) {
                      setMegaPinned(false);
                      setMegaOpen(false);
                    } else {
                      setMegaPinned(true);
                      setMegaOpen(true);
                    }
                  }}
                  aria-expanded={megaOpen}
                >
                  <span>All Categories (20)</span>
                  <ChevronDown size={15} />
                </button>
                <Link to="/collections/bestsellers" className="nav-link">
                  Bestsellers
                </Link>
                <Link to="/collections/new-arrivals" className="nav-link">
                  New Arrivals
                </Link>
                <Link to="/about" className="nav-link">
                  About Us
                </Link>
                <Link to="/contact" className="nav-link">
                  Contact
                </Link>
                <Link to="/account?tab=reminders" className="nav-link">
                  Date Reminders
                </Link>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <a
                  href={BUSINESS_CONFIG.phoneHref}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 700, color: 'var(--eze-muted)' }}
                >
                  <Phone size={14} color="#E11D74" />
                  {BUSINESS_CONFIG.phoneDisplay}
                </a>
                <Link to="/checkout" className="btn btn-primary btn-sm">
                  Book Now
                </Link>
              </div>
            </div>
          </nav>
        </div>

        {/* Desktop Occasion-Grouped Mega Menu */}
        {megaOpen && (
          <div className="mega-menu desktop-only" onMouseEnter={() => setMegaOpen(true)}>
            <div className="container">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.18rem' }}>
                    Explore All 20 Celebration Decoration Categories
                  </strong>
                  <span style={{ marginLeft: 12, fontSize: '0.82rem', color: 'var(--eze-muted)' }}>
                    Grouped by Indian Occasion • Exact Subcategory Filtering
                  </span>
                </div>
                <Link to="/categories" className="btn btn-secondary btn-sm">
                  View Full Catalogue
                </Link>
              </div>
              <div className="mega-menu__grid">
                {groupedCategories.map(({ group, items }) => (
                  <div key={group} className="mega-group">
                    <h4 className="mega-group__title">{group}</h4>
                    {items.map((cat) => (
                      <Link key={cat.slug} to={`/category/${cat.slug}`} className="mega-cat-item">
                        {cat.name}
                        <span style={{ float: 'right', fontSize: '0.73rem', color: 'var(--eze-muted)' }}>
                          {cat.subcategories.length} themes
                        </span>
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            className="mobile-nav-drawer mobile-only-block"
            aria-label="Mobile navigation"
          >
            <div className="mobile-nav-drawer__links">
              <Link to="/" className="mega-cat-item">Home</Link>
              <Link to="/categories" className="mega-cat-item">All 20 Categories</Link>
              <Link to="/collections/bestsellers" className="mega-cat-item">Bestsellers</Link>
              <Link to="/collections/new-arrivals" className="mega-cat-item">New Arrivals</Link>
              <Link to="/about" className="mega-cat-item">About Us</Link>
              <Link to="/contact" className="mega-cat-item">Contact</Link>
              <Link to="/account?tab=reminders" className="mega-cat-item">Special Date Reminders</Link>
              <Link to="/checkout" className="btn btn-primary" style={{ marginTop: 6, width: '100%' }}>
                Book Now
              </Link>
              <div className="mobile-nav-drawer__pair">
                <a href={BUSINESS_CONFIG.phoneHref} className="btn btn-secondary btn-sm">
                  <Phone size={15} /> Call Us
                </a>
                <a
                  href={buildWhatsAppUrl('general')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp btn-sm"
                >
                  <MessageCircle size={15} /> WhatsApp
                </a>
              </div>
              {!isAuthenticated && (
                <div className="mobile-nav-drawer__pair">
                  <Link to="/auth?mode=login" className="btn btn-secondary btn-sm">Login</Link>
                  <Link to="/auth?mode=signup" className="btn btn-primary btn-sm">Sign Up</Link>
                </div>
              )}
            </div>
            <div className="mega-group__title">Quick Categories</div>
            <div className="mobile-nav-drawer__chips">
              {activeCategories.map((cat) => (
                <Link key={cat.slug} to={`/category/${cat.slug}`} className="chip">
                  {cat.name}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
