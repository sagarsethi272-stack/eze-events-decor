import React, { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Upload,
  Save,
  ArrowUp,
  ArrowDown,
  Sparkles,
  CheckCircle2,
  Image as ImageIcon,
} from 'lucide-react';
import {
  DEFAULT_HOMEPAGE_CMS,
  fetchHomepageCms,
  saveHomepageCms,
  uploadBannerSlideImage,
} from '../../services/bannerStore';
import { useProducts } from '../../context/ProductContext';

export default function BannerSlideManager() {
  const { categories } = useProducts();
  const [cms, setCms] = useState(DEFAULT_HOMEPAGE_CMS);
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Quick-add form for new Top Side-Scrolling Occasion Slide
  const [newSlide, setNewSlide] = useState({
    occasion: '',
    eyebrow: '',
    headline: '',
    subtext: '',
    ctaLabel: 'BOOK NOW',
    ctaLink: '/categories',
    imageUrl: '/images/hero-royal-celebration.jpg',
    theme: 'dark-gold',
  });

  // Quick-add form for Seasonal Occasion Carousel Card (e.g., Christmas / Diwali / Valentine's)
  const [newSeasonalCard, setNewSeasonalCard] = useState({
    title: '',
    locationLabel: 'At your location',
    price: 0,
    badge: 'Hot Seller',
    imageUrl: '/images/cat-corporate.jpg',
    link: '/checkout',
  });

  useEffect(() => {
    fetchHomepageCms().then(setCms);
  }, []);

  const persistCms = async (nextCms, message = 'Homepage slides & occasion banners saved!') => {
    setSaving(true);
    setFeedback({ type: '', text: '' });
    const res = await saveHomepageCms(nextCms);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error || 'Unable to save homepage banners.' });
    } else {
      setCms(nextCms);
      setFeedback({
        type: 'ok',
        text: `${message} (${res.mode === 'supabase' ? 'Synced to Supabase' : 'Saved locally'})`,
      });
    }
    setSaving(false);
  };

  const handleUploadImage = async (file, onUrlReady, keyId) => {
    if (!file) return;
    setUploadingId(keyId);
    const { url, error } = await uploadBannerSlideImage(file);
    if (error || !url) {
      // Fallback: local object/data URL preview if Supabase Storage isn't configured yet
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onUrlReady(reader.result);
          setFeedback({
            type: 'ok',
            text: 'Image loaded for preview (connect Supabase Storage in .env for cloud hosting).',
          });
        }
        setUploadingId('');
      };
      reader.readAsDataURL(file);
      return;
    }
    onUrlReady(url);
    setFeedback({ type: 'ok', text: 'Image uploaded to Supabase Storage!' });
    setUploadingId('');
  };

  const addTopSlide = async (e) => {
    e.preventDefault();
    if (!newSlide.occasion.trim() || !newSlide.headline.trim()) return;
    const created = {
      ...newSlide,
      id: `slide-${Date.now()}`,
      occasion: newSlide.occasion.trim(),
      eyebrow: newSlide.eyebrow.trim() || `${newSlide.occasion.trim().toUpperCase()} SPECIAL`,
      headline: newSlide.headline.trim(),
      subtext: newSlide.subtext.trim(),
      isActive: true,
      sortOrder: cms.topHeroSlides.length + 1,
    };
    const next = { ...cms, topHeroSlides: [created, ...cms.topHeroSlides] };
    await persistCms(next, `Added "${created.occasion}" slide to top side-scrolling banner!`);
    setNewSlide({
      occasion: '',
      eyebrow: '',
      headline: '',
      subtext: '',
      ctaLabel: 'BOOK NOW',
      ctaLink: '/categories',
      imageUrl: '/images/hero-royal-celebration.jpg',
      theme: 'dark-gold',
    });
  };

  const moveSlide = (index, dir) => {
    const arr = [...cms.topHeroSlides];
    const target = index + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[index], arr[target]] = [arr[target], arr[index]];
    setCms({ ...cms, topHeroSlides: arr });
  };

  const updateSlideField = (id, field, value) => {
    setCms((prev) => ({
      ...prev,
      topHeroSlides: prev.topHeroSlides.map((s) => (s.id === id ? { ...s, [field]: value } : s)),
    }));
  };

  const deleteSlide = (id) => {
    setCms((prev) => ({
      ...prev,
      topHeroSlides: prev.topHeroSlides.filter((s) => s.id !== id),
    }));
  };

  const addSeasonalCard = async (e) => {
    e.preventDefault();
    if (!newSeasonalCard.title.trim()) return;
    const card = {
      ...newSeasonalCard,
      id: `seas-${Date.now()}`,
      title: newSeasonalCard.title.trim(),
      price: Number(newSeasonalCard.price) > 0 ? Number(newSeasonalCard.price) : 0,
    };
    const next = {
      ...cms,
      seasonalSection: {
        ...cms.seasonalSection,
        cards: [card, ...(cms.seasonalSection.cards || [])],
      },
    };
    await persistCms(next, `Added "${card.title}" to ${cms.seasonalSection.title}!`);
    setNewSeasonalCard({
      title: '',
      locationLabel: 'At your location',
      price: 0,
      badge: 'Hot Seller',
      imageUrl: '/images/cat-corporate.jpg',
      link: '/checkout',
    });
  };

  const deleteSeasonalCard = (cardId) => {
    setCms((prev) => ({
      ...prev,
      seasonalSection: {
        ...prev.seasonalSection,
        cards: prev.seasonalSection.cards.filter((c) => c.id !== cardId),
      },
    }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header Save Bar */}
      <div
        className="card-panel"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          background: 'var(--grad-soft-festive)',
        }}
      >
        <div>
          <span className="section-eyebrow" style={{ marginBottom: 4 }}>
            <Sparkles size={13} />
            CherishX-Style Homepage CMS
          </span>
          <h1 style={{ margin: 0, fontSize: '1.45rem' }}>
            Banners, Side-Scrolling Hero Slides &amp; Seasonal Occasions
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--eze-muted)' }}>
            Add or swap slides for ANY occasion — Christmas, Diwali, Valentine&apos;s, New Year,
            Birthday Glamour, Haldi, Baby Shower — and publish live to the homepage.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={saving}
          onClick={() => persistCms(cms)}
        >
          <Save size={16} />
          {saving ? 'Publishing...' : 'Publish All Changes Live'}
        </button>
      </div>

      {feedback.text && (
        <div
          className="card-panel"
          style={{
            padding: 14,
            background: feedback.type === 'error' ? '#fef2f2' : '#f0fdf4',
            color: feedback.type === 'error' ? '#b91c1c' : '#166534',
            fontWeight: 700,
            fontSize: '0.88rem',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          {feedback.type === 'ok' && <CheckCircle2 size={17} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 1. ADD NEW TOP SIDE-SCROLLING OCCASION SLIDE */}
      <form className="card-panel" onSubmit={addTopSlide}>
        <h2 style={{ margin: '0 0 14px', fontSize: '1.28rem' }}>
          1. Add New Top Side-Scrolling Occasion Slide
        </h2>
        <div className="form-grid">
          <div className="form-field">
            <label className="form-label">Occasion Name * (e.g., Christmas Special, Diwali Decor)</label>
            <input
              className="form-input"
              required
              value={newSlide.occasion}
              onChange={(e) => setNewSlide({ ...newSlide, occasion: e.target.value })}
              placeholder="e.g., Christmas Decorations"
            />
          </div>
          <div className="form-field">
            <label className="form-label">Slide Headline *</label>
            <input
              className="form-input"
              required
              value={newSlide.headline}
              onChange={(e) => setNewSlide({ ...newSlide, headline: e.target.value })}
              placeholder="e.g., MAGICAL CHRISTMAS OFFICE & HOME DECOR"
            />
          </div>
          <div className="form-field">
            <label className="form-label">Eyebrow Subtitle</label>
            <input
              className="form-input"
              value={newSlide.eyebrow}
              onChange={(e) => setNewSlide({ ...newSlide, eyebrow: e.target.value })}
              placeholder="e.g., ADD FESTIVE CHEER TO YOUR"
            />
          </div>
          <div className="form-field">
            <label className="form-label">Banner Colour Theme</label>
            <select
              className="form-select"
              value={newSlide.theme}
              onChange={(e) => setNewSlide({ ...newSlide, theme: e.target.value })}
            >
              <option value="dark-gold">Dark Gold Glamour (Birthday / Luxury)</option>
              <option value="plum-rose">Royal Plum &amp; Rose (Romantic / Wedding)</option>
              <option value="festive-emerald">Festive Emerald &amp; Gold (Christmas / Seasonal)</option>
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Slide Image (Upload or URL)</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="form-input"
                value={newSlide.imageUrl}
                onChange={(e) => setNewSlide({ ...newSlide, imageUrl: e.target.value })}
              />
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} />
                {uploadingId === 'new-slide' ? '...' : 'Upload'}
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) =>
                    handleUploadImage(
                      e.target.files?.[0],
                      (url) => setNewSlide((prev) => ({ ...prev, imageUrl: url })),
                      'new-slide'
                    )
                  }
                />
              </label>
            </div>
          </div>
          <div className="form-field">
            <label className="form-label">Target Category / Link</label>
            <select
              className="form-select"
              value={newSlide.ctaLink}
              onChange={(e) => setNewSlide({ ...newSlide, ctaLink: e.target.value })}
            >
              <option value="/categories">All 20 Categories (/categories)</option>
              <option value="/checkout">Direct Booking (/checkout)</option>
              {categories.map((c) => (
                <option key={c.slug} value={`/category/${c.slug}`}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field form-field--full">
            <label className="form-label">Supporting Description</label>
            <input
              className="form-input"
              value={newSlide.subtext}
              onChange={(e) => setNewSlide({ ...newSlide, subtext: e.target.value })}
              placeholder="Short description shown under the headline..."
            />
          </div>
        </div>
        <button type="submit" className="btn btn-primary btn-sm" style={{ marginTop: 14 }}>
          <Plus size={15} /> Add Slide to Top Side-Scroller
        </button>
      </form>

      {/* Active Top Slides List */}
      <div className="card-panel">
        <h2 style={{ margin: '0 0 14px', fontSize: '1.25rem' }}>
          Active Top Side-Scrolling Slides ({cms.topHeroSlides.length})
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {cms.topHeroSlides.map((slide, idx) => (
            <div
              key={slide.id}
              style={{
                display: 'grid',
                gridTemplateColumns: '110px minmax(0, 1fr) auto',
                gap: 14,
                alignItems: 'center',
                padding: 14,
                borderRadius: 16,
                background: 'var(--eze-cream)',
                border: '1px solid var(--eze-border)',
              }}
            >
              <img
                src={slide.imageUrl}
                alt={slide.occasion}
                style={{ width: 110, height: 78, objectFit: 'cover', borderRadius: 12 }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <input
                  className="form-input"
                  value={slide.occasion}
                  onChange={(e) => updateSlideField(slide.id, 'occasion', e.target.value)}
                  placeholder="Occasion"
                />
                <input
                  className="form-input"
                  value={slide.headline}
                  onChange={(e) => updateSlideField(slide.id, 'headline', e.target.value)}
                  placeholder="Headline"
                />
                <input
                  className="form-input"
                  value={slide.imageUrl}
                  onChange={(e) => updateSlideField(slide.id, 'imageUrl', e.target.value)}
                  placeholder="Image URL"
                />
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                    <ImageIcon size={13} /> Change Photo
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) =>
                        handleUploadImage(
                          e.target.files?.[0],
                          (url) => updateSlideField(slide.id, 'imageUrl', url),
                          slide.id
                        )
                      }
                    />
                  </label>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'inline-flex', gap: 5 }}>
                    <input
                      type="checkbox"
                      checked={slide.isActive !== false}
                      onChange={(e) => updateSlideField(slide.id, 'isActive', e.target.checked)}
                    />
                    Visible
                  </label>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => moveSlide(idx, -1)}
                  disabled={idx === 0}
                  title="Move up"
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => moveSlide(idx, 1)}
                  disabled={idx === cms.topHeroSlides.length - 1}
                  title="Move down"
                >
                  <ArrowDown size={13} />
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ color: '#dc2626' }}
                  onClick={() => deleteSlide(slide.id)}
                  title="Delete slide"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. SEASONAL / FESTIVAL HORIZONTAL CAROUSEL (Like CherishX "Christmas Office Decorations") */}
      <div className="card-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: '1.28rem' }}>
            2. Seasonal / Current Occasion Horizontal Carousel (e.g., Christmas, Diwali, Holi)
          </h2>
          <label style={{ fontWeight: 700, fontSize: '0.86rem', display: 'inline-flex', gap: 6 }}>
            <input
              type="checkbox"
              checked={cms.seasonalSection?.isActive !== false}
              onChange={(e) =>
                setCms((prev) => ({
                  ...prev,
                  seasonalSection: { ...prev.seasonalSection, isActive: e.target.checked },
                }))
              }
            />
            Show on Homepage
          </label>
        </div>

        <div className="form-grid" style={{ marginBottom: 18 }}>
          <div className="form-field">
            <label className="form-label">Section Heading (e.g., Christmas Office Decorations)</label>
            <input
              className="form-input"
              value={cms.seasonalSection.title}
              onChange={(e) =>
                setCms((prev) => ({
                  ...prev,
                  seasonalSection: { ...prev.seasonalSection, title: e.target.value },
                }))
              }
            />
          </div>
          <div className="form-field">
            <label className="form-label">&ldquo;View All&rdquo; Link Text</label>
            <input
              className="form-input"
              value={cms.seasonalSection.viewAllLabel}
              onChange={(e) =>
                setCms((prev) => ({
                  ...prev,
                  seasonalSection: { ...prev.seasonalSection, viewAllLabel: e.target.value },
                }))
              }
            />
          </div>
        </div>

        {/* Add Card to Seasonal Carousel */}
        <form
          onSubmit={addSeasonalCard}
          style={{
            padding: 16,
            borderRadius: 16,
            background: 'var(--eze-cream)',
            border: '1px solid var(--eze-border)',
            marginBottom: 18,
          }}
        >
          <strong style={{ display: 'block', marginBottom: 10, fontSize: '0.92rem' }}>
            Add Card to &ldquo;{cms.seasonalSection.title}&rdquo; Carousel
          </strong>
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label">Card Title *</label>
              <input
                className="form-input"
                required
                value={newSeasonalCard.title}
                onChange={(e) => setNewSeasonalCard({ ...newSeasonalCard, title: e.target.value })}
                placeholder="e.g., Illuminated Christmas Magical Backdrop"
              />
            </div>
            <div className="form-field">
              <label className="form-label">Price (₹) — 0 shows *Price on enquiry</label>
              <input
                type="number"
                min="0"
                className="form-input"
                value={newSeasonalCard.price}
                onChange={(e) => setNewSeasonalCard({ ...newSeasonalCard, price: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Card Image (Upload or URL)</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="form-input"
                  value={newSeasonalCard.imageUrl}
                  onChange={(e) => setNewSeasonalCard({ ...newSeasonalCard, imageUrl: e.target.value })}
                />
                <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                  <Upload size={14} /> Upload
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) =>
                      handleUploadImage(
                        e.target.files?.[0],
                        (url) => setNewSeasonalCard((prev) => ({ ...prev, imageUrl: url })),
                        'new-seasonal'
                      )
                    }
                  />
                </label>
              </div>
            </div>
            <div className="form-field">
              <label className="form-label">Badge</label>
              <input
                className="form-input"
                value={newSeasonalCard.badge}
                onChange={(e) => setNewSeasonalCard({ ...newSeasonalCard, badge: e.target.value })}
                placeholder="Hot Seller / Popular / New"
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>
            <Plus size={14} /> Add Occasion Card
          </button>
        </form>

        {/* Existing Seasonal Cards with inline Price Set */}
        <div className="grid-3">
          {(cms.seasonalSection.cards || []).map((card) => (
            <div
              key={card.id}
              style={{
                borderRadius: 14,
                overflow: 'hidden',
                border: '1px solid var(--eze-border)',
                background: '#fff',
              }}
            >
              <img src={card.imageUrl} alt={card.title} style={{ width: '100%', height: 130, objectFit: 'cover' }} />
              <div style={{ padding: 12 }}>
                <strong style={{ fontSize: '0.86rem', display: 'block', marginBottom: 8 }}>{card.title}</strong>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--eze-muted)' }}>₹</span>
                    <input
                      type="number"
                      min="0"
                      className="form-input"
                      style={{ width: 96, padding: '5px 8px', fontSize: '0.82rem', fontWeight: 700 }}
                      value={card.price ?? 0}
                      onChange={(e) => {
                        const val = Math.max(0, Math.round(Number(e.target.value) || 0));
                        setCms((prev) => ({
                          ...prev,
                          seasonalSection: {
                            ...prev.seasonalSection,
                            cards: prev.seasonalSection.cards.map((c) =>
                              c.id === card.id ? { ...c, price: val } : c
                            ),
                          },
                        }));
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ color: '#dc2626' }}
                    onClick={() => deleteSeasonalCard(card.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. WIDE GLAMOUR FEATURE BANNERS (Birthday / Romantic / Wedding — Screenshot 3 style) */}
      <div className="card-panel">
        <h2 style={{ margin: '0 0 8px', fontSize: '1.28rem' }}>
          3. Glamour Collection Feature Banners (Above Horizontal Carousels)
        </h2>
        <p style={{ margin: '0 0 18px', fontSize: '0.84rem', color: 'var(--eze-muted)' }}>
          Customise the luxury wide banners displayed above the Birthday, Romantic Surprises, and
          Wedding &amp; Haldi carousels on your homepage.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[
            { key: 'birthday', label: 'Birthday Collection Banner' },
            { key: 'romantic', label: 'Romantic Surprises Banner' },
            { key: 'wedding', label: 'Wedding & Haldi Banner' },
          ].map(({ key, label }) => {
            const b = cms.featureBanners?.[key] || {};
            const updateBanner = (field, val) =>
              setCms((prev) => ({
                ...prev,
                featureBanners: {
                  ...prev.featureBanners,
                  [key]: { ...(prev.featureBanners?.[key] || {}), [field]: val },
                },
              }));

            return (
              <div
                key={key}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '120px minmax(0, 1fr)',
                  gap: 16,
                  padding: 16,
                  borderRadius: 16,
                  background: 'var(--eze-cream)',
                  border: '1px solid var(--eze-border)',
                  alignItems: 'center',
                }}
              >
                <img
                  src={b.imageUrl || '/images/cat-birthday.jpg'}
                  alt={label}
                  style={{ width: 120, height: 96, objectFit: 'cover', borderRadius: 12 }}
                />
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label">{label} — Top Line</label>
                    <input
                      className="form-input"
                      value={b.eyebrow || ''}
                      onChange={(e) => updateBanner('eyebrow', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Big Gold Title</label>
                    <input
                      className="form-input"
                      value={b.title || ''}
                      onChange={(e) => updateBanner('title', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Subtitle</label>
                    <input
                      className="form-input"
                      value={b.subtitle || ''}
                      onChange={(e) => updateBanner('subtitle', e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Banner Image (Upload or URL)</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        className="form-input"
                        value={b.imageUrl || ''}
                        onChange={(e) => updateBanner('imageUrl', e.target.value)}
                      />
                      <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                        <Upload size={13} /> Upload
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) =>
                            handleUploadImage(
                              e.target.files?.[0],
                              (url) => updateBanner('imageUrl', url),
                              `feat-${key}`
                            )
                          }
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. TOP 4 FEATURED PEACH CARDS & 7 MEMORIES COLLAGE PHOTOS */}
      <div className="card-panel">
        <h2 style={{ margin: '0 0 8px', fontSize: '1.28rem' }}>
          4. Top 4 Featured Occasion Cards &amp; &ldquo;Celebrating Moments&rdquo; Collage Photos
        </h2>
        <p style={{ margin: '0 0 18px', fontSize: '0.84rem', color: 'var(--eze-muted)' }}>
          Upload your client&apos;s real photos for the 4 featured peach cards and all 7 collage slots,
          then click <strong>Publish All Changes Live</strong> at the top.
        </p>

        <h3 style={{ margin: '0 0 10px', fontSize: '1rem', color: 'var(--eze-purple)' }}>
          Top 4 Featured Cards
        </h3>
        <div className="grid-2" style={{ marginBottom: 22 }}>
          {(cms.featuredOccasionCards || DEFAULT_HOMEPAGE_CMS.featuredOccasionCards).map((card, idx) => (
            <div
              key={card.id}
              style={{
                display: 'flex',
                gap: 12,
                alignItems: 'center',
                padding: 12,
                borderRadius: 14,
                background: 'var(--eze-cream)',
                border: '1px solid var(--eze-border)',
              }}
            >
              <img
                src={card.image}
                alt={card.title}
                style={{ width: 72, height: 72, borderRadius: 12, objectFit: 'cover' }}
              />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <input
                  className="form-input"
                  style={{ padding: '7px 10px', fontSize: '0.85rem' }}
                  value={card.title}
                  onChange={(e) => {
                    const nextCards = [
                      ...(cms.featuredOccasionCards || DEFAULT_HOMEPAGE_CMS.featuredOccasionCards),
                    ];
                    nextCards[idx] = { ...nextCards[idx], title: e.target.value };
                    setCms((prev) => ({ ...prev, featuredOccasionCards: nextCards }));
                  }}
                />
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="form-input"
                    style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                    value={card.image}
                    onChange={(e) => {
                      const nextCards = [
                        ...(cms.featuredOccasionCards || DEFAULT_HOMEPAGE_CMS.featuredOccasionCards),
                      ];
                      nextCards[idx] = { ...nextCards[idx], image: e.target.value };
                      setCms((prev) => ({ ...prev, featuredOccasionCards: nextCards }));
                    }}
                  />
                  <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={13} />
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) =>
                        handleUploadImage(
                          e.target.files?.[0],
                          (url) => {
                            const nextCards = [
                              ...(cms.featuredOccasionCards || DEFAULT_HOMEPAGE_CMS.featuredOccasionCards),
                            ];
                            nextCards[idx] = { ...nextCards[idx], image: url };
                            setCms((prev) => ({ ...prev, featuredOccasionCards: nextCards }));
                          },
                          `top-feat-${idx}`
                        )
                      }
                    />
                  </label>
                </div>
              </div>
            </div>
          ))}
        </div>

        <h3 style={{ margin: '0 0 10px', fontSize: '1rem', color: 'var(--eze-purple)' }}>
          &ldquo;Turning Moments Into Everlasting Memories&rdquo; Collage (7 Photos)
        </h3>
        <div className="grid-2">
          {(cms.momentsCollageImages || DEFAULT_HOMEPAGE_CMS.momentsCollageImages).map((slot, idx) => (
            <div
              key={slot.id}
              style={{
                display: 'flex',
                gap: 12,
                alignItems: 'center',
                padding: 12,
                borderRadius: 14,
                background: 'var(--eze-cream)',
                border: '1px solid var(--eze-border)',
              }}
            >
              <img
                src={slot.image}
                alt={slot.label}
                style={{ width: 68, height: 68, borderRadius: 12, objectFit: 'cover' }}
              />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <strong style={{ fontSize: '0.84rem' }}>{slot.label}</strong>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="form-input"
                    style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                    value={slot.image}
                    onChange={(e) => {
                      const nextList = [
                        ...(cms.momentsCollageImages || DEFAULT_HOMEPAGE_CMS.momentsCollageImages),
                      ];
                      nextList[idx] = { ...nextList[idx], image: e.target.value };
                      setCms((prev) => ({ ...prev, momentsCollageImages: nextList }));
                    }}
                  />
                  <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={13} />
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) =>
                        handleUploadImage(
                          e.target.files?.[0],
                          (url) => {
                            const nextList = [
                              ...(cms.momentsCollageImages || DEFAULT_HOMEPAGE_CMS.momentsCollageImages),
                            ];
                            nextList[idx] = { ...nextList[idx], image: url };
                            setCms((prev) => ({ ...prev, momentsCollageImages: nextList }));
                          },
                          `mom-${idx}`
                        )
                      }
                    />
                  </label>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
