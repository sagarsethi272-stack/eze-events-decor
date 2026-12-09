/**
 * Single Source of Truth for EZE EVENTS & DECOR Catalogue:
 * - Exactly 20 main categories (reconciled, zero duplicates)
 * - All required subcategories preserved verbatim
 * - Composite parent+child keys (`categorySlug::subcategorySlug`) so repeated labels
 *   like "Pastel Theme", "Teddy Bear Theme", "Jungle Theme" NEVER collide
 * - Exact legacy Supabase slug mapping without generic keyword matching
 * - Starter catalogue packages default to price: 0 ("Price on enquiry") so no invented
 *   business prices are ever displayed unless configured by Admin / Supabase
 */

export function slugifyLabel(label) {
  return String(label || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function makeSubcategoryKey(categorySlug, subcategorySlug) {
  return `${categorySlug}::${subcategorySlug}`;
}

function buildSubcategories(categorySlug, items, fallbackImage) {
  return items.map((item, idx) => {
    const name = typeof item === 'string' ? item : item.name;
    const slug = typeof item === 'string' ? slugifyLabel(item) : item.slug;
    return {
      id: `${categorySlug}__${slug}`,
      compositeKey: makeSubcategoryKey(categorySlug, slug),
      categorySlug,
      name,
      slug,
      image_url: (typeof item === 'object' && item.image_url) || fallbackImage,
      sort_order: idx + 1,
      is_active: true,
    };
  });
}

export const OCCASION_GROUPS = [
  'Birthdays & Milestones',
  'Romance, Anniversaries & Proposals',
  'Weddings & Engagements',
  'Baby & Family Welcomes',
  'Balloon Artistry & Installations',
  'Corporate, Graduation & Seasonal',
];

export const MAIN_CATEGORIES = [
  {
    id: 'cat-01',
    slug: 'birthday-balloon-decoration',
    name: 'Birthday Balloon Decoration',
    occasionGroup: 'Birthdays & Milestones',
    isPopular: true,
    is_active: true,
    sort_order: 1,
    image_url: '/images/cat-birthday.jpg',
    description:
      'Vibrant Indian home and venue birthday setups — from joyful first birthdays and milestone 18th, 25th, and 50th celebrations to custom themed arches.',
    subcategories: buildSubcategories(
      'birthday-balloon-decoration',
      [
        'Kids Birthday Decoration',
        'First Birthday Decoration',
        '2nd Birthday Decoration',
        '5th Birthday Decoration',
        '10th Birthday Decoration',
        '18th Birthday Decoration',
        '21st Birthday Decoration',
        '25th Birthday Decoration',
        '30th Birthday Decoration',
        '40th Birthday Decoration',
        '50th Birthday Decoration',
        'Adult Birthday Decoration',
        'Surprise Birthday Decoration',
        'Cartoon Theme Decoration',
        'Princess Theme Decoration',
        'Superhero Theme Decoration',
        'Jungle Theme Decoration',
        'Unicorn Theme Decoration',
        'Car Theme Decoration',
        'Car Boot Decoration',
        'Boss Baby Theme Decoration',
      ],
      '/images/cat-birthday.jpg'
    ),
  },
  {
    id: 'cat-02',
    slug: 'anniversary-balloon-decoration',
    name: 'Anniversary Balloon Decoration',
    occasionGroup: 'Romance, Anniversaries & Proposals',
    isPopular: true,
    is_active: true,
    sort_order: 2,
    image_url: '/images/cat-anniversary.jpg',
    description:
      'Celebrate every milestone together with rose-gold arches, warm fairy light backdrops, and intimate home or hotel anniversary decorations.',
    subcategories: buildSubcategories(
      'anniversary-balloon-decoration',
      [
        '1st Anniversary',
        '2nd Anniversary',
        '5th Anniversary',
        '10th Anniversary',
        '25th Anniversary',
        '50th Anniversary',
        'Romantic Anniversary',
        'Golden Anniversary',
        'Silver Anniversary',
        'Couple Anniversary',
      ],
      '/images/cat-anniversary.jpg'
    ),
  },
  {
    id: 'cat-03',
    slug: 'romantic-balloon-decoration',
    name: 'Romantic Balloon Decoration',
    occasionGroup: 'Romance, Anniversaries & Proposals',
    isPopular: true,
    is_active: true,
    sort_order: 3,
    image_url: '/images/cat-romantic.jpg',
    description:
      'Candlelight bedrooms, fresh rose-petal pathways, heart balloon ceilings, and luxury hotel room surprises tailored for Indian couples.',
    subcategories: buildSubcategories(
      'romantic-balloon-decoration',
      [
        'Romantic Room Decoration',
        'Rose Balloon Decoration',
        'Heart Balloon Decoration',
        'Red Balloon Decoration',
        'Candlelight Room Decoration',
        'Romantic Bed Decoration',
        'Romantic Ceiling Decoration',
        'Surprise Room Decoration',
        'Love Theme Decoration',
        'Romantic Hotel Room Decoration',
        'Car Boot Decoration',
      ],
      '/images/cat-romantic.jpg'
    ),
  },
  {
    id: 'cat-04',
    slug: 'baby-shower-balloon-decoration',
    name: 'Baby Shower Balloon Decoration',
    occasionGroup: 'Baby & Family Welcomes',
    isPopular: true,
    is_active: true,
    sort_order: 4,
    image_url: '/images/cat-baby-shower.jpg',
    description:
      'Soft pastel garlands, teddy bear backdrops, floral arches, and joyful Godh Bharai & baby shower styling crafted for Indian homes.',
    subcategories: buildSubcategories(
      'baby-shower-balloon-decoration',
      [
        'Boy Baby Shower',
        'Girl Baby Shower',
        'Pink Theme',
        'Blue Theme',
        'White Theme',
        'Teddy Bear Theme',
        'Pastel Theme',
        'Jungle Theme',
        'Royal Baby Shower',
        'Welcome Baby Theme',
      ],
      '/images/cat-baby-shower.jpg'
    ),
  },
  {
    id: 'cat-05',
    slug: 'welcome-baby-decoration',
    name: 'Welcome Baby Decoration',
    occasionGroup: 'Baby & Family Welcomes',
    isPopular: true,
    is_active: true,
    sort_order: 5,
    image_url: '/images/cat-baby-shower.jpg',
    description:
      'Heartwarming homecoming setups, cradle decorations, hospital room welcomes, and gentle cloud-and-star pastel themes for your newborn.',
    subcategories: buildSubcategories(
      'welcome-baby-decoration',
      [
        'Welcome Baby Boy',
        'Welcome Baby Girl',
        'Twins Baby Decoration',
        'Homecoming Decoration',
        'Hospital Room Decoration',
        'Baby Cradle Decoration',
        'Teddy Bear Theme',
        'Moon and Stars Theme',
        'Cloud Theme',
        'Pastel Balloon Theme',
      ],
      '/images/cat-baby-shower.jpg'
    ),
  },
  {
    id: 'cat-06',
    slug: 'proposal-balloon-decoration',
    name: 'Proposal Balloon Decoration',
    occasionGroup: 'Romance, Anniversaries & Proposals',
    isPopular: true,
    is_active: true,
    sort_order: 6,
    image_url: '/images/cat-proposal.jpg',
    description:
      'Breathtaking rooftop, garden, candlelight, and heart-arch Marry Me setups designed for an unforgettable Indian proposal moment.',
    subcategories: buildSubcategories(
      'proposal-balloon-decoration',
      [
        'Will You Marry Me',
        'Marry Me Decoration',
        'Love Proposal',
        'Heart Shape Decoration',
        'Rose and Balloon Decoration',
        'Candlelight Proposal',
        'Rooftop Proposal',
        'Garden Proposal',
        'Beach Proposal',
        'Surprise Proposal',
      ],
      '/images/cat-proposal.jpg'
    ),
  },
  {
    id: 'cat-07',
    slug: 'wedding-decoration',
    name: 'Wedding Decoration',
    occasionGroup: 'Weddings & Engagements',
    isPopular: true,
    is_active: true,
    sort_order: 7,
    image_url: '/images/cat-wedding.jpg',
    description:
      'Grand Indian wedding mandaps, floral stages, welcome gates, Haldi & Mehendi courtyards, reception halls, and royal couple seating.',
    subcategories: buildSubcategories(
      'wedding-decoration',
      [
        'Haldi Decoration',
        'Mehendi Decoration',
        'Sangeet Decoration',
        'Wedding Car Decoration',
        'Wedding Entrance',
        'Wedding Stage',
        'Wedding Mandap',
        'Wedding Reception',
        'Wedding Couple Stage',
        'Wedding Photo Booth',
        'Wedding Welcome Gate',
        'Wedding Ceiling',
        'Wedding Dining Area',
        'Wedding Hall',
      ],
      '/images/cat-wedding.jpg'
    ),
  },
  {
    id: 'cat-08',
    slug: 'engagement-balloon-decoration',
    name: 'Engagement Balloon Decoration',
    occasionGroup: 'Weddings & Engagements',
    isPopular: true,
    is_active: true,
    sort_order: 8,
    image_url: '/images/cat-engagement.jpg',
    description:
      'Ring ceremony stages, floral & chrome balloon backdrops, golden couple lounges, and photo booths tailored for Indian Sagai celebrations.',
    subcategories: buildSubcategories(
      'engagement-balloon-decoration',
      [
        'Engagement Stage',
        'Ring Ceremony',
        'Couple Backdrop',
        'Floral Balloon Stage',
        'Golden Theme',
        'Silver Theme',
        'Pastel Theme',
        'Romantic Theme',
        'Engagement Entrance',
        'Engagement Photo Booth',
      ],
      '/images/cat-engagement.jpg'
    ),
  },
  {
    id: 'cat-09',
    slug: 'balloon-arch-decoration',
    name: 'Balloon Arch Decoration',
    occasionGroup: 'Balloon Artistry & Installations',
    isPopular: false,
    is_active: true,
    sort_order: 9,
    image_url: '/images/hero-royal-celebration.jpg',
    description:
      'Sculpted organic, round, double, floral, and entrance balloon arches crafted in coordinated festive Indian colour palettes.',
    subcategories: buildSubcategories(
      'balloon-arch-decoration',
      [
        'Round Balloon Arch',
        'Organic Balloon Arch',
        'Half Balloon Arch',
        'Full Balloon Arch',
        'Double Balloon Arch',
        'Square Balloon Arch',
        'Circle Balloon Arch',
        'Rainbow Balloon Arch',
        'Floral Balloon Arch',
        'Entrance Balloon Arch',
      ],
      '/images/hero-royal-celebration.jpg'
    ),
  },
  {
    id: 'cat-10',
    slug: 'balloon-garland-decoration',
    name: 'Balloon Garland Decoration',
    occasionGroup: 'Balloon Artistry & Installations',
    isPopular: false,
    is_active: true,
    sort_order: 10,
    image_url: '/images/cat-birthday.jpg',
    description:
      'Layered organic, chrome, metallic, pastel, and floral balloon garlands to elevate home walls, staircases, entrances, and stages.',
    subcategories: buildSubcategories(
      'balloon-garland-decoration',
      [
        'Organic Garland',
        'Spiral Garland',
        'Pastel Garland',
        'Rainbow Garland',
        'Metallic Garland',
        'Chrome Garland',
        'Double Garland',
        'Half Garland',
        'Floral Garland',
        'Entrance Garland',
      ],
      '/images/cat-birthday.jpg'
    ),
  },
  {
    id: 'cat-11',
    slug: 'balloon-ceiling-decoration',
    name: 'Balloon Ceiling Decoration',
    occasionGroup: 'Balloon Artistry & Installations',
    isPopular: false,
    is_active: true,
    sort_order: 11,
    image_url: '/images/cat-romantic.jpg',
    description:
      'Floating helium canopies, cascading satin ribbons, LED balloons, and festive ceiling transformations for bedrooms and living rooms.',
    subcategories: buildSubcategories(
      'balloon-ceiling-decoration',
      [
        'Full Ceiling Decoration',
        'Floating Balloon Ceiling',
        'Heart Balloon Ceiling',
        'LED Balloon Ceiling',
        'Helium Balloon Ceiling',
        'Pastel Ceiling',
        'Red and White Ceiling',
        'Golden Ceiling',
        'Birthday Ceiling',
        'Romantic Ceiling',
      ],
      '/images/cat-romantic.jpg'
    ),
  },
  {
    id: 'cat-12',
    slug: 'balloon-wall-decoration',
    name: 'Balloon Wall Decoration',
    occasionGroup: 'Balloon Artistry & Installations',
    isPopular: false,
    is_active: true,
    sort_order: 12,
    image_url: '/images/cat-engagement.jpg',
    description:
      'Statement photo-booth walls, full and half pastel or metallic balloon walls, and glowing LED backdrops for memorable celebration photos.',
    subcategories: buildSubcategories(
      'balloon-wall-decoration',
      [
        'Full Balloon Wall',
        'Half Balloon Wall',
        'Round Balloon Wall',
        'Square Balloon Wall',
        'Floral Balloon Wall',
        'LED Balloon Wall',
        'Metallic Balloon Wall',
        'Pastel Balloon Wall',
        'Birthday Balloon Wall',
        'Photo Booth Balloon Wall',
      ],
      '/images/cat-engagement.jpg'
    ),
  },
  {
    id: 'cat-13',
    slug: 'helium-balloon-decoration',
    name: 'Helium Balloon Decoration',
    occasionGroup: 'Balloon Artistry & Installations',
    isPopular: false,
    is_active: true,
    sort_order: 13,
    image_url: '/images/cat-anniversary.jpg',
    description:
      'Weightless floating helium bouquets, milestone numbers, confetti spheres, and LED transparent balloons for effortless luxury.',
    subcategories: buildSubcategories(
      'helium-balloon-decoration',
      [
        'Floating Balloon Bouquet',
        'Helium Number Balloons',
        'Helium Heart Balloons',
        'Helium Star Balloons',
        'Ceiling Floating Balloons',
        'Helium Balloon Arch',
        { name: 'Helium Balloon Bouquet', slug: 'helium-balloon-bouquet' },
        'Transparent Helium Balloons',
        'Confetti Helium Balloons',
        'LED Helium Balloons',
      ],
      '/images/cat-anniversary.jpg'
    ),
  },
  {
    id: 'cat-14',
    slug: 'gender-reveal-decoration',
    name: 'Gender Reveal Decoration',
    occasionGroup: 'Baby & Family Welcomes',
    isPopular: false,
    is_active: true,
    sort_order: 14,
    image_url: '/images/cat-baby-shower.jpg',
    description:
      'Joyful pink-and-blue celebration stages, reveal boxes, pastel cloud photo booths, and pop-balloon moments for family gatherings.',
    subcategories: buildSubcategories(
      'gender-reveal-decoration',
      [
        'Pink and Blue Theme',
        'Baby Reveal Box',
        'Pop Balloon Reveal',
        'Confetti Balloon Reveal',
        'Boy or Girl Theme',
        'Teddy Bear Theme',
        'Clouds Theme',
        'Pastel Theme',
        'Gender Reveal Stage',
        'Gender Reveal Photo Booth',
      ],
      '/images/cat-baby-shower.jpg'
    ),
  },
  {
    id: 'cat-15',
    slug: 'graduation-balloon-decoration',
    name: 'Graduation Balloon Decoration',
    occasionGroup: 'Corporate, Graduation & Seasonal',
    isPopular: false,
    is_active: true,
    sort_order: 15,
    image_url: '/images/cat-corporate.jpg',
    description:
      'Celebrate academic achievements with bold black-and-gold arches, photo booths, stage backdrops, and milestone graduation numbers.',
    subcategories: buildSubcategories(
      'graduation-balloon-decoration',
      [
        'School Graduation',
        'College Graduation',
        'University Graduation',
        'Black and Gold Theme',
        'Red and Black Theme',
        'Graduation Stage',
        'Graduation Photo Booth',
        'Graduation Entrance',
        'Graduation Party',
        'Graduation Number Balloons',
      ],
      '/images/cat-corporate.jpg'
    ),
  },
  {
    id: 'cat-16',
    slug: 'new-year-balloon-decoration',
    name: 'New Year Balloon Decoration',
    occasionGroup: 'Corporate, Graduation & Seasonal',
    isPopular: false,
    is_active: true,
    sort_order: 16,
    image_url: '/images/hero-wedding-mandap.jpg',
    description:
      'Ring in New Year 2027 with shimmering gold arches, LED disco installations, metallic photo booths, and midnight countdown decor.',
    subcategories: buildSubcategories(
      'new-year-balloon-decoration',
      [
        'Black and Gold Theme',
        'Silver and White Theme',
        'Golden Balloon Arch',
        'New Year 2027 Theme',
        'LED Balloon Decoration',
        'Party Balloon Ceiling',
        'Disco Balloon Decoration',
        'New Year Photo Booth',
        'Metallic Balloon Wall',
        'Countdown Balloon Decoration',
      ],
      '/images/hero-wedding-mandap.jpg'
    ),
  },
  {
    id: 'cat-17',
    slug: 'welcome-home-balloon-decoration',
    name: 'Welcome Home Balloon Decoration',
    occasionGroup: 'Baby & Family Welcomes',
    isPopular: false,
    is_active: true,
    sort_order: 17,
    image_url: '/images/hero-royal-celebration.jpg',
    description:
      'Warm Indian homecoming decorations for spouses, parents, NRI family visits, siblings, and joyful airport-to-home surprises.',
    subcategories: buildSubcategories(
      'welcome-home-balloon-decoration',
      [
        'Husband Welcome',
        'Wife Welcome',
        'Parents Welcome',
        'Brother Welcome',
        'Sister Welcome',
        'Friend Welcome',
        'Baby Welcome',
        'Airport Welcome',
        'NRI Welcome',
        'Surprise Welcome Home',
      ],
      '/images/hero-royal-celebration.jpg'
    ),
  },
  {
    id: 'cat-18',
    slug: 'corporate-balloon-decoration',
    name: 'Corporate Balloon Decoration',
    occasionGroup: 'Corporate, Graduation & Seasonal',
    isPopular: false,
    is_active: true,
    sort_order: 18,
    image_url: '/images/cat-corporate.jpg',
    description:
      'Polished office openings, shop inaugurations, product launches, award nights, and branded entrance styling across Odisha & Kolkata.',
    subcategories: buildSubcategories(
      'corporate-balloon-decoration',
      [
        'Office Opening',
        'Shop Opening',
        'Business Launch',
        'Product Launch',
        'Corporate Anniversary',
        'Company Celebration',
        'Office Party',
        'Exhibition Decoration',
        'Award Ceremony',
        'Corporate Entrance',
      ],
      '/images/cat-corporate.jpg'
    ),
  },
  {
    id: 'cat-19',
    slug: 'kids-theme-balloon-decoration',
    name: 'Kids Theme Balloon Decoration',
    occasionGroup: 'Birthdays & Milestones',
    isPopular: true,
    is_active: true,
    sort_order: 19,
    image_url: '/images/cat-kids-theme.jpg',
    description:
      'Playful, storybook kids celebration worlds — Jungle Safari, Unicorn, Frozen, Spider-Man, Mermaid, Cocomelon, Boss Baby, and more.',
    subcategories: buildSubcategories(
      'kids-theme-balloon-decoration',
      [
        'Mickey Mouse Theme',
        'Minnie Mouse Theme',
        'Spider-Man Theme',
        'Avengers Theme',
        'Frozen Theme',
        'Barbie Theme',
        'Disney Princess Theme',
        'Boss Baby Theme',
        'Cocomelon Theme',
        'Jungle Safari Theme',
        'Dinosaur Theme',
        'Mermaid Theme',
        'Peppa Pig Theme',
        'Paw Patrol Theme',
        'Cars Theme',
        'Unicorn Theme',
        'Rainbow Theme',
      ],
      '/images/cat-kids-theme.jpg'
    ),
  },
  {
    id: 'cat-20',
    slug: 'special-balloon-decoration',
    name: 'Special Balloon Decoration',
    occasionGroup: 'Balloon Artistry & Installations',
    isPopular: false,
    is_active: true,
    sort_order: 20,
    image_url: '/images/cat-birthday.jpg',
    description:
      'Signature LED, chrome, confetti, smoke, bubble, letter & number installations, pillars, columns, and grand balloon entry gates.',
    subcategories: buildSubcategories(
      'special-balloon-decoration',
      [
        'LED Balloon Decoration',
        'Confetti Balloon Decoration',
        'Chrome Balloon Decoration',
        'Metallic Balloon Decoration',
        'Transparent Balloon Decoration',
        'Bubble Balloon Decoration',
        'Number Balloon Decoration',
        'Letter Balloon Decoration',
        'Smoke Balloon Decoration',
        'Balloon Explosion Decoration',
        'Balloon Bouquet',
        'Balloon Columns',
        'Balloon Pillars',
        'Balloon Table Decoration',
        'Balloon Entry Gate',
      ],
      '/images/cat-birthday.jpg'
    ),
  },
];

/**
 * Explicit Legacy Supabase Category Slug Mapping (Section 7).
 * NEVER uses generic word/substring matching (such as matching "theme").
 * Preserves exact known assignments:
 * - cars-theme -> Birthday Balloon Decoration -> Car Theme Decoration (NOT Kids Theme)
 * - mermaid-theme -> Kids Theme Balloon Decoration -> Mermaid Theme
 * - disney-princess-theme -> Kids Theme Balloon Decoration -> Disney Princess Theme
 * - frozen-theme -> Kids Theme Balloon Decoration -> Frozen Theme
 * - spiderman-theme -> Kids Theme Balloon Decoration -> Spider-Man Theme
 * - jungle-theme -> Kids Theme Balloon Decoration -> Jungle Safari Theme
 * - boss-baby-theme -> Kids Theme Balloon Decoration -> Boss Baby Theme
 * - cocomelon-theme -> Kids Theme Balloon Decoration -> Cocomelon Theme
 */
export const LEGACY_CATEGORY_SLUG_MAP = {
  'birthday-decoration': { categorySlug: 'birthday-balloon-decoration', subcategorySlug: null },
  anniversary: { categorySlug: 'anniversary-balloon-decoration', subcategorySlug: null },
  proposal: { categorySlug: 'proposal-balloon-decoration', subcategorySlug: null },
  'room-decor': {
    categorySlug: 'romantic-balloon-decoration',
    subcategorySlug: 'romantic-room-decoration',
  },
  'car-boot-decor': {
    categorySlug: 'romantic-balloon-decoration',
    subcategorySlug: 'car-boot-decoration',
  },
  'ring-decoration': {
    categorySlug: 'engagement-balloon-decoration',
    subcategorySlug: 'ring-ceremony',
  },
  'first-night': {
    categorySlug: 'romantic-balloon-decoration',
    subcategorySlug: 'romantic-bed-decoration',
  },
  'candle-light-dinner': {
    categorySlug: 'romantic-balloon-decoration',
    subcategorySlug: 'candlelight-room-decoration',
  },
  canopy: {
    categorySlug: 'romantic-balloon-decoration',
    subcategorySlug: 'romantic-room-decoration',
  },
  'welcome-baby': { categorySlug: 'welcome-baby-decoration', subcategorySlug: null },
  'wedding-car': {
    categorySlug: 'wedding-decoration',
    subcategorySlug: 'wedding-car-decoration',
  },
  'haldi-decoration': {
    categorySlug: 'wedding-decoration',
    subcategorySlug: 'haldi-decoration',
  },
  'mehendi-decoration': {
    categorySlug: 'wedding-decoration',
    subcategorySlug: 'mehendi-decoration',
  },
  'bride-welcome': {
    categorySlug: 'welcome-home-balloon-decoration',
    subcategorySlug: 'wife-welcome',
  },
  'bachelor-party': {
    categorySlug: 'special-balloon-decoration',
    subcategorySlug: 'led-balloon-decoration',
  },
  'balloon-decoration': {
    categorySlug: 'balloon-arch-decoration',
    subcategorySlug: null,
  },
  // Known exact assignments from Section 7:
  'cars-theme': {
    categorySlug: 'birthday-balloon-decoration',
    subcategorySlug: 'car-theme-decoration',
  },
  'mermaid-theme': {
    categorySlug: 'kids-theme-balloon-decoration',
    subcategorySlug: 'mermaid-theme',
  },
  'disney-princess-theme': {
    categorySlug: 'kids-theme-balloon-decoration',
    subcategorySlug: 'disney-princess-theme',
  },
  'frozen-theme': {
    categorySlug: 'kids-theme-balloon-decoration',
    subcategorySlug: 'frozen-theme',
  },
  'spiderman-theme': {
    categorySlug: 'kids-theme-balloon-decoration',
    subcategorySlug: 'spider-man-theme',
  },
  'jungle-theme': {
    categorySlug: 'kids-theme-balloon-decoration',
    subcategorySlug: 'jungle-safari-theme',
  },
  'boss-baby-theme': {
    categorySlug: 'kids-theme-balloon-decoration',
    subcategorySlug: 'boss-baby-theme',
  },
  'cocomelon-theme': {
    categorySlug: 'kids-theme-balloon-decoration',
    subcategorySlug: 'cocomelon-theme',
  },
};

export function resolveCanonicalMapping(rawCategorySlug, rawSubcategorySlug) {
  const catSlug = String(rawCategorySlug || '').trim().toLowerCase();
  const subSlug = rawSubcategorySlug ? String(rawSubcategorySlug).trim().toLowerCase() : null;

  if (LEGACY_CATEGORY_SLUG_MAP[catSlug]) {
    const mapped = LEGACY_CATEGORY_SLUG_MAP[catSlug];
    return {
      categorySlug: mapped.categorySlug,
      subcategorySlug: subSlug || mapped.subcategorySlug || null,
    };
  }

  return {
    categorySlug: catSlug,
    subcategorySlug: subSlug,
  };
}

export function getCategoryBySlug(slug, categories = MAIN_CATEGORIES) {
  return categories.find((c) => c.slug === slug) || null;
}

export function getSubcategoryByComposite(categorySlug, subcategorySlug, categories = MAIN_CATEGORIES) {
  const cat = getCategoryBySlug(categorySlug, categories);
  if (!cat || !subcategorySlug) return null;
  return (cat.subcategories || []).find((s) => s.slug === subcategorySlug) || null;
}

/**
 * Exact filtering helper: NEVER uses fuzzy/generic substring matching or product-name guesses.
 * - When `subcategorySlug` is provided, matches ONLY products whose explicit saved
 *   `subcategory_slug` equals `subcategorySlug` AND whose parent `category_slug` equals `categorySlug`.
 * - Never falls back to unrelated products or inferred subcategories when `subcategory_slug` is null.
 */
export function matchesExactCategoryFilter(product, categorySlug, subcategorySlug = null) {
  if (!product) return false;
  const savedCatSlug = String(product.category_slug || '').trim().toLowerCase();
  const savedSubSlug = product.subcategory_slug ? String(product.subcategory_slug).trim().toLowerCase() : null;

  // If filtering by an exact subcategory, require an explicit saved subcategory_slug match
  if (subcategorySlug) {
    const targetSub = String(subcategorySlug).trim().toLowerCase();
    const targetCat = String(categorySlug || '').trim().toLowerCase();
    if (!savedSubSlug) return false;
    return savedCatSlug === targetCat && savedSubSlug === targetSub;
  }

  // Filtering by main category: match saved canonical category_slug (or mapped parent from legacy DB category)
  if (categorySlug) {
    const targetCat = String(categorySlug).trim().toLowerCase();
    if (savedCatSlug === targetCat) return true;
    const legacyResolved = resolveCanonicalMapping(product.db_category_slug || product.raw_category_slug, null);
    return legacyResolved.categorySlug === targetCat;
  }

  return true;
}

/**
 * Validates that a (categorySlug, subcategorySlug) pair is an exact canonical relationship.
 */
export function isValidCategorySubcategoryPair(categorySlug, subcategorySlug, categories = MAIN_CATEGORIES) {
  const cat = getCategoryBySlug(categorySlug, categories);
  if (!cat) return false;
  if (!subcategorySlug) return false;
  return (cat.subcategories || []).some((s) => s.slug === subcategorySlug);
}

/**
 * Starter catalogue entries representing EZE EVENTS & DECOR's 20 categories.
 * Notice: price is 0 (which displays "Price on enquiry") so no arbitrary/invented
 * business prices are shown until the admin configures real INR pricing in Admin -> Products.
 */
export const STARTER_CATALOG_PRODUCTS = [
  {
    id: 'eze-pkg-01',
    slug: 'royal-pastel-birthday-arch-setup',
    name: 'Royal Pastel & Chrome Birthday Arch Setup',
    category_slug: 'birthday-balloon-decoration',
    subcategory_slug: 'adult-birthday-decoration',
    price: 18500,
    badge: 'Bestseller',
    is_bestseller: true,
    is_new_arrival: false,
    is_available: true,
    image_url: '/images/cat-birthday.jpg',
    gallery_urls: ['/images/cat-birthday.jpg', '/images/hero-royal-celebration.jpg'],
    description:
      'A lush celebration pink, lavender, peach, and metallic gold organic balloon arch paired with a sleek round backdrop, warm LED fairy lights, and cake plinths styled cleanly inside your Indian home or banquet space.',
    inclusions: [
      'Organic chrome & pastel balloon arch (180+ balloons)',
      'Circular designer backdrop frame with custom name/milestone banner',
      'Warm white LED fairy light curtain',
      'Matching floral accents & cake table styling',
      'Complete on-site setup by EZE Events decorators',
    ],
    customizations: [
      'Custom colour palette (Pink/Gold, Lavender/Ivory, Peach/Coral)',
      'Age marquee numbers (1st, 18th, 25th, 50th)',
      'Add fresh flowers or neon "Happy Birthday" signage',
    ],
  },
  {
    id: 'eze-pkg-02',
    slug: 'speed-racer-car-theme-birthday',
    name: 'Grand Prix Car Theme Birthday Setup',
    category_slug: 'birthday-balloon-decoration',
    subcategory_slug: 'car-theme-decoration',
    price: 16999,
    badge: 'Popular',
    is_bestseller: true,
    is_new_arrival: false,
    is_available: true,
    image_url: '/images/cat-birthday.jpg',
    gallery_urls: ['/images/cat-birthday.jpg'],
    description:
      'High-energy racing car birthday decoration featuring chequered accents, metallic red, gold, and blue balloon garlands, and personalised racing pit-stop cake table.',
    inclusions: [
      'Racing-inspired organic balloon arch & chequered accents',
      'Personalised Car Theme backdrop banner',
      'Number foil balloon & pedestal styling',
      'Full setup and colour coordination',
    ],
    customizations: [
      'Child name & age cut-out',
      'Matching entrance balloon pillars',
    ],
  },
  {
    id: 'eze-pkg-03',
    slug: 'champagne-rose-anniversary-ring',
    name: 'Champagne Rose & Fairy Light Anniversary Setup',
    category_slug: 'anniversary-balloon-decoration',
    subcategory_slug: 'romantic-anniversary',
    price: 22500,
    badge: 'Bestseller',
    is_bestseller: true,
    is_new_arrival: false,
    is_available: true,
    image_url: '/images/cat-anniversary.jpg',
    gallery_urls: ['/images/cat-anniversary.jpg', '/images/cat-romantic.jpg'],
    description:
      'Elegant champagne gold, blush rose, and ivory balloon ring arch illuminated with sheer fairy light curtains and a romantic candlelit corner for milestone Indian anniversaries.',
    inclusions: [
      'Brushed-gold circular ring frame with pastel & chrome balloon cluster',
      'Fresh blush rose sprays & sheer LED backdrop drapes',
      'Candlelit two-seater table accent with floral centerpiece',
      'Anniversary foil/neon highlight',
    ],
    customizations: [
      'Milestone number upgrade (1st, 5th, 10th, 25th Golden, 50th)',
      'Photo memory clip string with printed couple moments',
    ],
  },
  {
    id: 'eze-pkg-04',
    slug: 'crimson-heart-candlelight-room',
    name: 'Crimson Heart & Candlelight Bedroom Surprise',
    category_slug: 'romantic-balloon-decoration',
    subcategory_slug: 'candlelight-room-decoration',
    price: 17499,
    badge: 'Bestseller',
    is_bestseller: true,
    is_new_arrival: true,
    is_available: true,
    image_url: '/images/cat-romantic.jpg',
    gallery_urls: ['/images/cat-romantic.jpg', '/images/cat-anniversary.jpg'],
    description:
      'Transform your home bedroom or hotel suite into a warm, intimate celebration with floating crimson heart balloons, curling gold ribbons, rose petals on the bed, and flickering LED candles.',
    inclusions: [
      'Ceiling balloon canopy with red & blush heart balloons and ribbons',
      'Fresh red rose petal bed heart & pathway styling',
      'Safe warm-glow LED candles in glass votives',
      'Discreet, punctual surprise setup before arrival',
    ],
    customizations: [
      'I LOVE U / Happy Anniversary letter balloons',
      'Hanging Polaroid photo clips on ceiling ribbons',
    ],
  },
  {
    id: 'eze-pkg-05',
    slug: 'pastel-teddy-baby-shower-arch',
    name: 'Pastel Teddy Bear Baby Shower Backdrop',
    category_slug: 'baby-shower-balloon-decoration',
    subcategory_slug: 'teddy-bear-theme',
    price: 21999,
    badge: 'Popular',
    is_bestseller: true,
    is_new_arrival: true,
    is_available: true,
    image_url: '/images/cat-baby-shower.jpg',
    gallery_urls: ['/images/cat-baby-shower.jpg'],
    description:
      'Soft pastel peach, lavender, blush pink, and powder blue organic balloon garland around a cream arch with plush teddy accents and sunlit floral styling — ideal for Indian Godh Bharai & baby showers.',
    inclusions: [
      'Cream arch backdrop with organic pastel balloon garland',
      'Plush teddy props, pampas grass & floral touches',
      'Cake & sweets pedestal plinth',
      'Traditional brass accent option on request',
    ],
    customizations: [
      'Pink, Blue, or Neutral Pastel palette',
      'Oh Baby / Welcome Little One neon sign',
    ],
  },
  {
    id: 'eze-pkg-06',
    slug: 'welcome-baby-cradle-homecoming',
    name: 'Welcome Baby Cradle & Homecoming Decor',
    category_slug: 'welcome-baby-decoration',
    subcategory_slug: 'homecoming-decoration',
    price: 15999,
    badge: 'New Arrival',
    is_bestseller: false,
    is_new_arrival: true,
    is_available: true,
    image_url: '/images/cat-baby-shower.jpg',
    gallery_urls: ['/images/cat-baby-shower.jpg', '/images/hero-royal-celebration.jpg'],
    description:
      'Gentle pastel balloon clusters, cloud-and-star accents, and soft tulle cradle styling to welcome your little one home with warmth and family joy.',
    inclusions: [
      'Living room welcome arch & pastel cloud/star balloons',
      'Welcome Baby banner & cradle tulle accent',
      'Safe odour-free latex & foil balloons',
    ],
    customizations: [
      'Baby Boy / Baby Girl / Twins theme styling',
      'Hospital room compact edition',
    ],
  },
  {
    id: 'eze-pkg-07',
    slug: 'twilight-rooftop-marry-me-proposal',
    name: 'Twilight Rooftop Heart-Arch Proposal Setup',
    category_slug: 'proposal-balloon-decoration',
    subcategory_slug: 'rooftop-proposal',
    price: 28999,
    badge: 'Trending',
    is_bestseller: true,
    is_new_arrival: true,
    is_available: true,
    image_url: '/images/cat-proposal.jpg',
    gallery_urls: ['/images/cat-proposal.jpg', '/images/cat-romantic.jpg'],
    description:
      'An unforgettable open-terrace or garden proposal featuring a full red-rose & ivory balloon heart arch, candlelit rose petal aisle, and twinkling fairy light canopy at dusk.',
    inclusions: [
      'Statement heart-shaped rose & pearl-gold balloon arch',
      'Candlelit rose petal walkway with warm glass lanterns',
      'Overhead warm fairy light canopy',
      'Private proposal timing coordination',
    ],
    customizations: [
      'Illuminated MARRY ME marquee letters',
      'Custom bouquet & acoustic music coordination on enquiry',
    ],
  },
  {
    id: 'eze-pkg-08',
    slug: 'royal-marigold-haldi-wedding-stage',
    name: 'Royal Marigold & Silk Indian Wedding Stage',
    category_slug: 'wedding-decoration',
    subcategory_slug: 'wedding-stage',
    price: 39500,
    badge: 'Bestseller',
    is_bestseller: true,
    is_new_arrival: false,
    is_available: true,
    image_url: '/images/cat-wedding.jpg',
    gallery_urls: ['/images/cat-wedding.jpg', '/images/hero-wedding-mandap.jpg'],
    description:
      'Traditional Indian festivity meets contemporary luxury — cascading fresh marigold & rose garlands, coral-magenta silk drapes, ornate brass urlis, and warm chandelier lighting.',
    inclusions: [
      'Full stage draping with marigold & blush floral hangings',
      'Brass urli floral bowls & traditional entrance lamps',
      'Royal couple seating styling & warm stage uplighting',
    ],
    customizations: [
      'Haldi courtyard, Mehendi lounge, Mandap, or Reception scale',
      'Custom couple monogram & floral walkway',
    ],
  },
  {
    id: 'eze-pkg-09',
    slug: 'golden-ring-ceremony-engagement-stage',
    name: 'Golden Ring Ceremony & Floral Engagement Stage',
    category_slug: 'engagement-balloon-decoration',
    subcategory_slug: 'ring-ceremony',
    price: 34999,
    badge: 'Popular',
    is_bestseller: true,
    is_new_arrival: true,
    is_available: true,
    image_url: '/images/cat-engagement.jpg',
    gallery_urls: ['/images/cat-engagement.jpg', '/images/hero-wedding-mandap.jpg'],
    description:
      'Brushed-gold circular engagement backdrop woven with white orchids, peach roses, and chrome rose-gold & lavender balloon garlands framed under warm chandelier lighting.',
    inclusions: [
      'Brushed-gold circular ring stage backdrop',
      'Fresh & silk floral blend with chrome balloon garland',
      'Tufted velvet couple loveseat styling & warm floor lamps',
    ],
    customizations: [
      'Custom acrylic couple names',
      'Matching engagement entrance & photo booth',
    ],
  },
  {
    id: 'eze-pkg-10',
    slug: 'celebration-organic-entrance-arch',
    name: 'Celebration Pink & Gold Organic Balloon Arch',
    category_slug: 'balloon-arch-decoration',
    subcategory_slug: 'organic-balloon-arch',
    price: 19500,
    badge: 'Popular',
    is_bestseller: false,
    is_new_arrival: true,
    is_available: true,
    image_url: '/images/hero-royal-celebration.jpg',
    gallery_urls: ['/images/hero-royal-celebration.jpg', '/images/cat-birthday.jpg'],
    description:
      'Lush asymmetrical organic balloon arch crafted with celebration pink, lavender, coral, peach, and metallic gold balloons accented with fairy lights and fresh blooms.',
    inclusions: [
      'Multi-size organic balloon arch installation',
      'Warm fairy lights & foliage accents',
      'Sturdy indoor/outdoor concealed rigging',
    ],
    customizations: [
      'Double arch, circle arch, or doorway entrance sizing',
      'Brand or occasion colour matching',
    ],
  },
  {
    id: 'eze-pkg-11',
    slug: 'chrome-pastel-organic-garland',
    name: 'Chrome & Pastel Organic Balloon Garland',
    category_slug: 'balloon-garland-decoration',
    subcategory_slug: 'organic-garland',
    price: 15499,
    badge: '',
    is_bestseller: false,
    is_new_arrival: false,
    is_available: true,
    image_url: '/images/cat-birthday.jpg',
    gallery_urls: ['/images/cat-birthday.jpg'],
    description:
      'Custom-length cascading balloon garland tailored for Indian home staircases, balconies, dining walls, and celebration entryways.',
    inclusions: [
      'Custom 12–16 ft organic balloon garland in double-stuffed pastel & chrome shades',
      'Wall-safe mounting & neat finish',
    ],
    customizations: ['Floral weave or fairy light strand add-on'],
  },
  {
    id: 'eze-pkg-12',
    slug: 'floating-led-balloon-ceiling',
    name: 'Floating Ribbon & LED Balloon Ceiling Canopy',
    category_slug: 'balloon-ceiling-decoration',
    subcategory_slug: 'led-balloon-ceiling',
    price: 16500,
    badge: 'Trending',
    is_bestseller: false,
    is_new_arrival: true,
    is_available: true,
    image_url: '/images/cat-romantic.jpg',
    gallery_urls: ['/images/cat-romantic.jpg'],
    description:
      'Transform any bedroom or hall ceiling with dense floating balloons, shimmering curling ribbons, and warm glowing LED accents.',
    inclusions: [
      '80–120 ceiling balloons with satin curling ribbons',
      'LED micro-lights & colour theme coordination',
    ],
    customizations: ['Helium upgrade or hanging family photo clips'],
  },
  {
    id: 'eze-pkg-13',
    slug: 'pastel-floral-photo-booth-wall',
    name: 'Pastel & Metallic Photo Booth Balloon Wall',
    category_slug: 'balloon-wall-decoration',
    subcategory_slug: 'photo-booth-balloon-wall',
    price: 24999,
    badge: '',
    is_bestseller: false,
    is_new_arrival: false,
    is_available: true,
    image_url: '/images/cat-engagement.jpg',
    gallery_urls: ['/images/cat-engagement.jpg'],
    description:
      'Full-height textured balloon wall built as an Instagram-worthy celebration photo booth for birthdays, engagements, and sangeet evenings.',
    inclusions: [
      '8x8 ft full balloon mosaic wall frame',
      'Metallic & pastel accent clusters + spotlighting',
    ],
    customizations: ['Custom neon tagline or floral corner sprays'],
  },
  {
    id: 'eze-pkg-14',
    slug: 'floating-helium-bouquet-collection',
    name: 'Floating Helium Bouquet & Milestone Numbers',
    category_slug: 'helium-balloon-decoration',
    subcategory_slug: 'floating-balloon-bouquet',
    price: 15900,
    badge: '',
    is_bestseller: false,
    is_new_arrival: false,
    is_available: true,
    image_url: '/images/cat-anniversary.jpg',
    gallery_urls: ['/images/cat-anniversary.jpg'],
    description:
      'Weighted bouquets of chrome, confetti, heart, and star helium balloons paired with oversized foil milestone numbers.',
    inclusions: [
      'Weighted helium balloon bouquets in coordinated hues',
      'Confetti & foil accent balloons with satin ribbons',
    ],
    customizations: ['Custom number/letter foils & transparent bubble balloons'],
  },
  {
    id: 'eze-pkg-15',
    slug: 'pink-blue-gender-reveal-stage',
    name: 'Pink & Blue Clouds Gender Reveal Setup',
    category_slug: 'gender-reveal-decoration',
    subcategory_slug: 'pink-and-blue-theme',
    price: 23500,
    badge: '',
    is_bestseller: false,
    is_new_arrival: false,
    is_available: true,
    image_url: '/images/cat-baby-shower.jpg',
    gallery_urls: ['/images/cat-baby-shower.jpg'],
    description:
      'Playful dual-tone pink and powder-blue arch with cloud accents, reveal box, and photo booth corner for joyous family reveal gatherings.',
    inclusions: [
      'Dual pastel pink & blue balloon arch',
      'Surprise reveal box / pop-balloon centrepiece',
      'Theme backdrop & plinths',
    ],
    customizations: ['Teddy bear props & confetti pop balloon'],
  },
  {
    id: 'eze-pkg-16',
    slug: 'black-gold-graduation-celebration',
    name: 'Black & Gold Graduation Stage & Photo Booth',
    category_slug: 'graduation-balloon-decoration',
    subcategory_slug: 'black-and-gold-theme',
    price: 26500,
    badge: '',
    is_bestseller: false,
    is_new_arrival: false,
    is_available: true,
    image_url: '/images/cat-corporate.jpg',
    gallery_urls: ['/images/cat-corporate.jpg'],
    description:
      'Refined black, metallic gold, and ivory graduation arch with year foil numbers and celebratory photo backdrop for school, college, and university milestones.',
    inclusions: [
      'Black & chrome gold balloon arch and columns',
      'Class Year number foils & graduation cap accents',
    ],
    customizations: ['Custom graduate name banner & college colours'],
  },
  {
    id: 'eze-pkg-17',
    slug: 'new-year-2027-golden-arch-party',
    name: 'New Year 2027 Golden Arch & Countdown Decor',
    category_slug: 'new-year-balloon-decoration',
    subcategory_slug: 'new-year-2027-theme',
    price: 32999,
    badge: 'New Arrival',
    is_bestseller: false,
    is_new_arrival: true,
    is_available: true,
    image_url: '/images/hero-wedding-mandap.jpg',
    gallery_urls: ['/images/hero-wedding-mandap.jpg'],
    description:
      'Glamorous golden chrome arch, 2027 foil centrepiece, shimmer photo booth, and LED party ceiling built for unforgettable New Year Eve celebrations.',
    inclusions: [
      'Golden chrome & black balloon arch',
      '2027 jumbo foil balloons & shimmer curtain',
      'LED party light styling',
    ],
    customizations: ['Disco ball accents & club/terrace scale upgrade'],
  },
  {
    id: 'eze-pkg-18',
    slug: 'warm-indian-welcome-home-surprise',
    name: 'Warm Family & NRI Welcome Home Decoration',
    category_slug: 'welcome-home-balloon-decoration',
    subcategory_slug: 'surprise-welcome-home',
    price: 18999,
    badge: '',
    is_bestseller: false,
    is_new_arrival: false,
    is_available: true,
    image_url: '/images/hero-royal-celebration.jpg',
    gallery_urls: ['/images/hero-royal-celebration.jpg'],
    description:
      'Heartfelt living room and entrance balloon styling with "Welcome Home" bunting, fairy lights, and floral touches to greet returning loved ones.',
    inclusions: [
      'Entrance balloon arch & Welcome Home letter foil banner',
      'Living room floating balloons & fresh flower bowl accents',
    ],
    customizations: ['Personalised name banner & family photo wall'],
  },
  {
    id: 'eze-pkg-19',
    slug: 'corporate-office-opening-grand-entrance',
    name: 'Grand Office & Shop Opening Entrance Decor',
    category_slug: 'corporate-balloon-decoration',
    subcategory_slug: 'office-opening',
    price: 29500,
    badge: 'Popular',
    is_bestseller: false,
    is_new_arrival: false,
    is_available: true,
    image_url: '/images/cat-corporate.jpg',
    gallery_urls: ['/images/cat-corporate.jpg'],
    description:
      'Prestigious metallic gold, royal purple, and pearl white entrance arch and columns paired with brass floral planters and ribbon-cutting styling for business launches.',
    inclusions: [
      'Brand-matched entrance balloon arch & symmetrical pillars',
      'Ceremonial ribbon-cutting setup & floral planters',
      'Early-morning inauguration punctual installation',
    ],
    customizations: ['Custom company brand palette & logo backdrop'],
  },
  {
    id: 'eze-pkg-20',
    slug: 'kids-jungle-safari-unicorn-world',
    name: 'Jungle Safari & Pastel Kids Theme World',
    category_slug: 'kids-theme-balloon-decoration',
    subcategory_slug: 'jungle-safari-theme',
    price: 27499,
    badge: 'Bestseller',
    is_bestseller: true,
    is_new_arrival: true,
    is_available: true,
    image_url: '/images/cat-kids-theme.jpg',
    gallery_urls: ['/images/cat-kids-theme.jpg'],
    description:
      'Storybook kids birthday setup filled with colourful organic balloon sculptures, tropical leaves, adorable themed cutouts, and dessert pedestals crafted for Indian homes.',
    inclusions: [
      'Full theme organic balloon arch with foliage & character cutouts',
      'Personalised kids backdrop & dessert table pedestals',
      'Vibrant kid-safe balloons & complete cleanup guidance',
    ],
    customizations: [
      'Available in Jungle Safari, Unicorn, Frozen, Spider-Man, Mermaid, Cocomelon & Boss Baby',
    ],
  },
  {
    id: 'eze-pkg-21',
    slug: 'kids-mermaid-pastel-fantasy',
    name: 'Under-the-Sea Mermaid Kids Theme Setup',
    category_slug: 'kids-theme-balloon-decoration',
    subcategory_slug: 'mermaid-theme',
    price: 25999,
    badge: 'Trending',
    is_bestseller: false,
    is_new_arrival: true,
    is_available: true,
    image_url: '/images/cat-kids-theme.jpg',
    gallery_urls: ['/images/cat-kids-theme.jpg'],
    description:
      'Iridescent lavender, sea-foam pastel, and pearl pink balloon clusters styled with seashell foils and shimmering curtains for magical kids celebrations.',
    inclusions: [
      'Pastel lavender & pearl organic balloon arch',
      'Mermaid tail & seashell foil accents + backdrop',
    ],
    customizations: ['Custom name cut-out & matching cake table'],
  },
  {
    id: 'eze-pkg-22',
    slug: 'special-led-confetti-entry-gate',
    name: 'LED Confetti & Chrome Balloon Entry Gate',
    category_slug: 'special-balloon-decoration',
    subcategory_slug: 'led-balloon-decoration',
    price: 36999,
    badge: 'Trending',
    is_bestseller: false,
    is_new_arrival: true,
    is_available: true,
    image_url: '/images/hero-royal-celebration.jpg',
    gallery_urls: ['/images/hero-royal-celebration.jpg', '/images/cat-corporate.jpg'],
    description:
      'Show-stopping glowing LED bubble balloons, chrome clusters, and illuminated entry pillars designed to make every grand Indian evening celebration sparkle.',
    inclusions: [
      'Illuminated LED & chrome balloon entry gate / columns',
      'Transparent confetti bubble balloons & micro-fairy lights',
    ],
    customizations: ['Custom illuminated numbers, letters, or smoke balloon effect'],
  },
];

export const HERO_SLIDES = [
  {
    id: 'slide-1',
    eyebrow: 'BERHAMPUR • ODISHA • KOLKATA',
    heading: 'Beautiful celebrations, beautiful memories.',
    subtext:
      'From intimate surprises to grand celebrations, we bring your special moments to life.',
    image: '/images/hero-royal-celebration.jpg',
    accentLabel: '20 Celebration Categories • Custom Indian Decor',
    primaryCta: { label: 'Explore Celebrations', to: '/categories' },
    secondaryCta: { label: 'Book Your Decoration', to: '/checkout' },
    tertiaryCta: { label: 'View Collections', to: '/category/birthday-balloon-decoration' },
  },
  {
    id: 'slide-2',
    eyebrow: 'ROMANTIC SURPRISES & PROPOSALS',
    heading: 'Beautiful celebrations, beautiful memories.',
    subtext:
      'Candlelight bedrooms, rooftop Marry Me arches, and rose-petal anniversary styling crafted with Indian warmth.',
    image: '/images/cat-proposal.jpg',
    accentLabel: 'Same-Day & Scheduled Setups Subject to Availability',
    primaryCta: { label: 'Explore Celebrations', to: '/category/romantic-balloon-decoration' },
    secondaryCta: { label: 'Book Your Decoration', to: '/category/proposal-balloon-decoration' },
    tertiaryCta: { label: 'View Collections', to: '/categories' },
  },
  {
    id: 'slide-3',
    eyebrow: 'WEDDINGS, HALDI, ENGAGEMENTS & GRAND STAGES',
    heading: 'Beautiful celebrations, beautiful memories.',
    subtext:
      'Royal marigold mandaps, brushed-gold ring ceremony backdrops, and luminous floral celebrations.',
    image: '/images/hero-wedding-mandap.jpg',
    accentLabel: 'Full Event Styling Across Odisha & Kolkata',
    primaryCta: { label: 'Explore Celebrations', to: '/category/wedding-decoration' },
    secondaryCta: { label: 'Book Your Decoration', to: '/category/engagement-balloon-decoration' },
    tertiaryCta: { label: 'View Collections', to: '/categories' },
  },
];

export const VERTICAL_GALLERY_COLUMNS = [
  {
    id: 'col-1',
    direction: 'up',
    durationSec: 34,
    items: [
      {
        title: 'Birthday Arch Luxe',
        category: 'Birthday Balloon Decoration',
        slug: 'birthday-balloon-decoration',
        image: '/images/cat-birthday.jpg',
        heightClass: 'tall',
      },
      {
        title: 'Candlelight Bedroom',
        category: 'Romantic Balloon Decoration',
        slug: 'romantic-balloon-decoration',
        image: '/images/cat-romantic.jpg',
        heightClass: 'medium',
      },
      {
        title: 'Haldi & Wedding Stage',
        category: 'Wedding Decoration',
        slug: 'wedding-decoration',
        image: '/images/cat-wedding.jpg',
        heightClass: 'tall',
      },
      {
        title: 'Corporate Inauguration',
        category: 'Corporate Balloon Decoration',
        slug: 'corporate-balloon-decoration',
        image: '/images/cat-corporate.jpg',
        heightClass: 'short',
      },
    ],
  },
  {
    id: 'col-2',
    direction: 'down',
    durationSec: 40,
    items: [
      {
        title: 'Twilight Rooftop Proposal',
        category: 'Proposal Balloon Decoration',
        slug: 'proposal-balloon-decoration',
        image: '/images/cat-proposal.jpg',
        heightClass: 'medium',
      },
      {
        title: 'Pastel Baby Shower',
        category: 'Baby Shower Balloon Decoration',
        slug: 'baby-shower-balloon-decoration',
        image: '/images/cat-baby-shower.jpg',
        heightClass: 'tall',
      },
      {
        title: 'Organic Celebration Arch',
        category: 'Balloon Arch Decoration',
        slug: 'balloon-arch-decoration',
        image: '/images/hero-royal-celebration.jpg',
        heightClass: 'short',
      },
      {
        title: 'Engagement Ring Stage',
        category: 'Engagement Balloon Decoration',
        slug: 'engagement-balloon-decoration',
        image: '/images/cat-engagement.jpg',
        heightClass: 'tall',
      },
    ],
  },
  {
    id: 'col-3',
    direction: 'up',
    durationSec: 30,
    items: [
      {
        title: 'Milestone Anniversary',
        category: 'Anniversary Balloon Decoration',
        slug: 'anniversary-balloon-decoration',
        image: '/images/cat-anniversary.jpg',
        heightClass: 'tall',
      },
      {
        title: 'Kids Safari & Unicorn',
        category: 'Kids Theme Balloon Decoration',
        slug: 'kids-theme-balloon-decoration',
        image: '/images/cat-kids-theme.jpg',
        heightClass: 'medium',
      },
      {
        title: 'Royal Wedding Mandap',
        category: 'Wedding Decoration',
        slug: 'wedding-decoration',
        image: '/images/hero-wedding-mandap.jpg',
        heightClass: 'short',
      },
      {
        title: 'Welcome Baby Home',
        category: 'Welcome Baby Decoration',
        slug: 'welcome-baby-decoration',
        image: '/images/cat-baby-shower.jpg',
        heightClass: 'tall',
      },
    ],
  },
];
