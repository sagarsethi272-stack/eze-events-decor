import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { uploadDecorImage } from './categoryStore';

const LOCAL_BANNERS_KEY = 'eze_homepage_banners_config_v1';

/**
 * Default Homepage Slides, Seasonal Occasion Showcase & Glamour Feature Banners.
 * Fully editable from Admin Dashboard -> "Banners & Slides" for ANY occasion
 * (Christmas, Diwali, Valentine's, Birthday, Wedding, New Year, Baby Shower, etc.).
 */
export const DEFAULT_HOMEPAGE_CMS = {
  // Top side-scrolling horizontal slides (managed in Admin -> Banners & Slides)
  topHeroSlides: [
    {
      id: 'slide-glamour-birthday',
      occasion: 'Birthday Special',
      eyebrow: 'ADD GLAMOUR TO YOUR CELEBRATION',
      headline: 'STUNNING BIRTHDAY & PARTY DECORATIONS',
      subtext:
        'From intimate home surprises in Berhampur to grand party arches across Odisha & Kolkata.',
      ctaLabel: 'BOOK NOW',
      ctaLink: '/category/birthday-balloon-decoration',
      imageUrl: '/images/hero-royal-celebration.jpg',
      theme: 'dark-gold',
      isActive: true,
      sortOrder: 1,
    },
    {
      id: 'slide-romantic-surprise',
      occasion: 'Romantic & Proposals',
      eyebrow: 'CANDLELIGHT ROOMS & ROOFTOP PROPOSALS',
      headline: 'BEAUTIFUL CELEBRATIONS, BEAUTIFUL MEMORIES',
      subtext:
        'Rose-petal pathways, glowing heart arches, and warm fairy light bedroom surprises.',
      ctaLabel: 'EXPLORE ROMANTIC',
      ctaLink: '/category/romantic-balloon-decoration',
      imageUrl: '/images/cat-proposal.jpg',
      theme: 'plum-rose',
      isActive: true,
      sortOrder: 2,
    },
    {
      id: 'slide-wedding-mandap',
      occasion: 'Wedding & Haldi Season',
      eyebrow: 'ROYAL INDIAN WEDDINGS & ENGAGEMENTS',
      headline: 'FLORAL MANDAPS, HALDI & RING CEREMONY STAGES',
      subtext:
        'Fresh marigolds, pastel floral backdrops, and brushed-gold stages styled for Indian venues.',
      ctaLabel: 'VIEW WEDDING DECOR',
      ctaLink: '/category/wedding-decoration',
      imageUrl: '/images/hero-wedding-mandap.jpg',
      theme: 'dark-gold',
      isActive: true,
      sortOrder: 3,
    },
    {
      id: 'slide-seasonal-festive',
      occasion: 'Seasonal & Festive Decor',
      eyebrow: 'CHRISTMAS • NEW YEAR • DIWALI • FESTIVE SETUPS',
      headline: 'OFFICE, CAFE & HOME FESTIVE DECORATIONS',
      subtext:
        'Add or update seasonal occasion banners & slides anytime from the EZE Admin Panel.',
      ctaLabel: 'EXPLORE FESTIVE',
      ctaLink: '/category/new-year-balloon-decoration',
      imageUrl: '/images/cat-corporate.jpg',
      theme: 'festive-emerald',
      isActive: true,
      sortOrder: 4,
    },
  ],

  // Featured Seasonal / Occasion Horizontal Carousel (like CherishX Christmas Office Decorations)
  // Admin can change the occasion title (e.g. Christmas, Diwali, Holi, Valentine's, New Year) & cards!
  seasonalSection: {
    isActive: true,
    occasionTag: 'Seasonal Spotlight',
    title: 'Festive, Office & Seasonal Decorations',
    viewAllLabel: 'View All Seasonal Decors',
    viewAllLink: '/category/new-year-balloon-decoration',
    cards: [
      {
        id: 'seas-1',
        title: 'Illuminated Festive Grand Backdrop Package',
        locationLabel: 'At your location',
        price: 25999,
        badge: 'Hot Seller',
        imageUrl: '/images/hero-royal-celebration.jpg',
        link: '/product/new-year-2027-golden-arch-party',
      },
      {
        id: 'seas-2',
        title: 'Corporate Office & Cafe Festive Decoration',
        locationLabel: 'At your location',
        price: 30999,
        badge: 'Popular',
        imageUrl: '/images/cat-corporate.jpg',
        link: '/product/corporate-office-opening-grand-entrance',
      },
      {
        id: 'seas-3',
        title: 'Customizable Platinum Celebration Setup',
        locationLabel: 'At your location',
        price: 37500,
        badge: 'Hot Seller',
        imageUrl: '/images/hero-wedding-mandap.jpg',
        link: '/product/special-led-confetti-entry-gate',
      },
      {
        id: 'seas-4',
        title: 'Premium LED & Chrome Photo Booth Wall',
        locationLabel: 'At your location',
        price: 20999,
        badge: '',
        imageUrl: '/images/cat-engagement.jpg',
        link: '/product/pastel-floral-photo-booth-wall',
      },
      {
        id: 'seas-5',
        title: 'Twilight Rooftop Celebration & Marquee Decor',
        locationLabel: 'At your location',
        price: 28499,
        badge: 'Trending',
        imageUrl: '/images/cat-proposal.jpg',
        link: '/product/twilight-rooftop-marry-me-proposal',
      },
    ],
  },

  // Wide Glamour Feature Banners shown directly above matching horizontal carousels (Screenshot 3 look)
  featureBanners: {
    birthday: {
      eyebrow: 'Add Glamour to your',
      title: 'BIRTHDAY',
      subtitle: 'STUNNING PARTY DECORATIONS',
      ctaLabel: 'BOOK NOW',
      ctaLink: '/category/birthday-balloon-decoration',
      imageUrl: '/images/cat-birthday.jpg',
    },
    romantic: {
      eyebrow: 'Create Magic with',
      title: 'ROMANTIC SURPRISES',
      subtitle: 'CANDLELIGHT ROOMS, PROPOSALS & ANNIVERSARIES',
      ctaLabel: 'EXPLORE NOW',
      ctaLink: '/category/romantic-balloon-decoration',
      imageUrl: '/images/cat-romantic.jpg',
    },
    wedding: {
      eyebrow: 'Celebrate Grandly with',
      title: 'WEDDING & HALDI',
      subtitle: 'ROYAL MANDAPS, ENGAGEMENT RINGS & FLORAL STAGES',
      ctaLabel: 'VIEW PACKAGES',
      ctaLink: '/category/wedding-decoration',
      imageUrl: '/images/cat-wedding.jpg',
    },
  },

  // Top 4 Featured Peach Cards (Screenshot 1 Row 1) — editable in Admin -> Banners & Slides
  featuredOccasionCards: [
    { id: 'feat-1', title: 'Birthday', slug: 'birthday-balloon-decoration', image: '/images/cat-birthday.jpg', tint: 'peach' },
    { id: 'feat-2', title: 'Baby Welcome', slug: 'welcome-baby-decoration', image: '/images/cat-baby-shower.jpg', tint: 'sky' },
    { id: 'feat-3', title: 'Baby Shower', slug: 'baby-shower-balloon-decoration', image: '/images/cat-baby-shower.jpg', tint: 'warm' },
    { id: 'feat-4', title: 'Candlelight Dinner', slug: 'romantic-balloon-decoration', image: '/images/cat-romantic.jpg', tint: 'rose' },
  ],

  // "Turning Moments Into Everlasting Memories" 7 Collage Slots — editable in Admin -> Banners & Slides
  momentsCollageImages: [
    { id: 'mom-1', label: 'Birthdays', slug: 'birthday-balloon-decoration', image: '/images/cat-birthday.jpg' },
    { id: 'mom-2', label: 'Kids Themes', slug: 'kids-theme-balloon-decoration', image: '/images/cat-kids-theme.jpg' },
    { id: 'mom-3', label: 'Proposals', slug: 'proposal-balloon-decoration', image: '/images/cat-proposal.jpg' },
    { id: 'mom-4', label: 'Anniversaries (Center Hero)', slug: 'anniversary-balloon-decoration', image: '/images/cat-anniversary.jpg' },
    { id: 'mom-5', label: 'Candlelight', slug: 'romantic-balloon-decoration', image: '/images/cat-romantic.jpg' },
    { id: 'mom-6', label: 'Baby Shower', slug: 'baby-shower-balloon-decoration', image: '/images/cat-baby-shower.jpg' },
    { id: 'mom-7', label: 'Weddings & Haldi', slug: 'wedding-decoration', image: '/images/cat-wedding.jpg' },
  ],
};

function readLocalCms() {
  try {
    const raw = localStorage.getItem(LOCAL_BANNERS_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeLocalCms(config) {
  try {
    localStorage.setItem(LOCAL_BANNERS_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

export async function fetchHomepageCms() {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'homepage_banners_cms')
        .maybeSingle();

      if (!error && data?.value) {
        return {
          ...DEFAULT_HOMEPAGE_CMS,
          ...data.value,
          topHeroSlides:
            Array.isArray(data.value.topHeroSlides) && data.value.topHeroSlides.length > 0
              ? data.value.topHeroSlides
              : DEFAULT_HOMEPAGE_CMS.topHeroSlides,
          seasonalSection: {
            ...DEFAULT_HOMEPAGE_CMS.seasonalSection,
            ...(data.value.seasonalSection || {}),
          },
          featureBanners: {
            ...DEFAULT_HOMEPAGE_CMS.featureBanners,
            ...(data.value.featureBanners || {}),
          },
        };
      }
    } catch (err) {
      console.warn('[bannerStore] Falling back to defaults:', err?.message);
    }
  }

  const local = readLocalCms();
  if (local) {
    return {
      ...DEFAULT_HOMEPAGE_CMS,
      ...local,
      seasonalSection: {
        ...DEFAULT_HOMEPAGE_CMS.seasonalSection,
        ...(local.seasonalSection || {}),
      },
      featureBanners: {
        ...DEFAULT_HOMEPAGE_CMS.featureBanners,
        ...(local.featureBanners || {}),
      },
    };
  }

  return DEFAULT_HOMEPAGE_CMS;
}

export async function saveHomepageCms(nextConfig) {
  writeLocalCms(nextConfig);

  if (!isSupabaseConfigured || !supabase) {
    return { ok: true, mode: 'local' };
  }

  const { error } = await supabase
    .from('site_settings')
    .upsert({ key: 'homepage_banners_cms', value: nextConfig }, { onConflict: 'key' });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, mode: 'supabase' };
}

export async function uploadBannerSlideImage(file) {
  return uploadDecorImage(file, 'banners');
}
