import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  MapPin,
  Phone,
  MessageCircle,
  CheckCircle2,
  Heart,
  Star,
  Calendar,
  ShieldCheck,
  Send,
  Layers,
} from 'lucide-react';
import HeroSlider from '../components/HeroSlider';
import OccasionQuickStrip from '../components/OccasionQuickStrip';
import HorizontalProductCarousel from '../components/HorizontalProductCarousel';
import VerticalGalleryColumns from '../components/VerticalGalleryColumns';
import CelebratingMomentsCollage from '../components/CelebratingMomentsCollage';
import { useProducts } from '../context/ProductContext';
import { useAuth } from '../context/AuthContext';
import {
  BUSINESS_CONFIG,
  buildWhatsAppUrl,
  validateIndianPincode,
} from '../config/businessConfig';
import { submitEnquiry, fetchVerifiedReviews } from '../services/bookingStore';
import { DEFAULT_HOMEPAGE_CMS, fetchHomepageCms } from '../services/bannerStore';

export default function HomePage() {
  const { activeCategories, availableProducts, getProductsByFilter } = useProducts();
  const { user } = useAuth();

  // Admin-managed Top Side-Scrolling Slides, Seasonal Showcase & Feature Banners
  const [cms, setCms] = useState(DEFAULT_HOMEPAGE_CMS);

  // Custom Enquiry Form State
  const [enquiryForm, setEnquiryForm] = useState({
    name: '',
    phone: '',
    email: '',
    occasion: 'Birthday Balloon Decoration',
    event_date: '',
    city: BUSINESS_CONFIG.defaultCity,
    pincode: '',
    message: '',
  });
  const [enquiryStatus, setEnquiryStatus] = useState({ loading: false, ok: false, error: '' });

  // Service Location Availability Checker
  const [availCity, setAvailCity] = useState(BUSINESS_CONFIG.defaultCity);
  const [availPin, setAvailPin] = useState('');
  const [availDate, setAvailDate] = useState('');
  const [availPhone, setAvailPhone] = useState('');
  const [availResult, setAvailResult] = useState(null);

  // Verified Reviews from Supabase (zero fake reviews!)
  const [verifiedReviews, setVerifiedReviews] = useState([]);

  useEffect(() => {
    fetchHomepageCms().then(setCms);
    fetchVerifiedReviews().then(setVerifiedReviews);
  }, []);

  const popularCategories = activeCategories.filter((c) => c.isPopular).slice(0, 8);
  const bestsellers = availableProducts.filter((p) => p.is_bestseller);
  const newArrivals = availableProducts.filter((p) => p.is_new_arrival);

  const catBySlug = (slug) => activeCategories.find((c) => c.slug === slug);

  const birthdayProducts = [
    ...getProductsByFilter('birthday-balloon-decoration'),
    ...getProductsByFilter('kids-theme-balloon-decoration'),
  ];
  const anniversaryProducts = [
    ...getProductsByFilter('anniversary-balloon-decoration'),
    ...getProductsByFilter('romantic-balloon-decoration'),
  ];
  const romanticProducts = [
    ...getProductsByFilter('romantic-balloon-decoration'),
    ...getProductsByFilter('proposal-balloon-decoration'),
    ...getProductsByFilter('anniversary-balloon-decoration'),
  ];
  const proposalProducts = [
    ...getProductsByFilter('proposal-balloon-decoration'),
    ...getProductsByFilter('romantic-balloon-decoration'),
  ];
  const weddingEngagementProducts = [
    ...getProductsByFilter('wedding-decoration'),
    ...getProductsByFilter('engagement-balloon-decoration'),
  ];
  const babyProducts = [
    ...getProductsByFilter('baby-shower-balloon-decoration'),
    ...getProductsByFilter('welcome-baby-decoration'),
    ...getProductsByFilter('gender-reveal-decoration'),
  ];
  const kidsThemeProducts = [
    ...getProductsByFilter('kids-theme-balloon-decoration'),
    ...getProductsByFilter('birthday-balloon-decoration'),
  ];
  const balloonCollectionProducts = [
    ...getProductsByFilter('balloon-arch-decoration'),
    ...getProductsByFilter('balloon-garland-decoration'),
    ...getProductsByFilter('balloon-ceiling-decoration'),
    ...getProductsByFilter('balloon-wall-decoration'),
    ...getProductsByFilter('helium-balloon-decoration'),
  ];
  const corporateSpecialProducts = [
    ...getProductsByFilter('corporate-balloon-decoration'),
    ...getProductsByFilter('graduation-balloon-decoration'),
    ...getProductsByFilter('new-year-balloon-decoration'),
    ...getProductsByFilter('welcome-home-balloon-decoration'),
    ...getProductsByFilter('special-balloon-decoration'),
  ];

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    setEnquiryStatus({ loading: true, ok: false, error: '' });
    const res = await submitEnquiry({ ...enquiryForm, enquiry_type: 'custom_decor' }, user);
    if (!res.ok) {
      setEnquiryStatus({ loading: false, ok: false, error: res.error });
    } else {
      setEnquiryStatus({ loading: false, ok: true, error: '' });
      setEnquiryForm((prev) => ({ ...prev, message: '', event_date: '' }));
    }
  };

  const handleAvailabilityRequest = async (e) => {
    e.preventDefault();
    if (!validateIndianPincode(availPin)) {
      setAvailResult({
        type: 'error',
        text: 'Please enter a valid 6-digit Indian PIN code (e.g., 760001 for Berhampur, 751001 for Bhubaneswar, 700001 for Kolkata).',
      });
      return;
    }

    if (availPhone.trim()) {
      await submitEnquiry(
        {
          enquiry_type: 'availability',
          name: 'Availability Request',
          phone: availPhone,
          city: availCity,
          pincode: availPin,
          event_date: availDate || null,
          message: `Requested service availability for ${availCity} (${availPin})`,
        },
        user
      );
    }

    setAvailResult({
      type: 'pending',
      text: `Availability enquiry noted for ${availCity} — PIN ${availPin}. Service across Odisha and Kolkata is subject to date & decorator team confirmation. Confirm instantly with our Berhampur desk on WhatsApp.`,
    });
  };

  return (
    <div>
      {/* 3. Admin-Controlled Top Side-Scrolling Occasion Hero Banner */}
      <HeroSlider slides={cms.topHeroSlides} />

      {/* 4A. Screenshot 1 Look: Peach Featured Cards + Side-Scrolling Pastel Blob Occasion Strip */}
      <OccasionQuickStrip
        seasonalTitle={cms.seasonalSection?.title}
        featuredCards={cms.featuredOccasionCards}
      />

      {/* 4B. Screenshot 2 Look: Admin-Controlled Seasonal / Occasion Carousel (Christmas, Diwali, New Year, etc.) */}
      {cms.seasonalSection?.isActive && cms.seasonalSection.cards?.length > 0 && (
        <HorizontalProductCarousel
          id="seasonal-occasion-spotlight"
          title={cms.seasonalSection.title}
          products={cms.seasonalSection.cards}
          viewAllLabel={cms.seasonalSection.viewAllLabel || 'View All Seasonal Decors'}
          viewAllTo={cms.seasonalSection.viewAllLink || '/categories'}
          tinted
        />
      )}

      {/* 4C. Dedicated Automatic Vertical Scrolling Image Columns (Editorial Lookbook) */}
      <VerticalGalleryColumns />

      {/* 5 & 6. Popular Categories (from all 20 categories) */}
      <section className="section-block section-block--tinted" id="popular-categories">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="section-eyebrow">Popular Categories</span>
              <h2 className="section-title">Most-Requested Decoration Categories</h2>
              <p className="section-subtitle">
                Complete 20-category Indian celebration catalogue — reconcile &amp; manage live from the EZE Admin Dashboard.
              </p>
            </div>
            <Link to="/categories" className="btn btn-primary btn-sm">
              Explore All 20 Categories
              <ArrowRight size={15} />
            </Link>
          </div>
          <div className="grid-4">
            {popularCategories.map((cat) => (
              <Link key={cat.slug} to={`/category/${cat.slug}`} className="category-card">
                <div className="category-card__media">
                  <img src={cat.image_url} alt={cat.name} loading="lazy" decoding="async" />
                </div>
                <div className="category-card__body">
                  <h3 className="category-card__name">{cat.name}</h3>
                  <span className="category-card__meta">
                    {cat.subcategories.length} Subcategories • {cat.occasionGroup}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Bestselling Decorations Horizontal Carousel */}
      <HorizontalProductCarousel
        id="bestsellers"
        title="Bestselling Decorations"
        subtitle="Customer-favourite home, bedroom, terrace, and stage decorations crafted by our Berhampur & regional teams."
        products={bestsellers}
        viewAllLabel="View All Bestselling Decors"
        viewAllTo="/collections/bestsellers"
      />

      {/* 8. New Arrivals Horizontal Carousel */}
      <HorizontalProductCarousel
        id="new-arrivals"
        title="New Arrivals"
        subtitle="Freshly styled pastel organic arches, candlelight bedrooms, LED balloon gates, and 2027 themes."
        products={newArrivals}
        viewAllLabel="View All New Arrivals"
        viewAllTo="/collections/new-arrivals"
        tinted
      />

      {/* 9. Screenshot 3 Look: Glamour Birthday Feature Banner + Birthday Horizontal Carousel */}
      <HorizontalProductCarousel
        id="birthday-collection"
        title="Birthday Balloon Decoration"
        featureBanner={cms.featureBanners?.birthday}
        products={birthdayProducts}
        subcategories={catBySlug('birthday-balloon-decoration')?.subcategories || []}
        parentCategorySlug="birthday-balloon-decoration"
        viewAllLabel="View All 20 Birthday Themes"
        viewAllTo="/category/birthday-balloon-decoration"
      />

      {/* 10. Anniversary Collection Carousel */}
      <HorizontalProductCarousel
        id="anniversary-collection"
        title="Anniversary Decorations"
        subtitle="1st, 5th, 10th, 25th Silver & 50th Golden anniversary arches and intimate candlelit setups."
        products={anniversaryProducts}
        subcategories={catBySlug('anniversary-balloon-decoration')?.subcategories || []}
        parentCategorySlug="anniversary-balloon-decoration"
        viewAllLabel="View All Anniversary Decors"
        viewAllTo="/category/anniversary-balloon-decoration"
        tinted
      />

      {/* 11. Romantic Surprises Glamour Banner + Carousel */}
      <HorizontalProductCarousel
        id="romantic-surprises"
        title="Romantic Room & Candlelight Surprises"
        featureBanner={cms.featureBanners?.romantic}
        products={romanticProducts}
        subcategories={catBySlug('romantic-balloon-decoration')?.subcategories || []}
        parentCategorySlug="romantic-balloon-decoration"
        viewAllLabel="View All Romantic Surprises"
        viewAllTo="/category/romantic-balloon-decoration"
      />

      {/* 12. Proposal Decorations Carousel */}
      <HorizontalProductCarousel
        id="proposal-decorations"
        title="Will You Marry Me & Rooftop Proposals"
        subtitle="Dreamy terrace, garden, beach, and candlelight heart-arch setups for the big yes."
        products={proposalProducts}
        subcategories={catBySlug('proposal-balloon-decoration')?.subcategories || []}
        parentCategorySlug="proposal-balloon-decoration"
        viewAllLabel="View All Proposal Decors"
        viewAllTo="/category/proposal-balloon-decoration"
        tinted
      />

      {/* 13. Wedding & Engagement Glamour Banner + Carousel */}
      <HorizontalProductCarousel
        id="wedding-engagement"
        title="Indian Wedding Stages, Mandaps & Ring Ceremonies"
        featureBanner={cms.featureBanners?.wedding}
        products={weddingEngagementProducts}
        subcategories={catBySlug('wedding-decoration')?.subcategories || []}
        parentCategorySlug="wedding-decoration"
        viewAllLabel="View All Wedding & Engagement Decors"
        viewAllTo="/category/wedding-decoration"
      />

      {/* 14. Baby Shower & Welcome Baby Carousel */}
      <HorizontalProductCarousel
        id="baby-shower-welcome"
        title="Baby Shower, Godh Bharai & Welcome Baby"
        subtitle="Soft pastel arches, teddy bear themes, cradle decorations, hospital welcomes, and gender reveal stages."
        products={babyProducts}
        subcategories={catBySlug('baby-shower-balloon-decoration')?.subcategories || []}
        parentCategorySlug="baby-shower-balloon-decoration"
        viewAllLabel="View All Baby Shower & Welcome Decors"
        viewAllTo="/category/baby-shower-balloon-decoration"
        tinted
      />

      {/* 15. Kids Theme Decorations Carousel */}
      <HorizontalProductCarousel
        id="kids-themes"
        title="Kids Theme Balloon Decorations"
        subtitle="Jungle Safari, Unicorn, Frozen, Spider-Man, Mermaid, Disney Princess, Boss Baby, Cocomelon & more."
        products={kidsThemeProducts}
        subcategories={catBySlug('kids-theme-balloon-decoration')?.subcategories || []}
        parentCategorySlug="kids-theme-balloon-decoration"
        viewAllLabel="View All 17 Kids Theme Decors"
        viewAllTo="/category/kids-theme-balloon-decoration"
      />

      {/* 16. Balloon Artistry Collection Carousel */}
      <HorizontalProductCarousel
        id="balloon-collection"
        title="Balloon Arches, Garlands, Ceilings & Walls"
        subtitle="Architectural organic balloon arches, photo booth walls, ceiling canopies, and floating helium bouquets."
        products={balloonCollectionProducts}
        viewAllLabel="View All Balloon Installations"
        viewAllTo="/category/balloon-arch-decoration"
        tinted
      />

      {/* 17. Corporate & Special Events Carousel */}
      <HorizontalProductCarousel
        id="corporate-special"
        title="Corporate Launches, New Year & Special Events"
        subtitle="Office & shop openings, graduations, NRI homecomings, and illuminated LED entry gates."
        products={corporateSpecialProducts}
        viewAllLabel="View All Corporate & Special Decors"
        viewAllTo="/category/corporate-balloon-decoration"
      />

      {/* 18. Promotional Banners */}
      <section className="section-block section-block--ivory" id="promotional-banners">
        <div className="container">
          <div className="grid-2">
            <div className="promo-banner">
              <span
                style={{
                  display: 'inline-block',
                  padding: '4px 12px',
                  borderRadius: 999,
                  background: 'rgba(255,255,255,0.18)',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  marginBottom: 12,
                }}
              >
                FLEXIBLE INDIAN BOOKING
              </span>
              <h3 style={{ margin: '0 0 10px', fontSize: '1.75rem', color: '#fff' }}>
                No Compulsory 30% Advance — Book Your Way
              </h3>
              <p style={{ margin: '0 0 20px', color: 'rgba(255,248,240,0.9)' }}>
                Choose full Razorpay online payment / UPI (verified securely) or Cash on Delivery /
                Pay at Event with transparent Indian Rupee pricing.
              </p>
              <Link to="/checkout" className="btn btn-secondary btn-sm">
                Start Your Booking
                <ArrowRight size={15} />
              </Link>
            </div>

            <div className="promo-banner promo-banner--lavender">
              <span
                style={{
                  display: 'inline-block',
                  padding: '4px 12px',
                  borderRadius: 999,
                  background: 'rgba(255,255,255,0.18)',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  marginBottom: 12,
                }}
              >
                SPECIAL DATE REMINDERS
              </span>
              <h3 style={{ margin: '0 0 10px', fontSize: '1.75rem', color: '#fff' }}>
                Never Forget a Birthday or Anniversary Again
              </h3>
              <p style={{ margin: '0 0 20px', color: 'rgba(255,248,240,0.9)' }}>
                Save your loved ones&apos; important celebration dates inside your EZE Events
                account so you can plan surprises early.
              </p>
              <Link to="/account?tab=reminders" className="btn btn-secondary btn-sm">
                Manage Date Reminders
                <Calendar size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 19. Custom Decoration Enquiry */}
      <section className="section-block" id="custom-enquiry">
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'center' }}>
            <div>
              <span className="section-eyebrow">
                <Sparkles size={13} />
                Custom Decoration Enquiry
              </span>
              <h2 className="section-title">Have a Custom Theme or Venue Vision in Mind?</h2>
              <p className="section-subtitle" style={{ marginTop: 12 }}>
                Share your occasion, date, city, PIN code, and colour palette. Our Berhampur
                celebration planners will craft a bespoke decoration proposal tailored to your home,
                terrace, hotel, or banquet hall.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 22 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <CheckCircle2 size={18} color="#E11D74" />
                  <span>Custom colour matching, name signage &amp; fresh flower combinations</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <CheckCircle2 size={18} color="#7C3AED" />
                  <span>Transparent quote before confirmation — zero hidden charges</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <CheckCircle2 size={18} color="#F97316" />
                  <span>Direct WhatsApp consultation with our styling coordinator</span>
                </div>
              </div>
              <div style={{ marginTop: 22 }}>
                <a
                  href={buildWhatsAppUrl('custom', {
                    occasion: enquiryForm.occasion,
                    city: enquiryForm.city,
                    pincode: enquiryForm.pincode,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp"
                >
                  <MessageCircle size={18} />
                  Discuss Custom Decor on WhatsApp
                </a>
              </div>
            </div>

            <form className="card-panel" onSubmit={handleEnquirySubmit}>
              <h3 style={{ margin: '0 0 16px', fontSize: '1.3rem' }}>Request a Custom Quote</h3>
              <div className="form-grid">
                <div className="form-field">
                  <label className="form-label">Your Name *</label>
                  <input
                    className="form-input"
                    required
                    value={enquiryForm.name}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, name: e.target.value })}
                    placeholder="e.g., Ananya Mohanty"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Mobile Number (+91) *</label>
                  <input
                    className="form-input"
                    required
                    value={enquiryForm.phone}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, phone: e.target.value })}
                    placeholder="10-digit Indian mobile"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Occasion</label>
                  <select
                    className="form-select"
                    value={enquiryForm.occasion}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, occasion: e.target.value })}
                  >
                    {activeCategories.map((cat) => (
                      <option key={cat.slug} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label">Preferred Date</label>
                  <input
                    type="date"
                    className="form-input"
                    min={new Date().toISOString().split('T')[0]}
                    value={enquiryForm.event_date}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, event_date: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">City</label>
                  <input
                    className="form-input"
                    value={enquiryForm.city}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, city: e.target.value })}
                    placeholder="Berhampur / Bhubaneswar / Kolkata"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">PIN Code</label>
                  <input
                    className="form-input"
                    maxLength={6}
                    value={enquiryForm.pincode}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, pincode: e.target.value.replace(/\D/g, '') })}
                    placeholder="6-digit PIN"
                  />
                </div>
                <div className="form-field form-field--full">
                  <label className="form-label">Customisation Details</label>
                  <textarea
                    rows={3}
                    className="form-textarea"
                    value={enquiryForm.message}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, message: e.target.value })}
                    placeholder="Tell us your colours, room/venue type, theme idea, or special message..."
                  />
                </div>
              </div>

              {enquiryStatus.error && (
                <p className="form-error" style={{ marginTop: 10 }}>{enquiryStatus.error}</p>
              )}
              {enquiryStatus.ok && (
                <p style={{ color: '#15803d', fontWeight: 700, fontSize: '0.88rem', marginTop: 10 }}>
                  Thank you! Your custom decoration enquiry has been received. Our team will reach out shortly.
                </p>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', marginTop: 16 }}
                disabled={enquiryStatus.loading}
              >
                <Send size={16} />
                {enquiryStatus.loading ? 'Submitting Enquiry...' : 'Submit Custom Enquiry'}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 20. Verified Customer Testimonials (Zero Fake Reviews) */}
      <section className="section-block section-block--tinted" id="testimonials">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="section-eyebrow">Verified Customer Stories</span>
              <h2 className="section-title">Real Celebrations, Honest Feedback</h2>
              <p className="section-subtitle">
                We only publish authentic, admin-verified feedback from genuine EZE EVENTS &amp; DECOR
                customers — never fabricated reviews or artificial star counts.
              </p>
            </div>
            <Link to="/account" className="btn btn-secondary btn-sm">
              <Heart size={15} />
              Share Your Experience
            </Link>
          </div>

          {verifiedReviews.length > 0 ? (
            <div className="grid-3">
              {verifiedReviews.map((rev) => (
                <article key={rev.id} className="card-panel">
                  <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} size={16} fill="#F97316" color="#F97316" />
                    ))}
                  </div>
                  <p style={{ margin: '0 0 14px', color: 'var(--eze-charcoal)' }}>&ldquo;{rev.comment}&rdquo;</p>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{rev.customer_name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--eze-muted)' }}>
                    {rev.occasion} • {rev.city}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="grid-3">
              <div className="card-panel">
                <ShieldCheck size={28} color="#E11D74" style={{ marginBottom: 10 }} />
                <h3 style={{ margin: '0 0 8px', fontSize: '1.15rem' }}>100% Authentic Reviews Only</h3>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--eze-muted)' }}>
                  Verified customer testimonials appear here automatically once real customers submit
                  reviews from their EZE account after an event and our team verifies them.
                </p>
              </div>
              <div className="card-panel">
                <Sparkles size={28} color="#7C3AED" style={{ marginBottom: 10 }} />
                <h3 style={{ margin: '0 0 8px', fontSize: '1.15rem' }}>Berhampur-Based Styling Team</h3>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--eze-muted)' }}>
                  Punctual on-site installation, colour-coordinated Indian decor materials, and clean
                  handover before your guests arrive.
                </p>
              </div>
              <div className="card-panel">
                <MessageCircle size={28} color="#16A34A" style={{ marginBottom: 10 }} />
                <h3 style={{ margin: '0 0 8px', fontSize: '1.15rem' }}>Celebrated With Us?</h3>
                <p style={{ margin: '0 0 14px', fontSize: '0.9rem', color: 'var(--eze-muted)' }}>
                  Sign in to your customer dashboard to rate your EZE Events setup and help other
                  families in Odisha &amp; Kolkata plan with confidence.
                </p>
                <Link to="/account" className="btn btn-primary btn-sm">
                  Write a Verified Review
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 21. Screenshot 4 Look: "Turning Moments Into Everlasting Memories" Staggered Collage */}
      <CelebratingMomentsCollage items={cms.momentsCollageImages} />

      {/* 22. Service Locations & PIN Code Availability Request */}
      <section className="section-block section-block--ivory" id="service-locations">
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'center' }}>
            <div>
              <span className="section-eyebrow">
                <MapPin size={13} />
                Service Locations
              </span>
              <h2 className="section-title">Based in Berhampur, Serving Odisha &amp; Kolkata</h2>
              <p className="section-subtitle" style={{ marginTop: 10 }}>
                {BUSINESS_CONFIG.serviceAreaDisclaimer}
              </p>

              <div className="chip-row" style={{ marginTop: 20 }}>
                {BUSINESS_CONFIG.serviceCities.map((city) => (
                  <button
                    key={city}
                    type="button"
                    className={`chip ${availCity === city ? 'active' : ''}`}
                    onClick={() => setAvailCity(city)}
                  >
                    <MapPin size={13} />
                    {city}
                  </button>
                ))}
              </div>
            </div>

            <form className="card-panel" onSubmit={handleAvailabilityRequest}>
              <h3 style={{ margin: '0 0 8px', fontSize: '1.28rem' }}>
                Request City &amp; PIN Availability
              </h3>
              <p style={{ margin: '0 0 16px', fontSize: '0.86rem', color: 'var(--eze-muted)' }}>
                Enter your city and 6-digit Indian PIN code. Our desk confirms decorator team
                availability before you lock your booking.
              </p>
              <div className="form-grid">
                <div className="form-field">
                  <label className="form-label">City *</label>
                  <input
                    className="form-input"
                    required
                    value={availCity}
                    onChange={(e) => setAvailCity(e.target.value)}
                    placeholder="Berhampur"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">PIN Code *</label>
                  <input
                    className="form-input"
                    required
                    maxLength={6}
                    value={availPin}
                    onChange={(e) => setAvailPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="e.g., 760001"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Event Date</label>
                  <input
                    type="date"
                    className="form-input"
                    min={new Date().toISOString().split('T')[0]}
                    value={availDate}
                    onChange={(e) => setAvailDate(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Mobile (Optional)</label>
                  <input
                    className="form-input"
                    value={availPhone}
                    onChange={(e) => setAvailPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                  />
                </div>
              </div>

              {availResult && (
                <div
                  style={{
                    marginTop: 14,
                    padding: 12,
                    borderRadius: 12,
                    background: availResult.type === 'error' ? '#fef2f2' : '#fff7ed',
                    color: availResult.type === 'error' ? '#b91c1c' : '#9a3412',
                    fontSize: '0.86rem',
                    fontWeight: 600,
                  }}
                >
                  {availResult.text}
                  {availResult.type === 'pending' && (
                    <div style={{ marginTop: 8 }}>
                      <a
                        href={buildWhatsAppUrl('availability', {
                          city: availCity,
                          pincode: availPin,
                          eventDate: availDate,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-whatsapp btn-sm"
                      >
                        <MessageCircle size={14} />
                        Confirm Now on WhatsApp
                      </a>
                    </div>
                  )}
                </div>
              )}

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 16 }}>
                Check Availability Request
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 23. About EZE Events */}
      <section className="section-block" id="about-eze">
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'center' }}>
            <div style={{ borderRadius: 26, overflow: 'hidden', boxShadow: 'var(--shadow-hover)' }}>
              <img
                src="/images/hero-wedding-mandap.jpg"
                alt="EZE EVENTS & DECOR Indian wedding and celebration styling"
                loading="lazy"
                style={{ width: '100%', height: 380, objectFit: 'cover' }}
              />
            </div>
            <div>
              <span className="section-eyebrow">
                <Layers size={13} />
                About EZE EVENTS &amp; DECOR
              </span>
              <h2 className="section-title">Crafted with Indian Joy, Delivered with Precision</h2>
              <p style={{ color: 'var(--eze-muted)', marginTop: 12 }}>
                Headquartered in <strong>Berhampur, Odisha</strong>, EZE EVENTS &amp; DECOR blends
                colourful Indian celebration traditions with contemporary luxury balloon artistry,
                floral stages, and romantic room styling.
              </p>
              <p style={{ color: 'var(--eze-muted)' }}>
                Whether you are planning an intimate midnight birthday surprise at home, a
                candlelight rooftop proposal, a baby&apos;s homecoming cradle, or a grand Haldi &amp;
                wedding mandap, our platform makes browsing, customising, and booking effortless.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 20 }}>
                <Link to="/about" className="btn btn-primary btn-sm">
                  Our Full Story
                </Link>
                <Link to="/categories" className="btn btn-secondary btn-sm">
                  Explore 20 Categories
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 24. Contact Section */}
      <section className="section-block section-block--tinted" id="contact-section">
        <div className="container">
          <div className="card-panel" style={{ padding: 34 }}>
            <div className="grid-3" style={{ alignItems: 'center' }}>
              <div>
                <span className="section-eyebrow">Contact EZE Events</span>
                <h2 style={{ margin: '6px 0 8px', fontSize: '1.8rem' }}>
                  Let&apos;s Plan Your Celebration
                </h2>
                <p style={{ margin: 0, color: 'var(--eze-muted)', fontSize: '0.92rem' }}>
                  Reach our Berhampur booking desk directly by call, WhatsApp, or online enquiry.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700 }}>
                  <MapPin size={18} color="#E11D74" />
                  <span>{BUSINESS_CONFIG.location}</span>
                </div>
                <a href={BUSINESS_CONFIG.phoneHref} style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700 }}>
                  <Phone size={18} color="#7C3AED" />
                  <span>{BUSINESS_CONFIG.phoneDisplay}</span>
                </a>
                <a
                  href={buildWhatsAppUrl('general')}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, color: '#15803d' }}
                >
                  <MessageCircle size={18} color="#16A34A" />
                  <span>WhatsApp: {BUSINESS_CONFIG.whatsappDisplay}</span>
                </a>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <Link to="/checkout" className="btn btn-primary">
                  Book Your Decoration Online
                </Link>
                <Link to="/contact" className="btn btn-secondary">
                  Open Contact &amp; Enquiry Page
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
