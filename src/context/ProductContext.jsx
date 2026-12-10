import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import {
  MAIN_CATEGORIES,
  STARTER_CATALOG_PRODUCTS,
  LEGACY_CATEGORY_SLUG_MAP,
  matchesExactCategoryFilter,
  resolveCanonicalMapping,
  getCategoryBySlug,
  getSubcategoryByComposite,
  slugifyLabel,
} from '../data/occasionCatalog';
import { fetchCategoriesWithSubcategories, uploadDecorImage } from '../services/categoryStore';
import {
  resolveProductDisplayImage,
  saveProductClassification,
  bulkSaveProductClassifications,
} from '../services/classificationStore';

const ProductContext = createContext(null);
const LOCAL_PRICE_OVERRIDES_KEY = 'eze_product_price_overrides_v1';

function readLocalPriceOverrides() {
  try {
    const raw = localStorage.getItem(LOCAL_PRICE_OVERRIDES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocalPriceOverrides(map) {
  try {
    localStorage.setItem(LOCAL_PRICE_OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value || ''));
}

function deterministicPrice15kTo50k(seedStr) {
  const text = String(seedStr || 'eze-decor');
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const steps = (hash >>> 0) % 71; // 0..70 * 500 = 0..35,000 -> ₹15,000..₹50,000
  return 15000 + steps * 500;
}

function normalizeProductRecord(raw, categories, priceOverrides = {}, dbCategoryById = new Map()) {
  const dbCat = raw.category_id ? dbCategoryById.get(String(raw.category_id)) : null;
  const dbCatSlug = dbCat?.slug ? String(dbCat.slug).trim().toLowerCase() : '';
  const dbCatName = dbCat?.name || '';

  const rawCatSlug = raw.category_slug ? String(raw.category_slug).trim().toLowerCase() : '';
  // Strict DB subcategory_slug check: NEVER infer or pretend a null/empty column is assigned!
  const rawSubSlug =
    raw.subcategory_slug && String(raw.subcategory_slug).trim()
      ? String(raw.subcategory_slug).trim().toLowerCase()
      : null;

  // Determine canonical parent category slug (without falsely marking subcategory_slug as saved)
  const effectiveSourceCatSlug = rawCatSlug || dbCatSlug;
  const legacyHint = LEGACY_CATEGORY_SLUG_MAP[effectiveSourceCatSlug] || null;
  const canonicalFromRaw = getCategoryBySlug(rawCatSlug, categories);
  const canonicalCatSlug = canonicalFromRaw
    ? canonicalFromRaw.slug
    : legacyHint?.categorySlug || (getCategoryBySlug(dbCatSlug, categories)?.slug || '');

  const cat = getCategoryBySlug(canonicalCatSlug, categories);
  const sub = rawSubSlug ? getSubcategoryByComposite(canonicalCatSlug, rawSubSlug, categories) : null;

  const overridePrice =
    !isUuid(raw.id) &&
    priceOverrides &&
    Object.prototype.hasOwnProperty.call(priceOverrides, String(raw.id))
      ? Number(priceOverrides[String(raw.id)])
      : null;

  const resolvedPrice =
    overridePrice !== null && Number.isFinite(overridePrice) && overridePrice > 0
      ? overridePrice
      : Number(raw.price) > 0
      ? Number(raw.price)
      : deterministicPrice15kTo50k(`${raw.id || ''}-${raw.name || ''}`);

  const fallbackImg = cat?.image_url || '/images/hero-royal-celebration.jpg';
  const displayImg = resolveProductDisplayImage(raw.image_url, fallbackImg);

  const isAssigned = Boolean(rawSubSlug);

  return {
    ...raw,
    id: raw.id,
    slug: raw.slug || slugifyLabel(`${raw.name}-${String(raw.id).slice(0, 6)}`),
    name: raw.name || 'Celebration Decoration',
    description: raw.description || '',
    price: resolvedPrice,
    // Preserve raw database identifiers cleanly
    db_category_id: raw.category_id || null,
    db_category_slug: dbCatSlug,
    db_category_name: dbCatName,
    raw_category_slug: rawCatSlug,
    raw_subcategory_slug: rawSubSlug,
    // Canonical storefront display fields
    category_slug: canonicalCatSlug || effectiveSourceCatSlug,
    category_name: cat?.name || dbCatName || 'Uncategorized',
    subcategory_slug: rawSubSlug,
    subcategory_name: sub?.name || '',
    // Helpful known legacy mapping hint (ONLY shown as an advisory hint in Admin, NEVER auto-saved!)
    legacyMappingHint: legacyHint
      ? {
          dbSlug: effectiveSourceCatSlug,
          categorySlug: legacyHint.categorySlug,
          subcategorySlug: legacyHint.subcategorySlug || null,
        }
      : null,
    raw_image_url: raw.image_url || '',
    image_url: displayImg,
    fallback_image_url: fallbackImg,
    gallery_urls:
      Array.isArray(raw.gallery_urls) && raw.gallery_urls.length
        ? raw.gallery_urls.map((u) => resolveProductDisplayImage(u, fallbackImg))
        : [displayImg],
    inclusions: Array.isArray(raw.inclusions) ? raw.inclusions : [],
    customizations: Array.isArray(raw.customizations) ? raw.customizations : [],
    badge: raw.badge || '',
    is_bestseller: Boolean(raw.is_bestseller),
    is_new_arrival: Boolean(raw.is_new_arrival),
    is_available: raw.is_available !== false,
    isAssigned,
    needsSubcategoryAssignment: !isAssigned,
  };
}

export function ProductProvider({ children }) {
  const [categories, setCategories] = useState(MAIN_CATEGORIES);
  const [dbCategories, setDbCategories] = useState([]);
  const [products, setProducts] = useState(() => {
    if (isSupabaseConfigured) return [];
    const localOverrides = readLocalPriceOverrides();
    return STARTER_CATALOG_PRODUCTS.map((p) =>
      normalizeProductRecord(p, MAIN_CATEGORIES, localOverrides)
    );
  });
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState('catalog-template');
  const [error, setError] = useState(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const mergedCategories = await fetchCategoriesWithSubcategories();
      setCategories(mergedCategories);

      let priceOverrides = readLocalPriceOverrides();

      if (isSupabaseConfigured && supabase) {
        const [{ data: rawDbCats }, { data: dbProducts, error: prodErr }, { data: overrideRow }] =
          await Promise.all([
            supabase.from('categories').select('id, slug, name, is_active'),
            supabase.from('products').select('*').order('created_at', { ascending: false }),
            supabase
              .from('site_settings')
              .select('value')
              .eq('key', 'product_price_overrides')
              .maybeSingle(),
          ]);

        const dbCatMap = new Map();
        if (Array.isArray(rawDbCats)) {
          setDbCategories(rawDbCats);
          rawDbCats.forEach((c) => dbCatMap.set(String(c.id), c));
        }

        if (overrideRow?.value && typeof overrideRow.value === 'object') {
          priceOverrides = { ...priceOverrides, ...overrideRow.value };
          writeLocalPriceOverrides(priceOverrides);
        }

        if (!prodErr && Array.isArray(dbProducts) && dbProducts.length > 0) {
          setProducts(
            dbProducts.map((p) => normalizeProductRecord(p, mergedCategories, {}, dbCatMap))
          );
          setDataSource('supabase');
          setLoading(false);
          return;
        }
      }

      setProducts(
        STARTER_CATALOG_PRODUCTS.map((p) =>
          normalizeProductRecord(p, mergedCategories, priceOverrides)
        )
      );
      setDataSource(isSupabaseConfigured ? 'supabase-empty-starter' : 'catalog-template');
    } catch (err) {
      setError(err?.message || 'Unable to load decoration catalogue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.is_active !== false),
    [categories]
  );

  const availableProducts = useMemo(
    () => products.filter((p) => p.is_available !== false),
    [products]
  );

  const getProductsByFilter = useCallback(
    (categorySlug, subcategorySlug = null, includeUnavailable = false) => {
      const pool = includeUnavailable ? products : availableProducts;
      return pool.filter((p) => matchesExactCategoryFilter(p, categorySlug, subcategorySlug));
    },
    [products, availableProducts]
  );

  const getProductByIdOrSlug = useCallback(
    (idOrSlug) =>
      products.find((p) => String(p.id) === String(idOrSlug) || p.slug === idOrSlug) || null,
    [products]
  );

  const searchCatalog = useCallback(
    (query) => {
      const q = String(query || '').trim().toLowerCase();
      if (!q) return { products: [], categories: [] };
      const matchedCategories = activeCategories.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.subcategories.some((s) => s.name.toLowerCase().includes(q))
      );
      const matchedProducts = availableProducts.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category_name.toLowerCase().includes(q) ||
          (p.subcategory_name || '').toLowerCase().includes(q)
      );
      return { products: matchedProducts, categories: matchedCategories };
    },
    [activeCategories, availableProducts]
  );

  /**
   * Surgical classification-only assignment for a single product.
   * Updates React state in-place without reloading or duplicating the catalogue.
   */
  const assignProductSubcategory = async (productId, { categorySlug, subcategorySlug, adminUser = null, changeMode = 'individual' }) => {
    const product = products.find((p) => String(p.id) === String(productId));
    if (!product) return { data: null, audit: null, error: 'Product not found in catalogue.' };

    const res = await saveProductClassification({
      product,
      categorySlug,
      subcategorySlug,
      adminUser,
      changeMode: product.isAssigned ? 'correction' : changeMode,
      categories,
    });

    if (!res.error && res.data) {
      setProducts((prev) =>
        prev.map((p) => {
          if (String(p.id) !== String(productId)) return p;
          const nextCat = getCategoryBySlug(res.data.category_slug, categories);
          const nextSub = getSubcategoryByComposite(
            res.data.category_slug,
            res.data.subcategory_slug,
            categories
          );
          return {
            ...p,
            raw_category_slug: res.data.category_slug,
            raw_subcategory_slug: res.data.subcategory_slug,
            category_slug: res.data.category_slug,
            category_name: nextCat?.name || res.data.category_name,
            subcategory_slug: res.data.subcategory_slug,
            subcategory_name: nextSub?.name || res.data.subcategory_name,
            updated_at: res.data.updated_at,
            isAssigned: true,
            needsSubcategoryAssignment: false,
          };
        })
      );
    }

    return res;
  };

  /**
   * Safe bulk assignment for admin-selected products.
   * Reports succeeded and failed items separately; updates only succeeded records in state.
   */
  const bulkAssignProductSubcategories = async ({
    productIds,
    categorySlug,
    subcategorySlug,
    adminUser = null,
  }) => {
    const targetProducts = products.filter((p) => productIds.includes(p.id));
    const result = await bulkSaveProductClassifications({
      products: targetProducts,
      categorySlug,
      subcategorySlug,
      adminUser,
      categories,
    });

    if (result.succeeded.length > 0) {
      const updatedMap = new Map(result.succeeded.map((s) => [String(s.productId), s.data]));
      const nextCat = getCategoryBySlug(categorySlug, categories);
      const nextSub = getSubcategoryByComposite(categorySlug, subcategorySlug, categories);

      setProducts((prev) =>
        prev.map((p) => {
          const saved = updatedMap.get(String(p.id));
          if (!saved) return p;
          return {
            ...p,
            raw_category_slug: saved.category_slug,
            raw_subcategory_slug: saved.subcategory_slug,
            category_slug: saved.category_slug,
            category_name: nextCat?.name || saved.category_name,
            subcategory_slug: saved.subcategory_slug,
            subcategory_name: nextSub?.name || saved.subcategory_name,
            updated_at: saved.updated_at,
            isAssigned: true,
            needsSubcategoryAssignment: false,
          };
        })
      );
    }

    return result;
  };

  const addProduct = async (productPayload) => {
    const targetSlug = String(productPayload.category_slug || '').trim().toLowerCase();
    // Resolve matching DB category_id (supports both canonical slugs and legacy DB slugs like 'birthday-decoration')
    const matchedDbCat =
      dbCategories.find((c) => String(c.slug || '').toLowerCase() === targetSlug) ||
      dbCategories.find((c) => {
        const mapped = LEGACY_CATEGORY_SLUG_MAP[String(c.slug || '').toLowerCase()];
        return mapped?.categorySlug === targetSlug;
      }) ||
      null;

    const cleanPayload = {
      ...(matchedDbCat?.id ? { category_id: matchedDbCat.id } : {}),
      name: productPayload.name.trim(),
      slug:
        productPayload.slug?.trim() ||
        `${slugifyLabel(productPayload.name)}-${Math.random().toString(36).slice(2, 6)}`,
      category_slug: productPayload.category_slug,
      subcategory_slug: productPayload.subcategory_slug || null,
      description: productPayload.description || '',
      price: Number(productPayload.price) > 0 ? Number(productPayload.price) : 0,
      image_url: productPayload.image_url || '/images/hero-royal-celebration.jpg',
      gallery_urls: Array.isArray(productPayload.gallery_urls)
        ? productPayload.gallery_urls
        : [productPayload.image_url || '/images/hero-royal-celebration.jpg'],
      inclusions: Array.isArray(productPayload.inclusions) ? productPayload.inclusions : [],
      customizations: Array.isArray(productPayload.customizations)
        ? productPayload.customizations
        : [],
      badge: productPayload.badge || '',
      is_bestseller: Boolean(productPayload.is_bestseller),
      is_new_arrival: Boolean(productPayload.is_new_arrival),
      is_available: productPayload.is_available !== false,
    };

    if (!isSupabaseConfigured || !supabase) {
      return {
        data: null,
        error: new Error('Supabase is not configured. Connect Supabase in .env to save products.'),
      };
    }

    let { data, error: insertErr } = await supabase
      .from('products')
      .insert(cleanPayload)
      .select()
      .single();

    // Resilient fallback if pre-existing DB lacks optional columns (e.g. gallery_urls/inclusions)
    if (insertErr && (insertErr.code === '42703' || /column .* does not exist/i.test(insertErr.message || ''))) {
      const corePayload = {
        ...(matchedDbCat?.id ? { category_id: matchedDbCat.id } : {}),
        name: cleanPayload.name,
        slug: cleanPayload.slug,
        category_slug: cleanPayload.category_slug,
        subcategory_slug: cleanPayload.subcategory_slug,
        description: cleanPayload.description,
        price: cleanPayload.price,
        image_url: cleanPayload.image_url,
        is_available: cleanPayload.is_available,
      };
      const retry = await supabase.from('products').insert(corePayload).select().single();
      data = retry.data;
      insertErr = retry.error;
    }

    if (!insertErr && data) {
      const dbCatMap = new Map(dbCategories.map((c) => [String(c.id), c]));
      const normalized = normalizeProductRecord(data, categories, {}, dbCatMap);
      setProducts((prev) => [normalized, ...prev]);
      setDataSource('supabase');
      return { data: normalized, error: null };
    }
    return { data: null, error: insertErr };
  };

  const updateProduct = async (productId, updates) => {
    const numericPrice =
      updates.price !== undefined
        ? Math.max(0, Math.round(Number(updates.price) || 0))
        : undefined;

    if (!isUuid(productId)) {
      const nextOverrides = {
        ...readLocalPriceOverrides(),
        ...(numericPrice !== undefined ? { [String(productId)]: numericPrice } : {}),
      };
      writeLocalPriceOverrides(nextOverrides);
      if (isSupabaseConfigured && supabase && numericPrice !== undefined) {
        await supabase
          .from('site_settings')
          .upsert({ key: 'product_price_overrides', value: nextOverrides }, { onConflict: 'key' });
      }
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId
            ? normalizeProductRecord(
                { ...p, ...updates, ...(numericPrice !== undefined ? { price: numericPrice } : {}) },
                categories
              )
            : p
        )
      );
      return { data: true, error: null };
    }

    if (!isSupabaseConfigured || !supabase) {
      return {
        data: null,
        error: new Error('Supabase is not configured. Connect Supabase in .env to update products.'),
      };
    }

    const cleanUpdates = {
      name: updates.name?.trim(),
      category_slug: updates.category_slug,
      subcategory_slug: updates.subcategory_slug !== undefined ? updates.subcategory_slug || null : undefined,
      description: updates.description,
      price: numericPrice,
      image_url: updates.image_url,
      gallery_urls: updates.gallery_urls,
      inclusions: updates.inclusions,
      customizations: updates.customizations,
      badge: updates.badge,
      is_bestseller: updates.is_bestseller,
      is_new_arrival: updates.is_new_arrival,
      is_available: updates.is_available,
    };

    Object.keys(cleanUpdates).forEach((k) => {
      if (cleanUpdates[k] === undefined) delete cleanUpdates[k];
    });

    const { data, error: updateErr } = await supabase
      .from('products')
      .update(cleanUpdates)
      .eq('id', productId)
      .select()
      .single();

    if (!updateErr && data) {
      const dbCatMap = new Map(dbCategories.map((c) => [String(c.id), c]));
      const normalized = normalizeProductRecord(data, categories, {}, dbCatMap);
      setProducts((prev) => prev.map((p) => (p.id === productId ? normalized : p)));
      return { data: normalized, error: null };
    }
    return { data: null, error: updateErr };
  };

  const setProductPrice = async (productId, nextPrice) => {
    const cleanPrice = Math.max(0, Math.round(Number(nextPrice) || 0));
    return updateProduct(productId, { price: cleanPrice });
  };

  const bulkSetProductPrices = async (entries) => {
    const nextOverrides = { ...readLocalPriceOverrides() };
    const supabaseUpdates = [];
    const priceMap = new Map();

    for (const { id, price } of entries) {
      const cleanPrice = Math.max(0, Math.round(Number(price) || 0));
      priceMap.set(String(id), cleanPrice);
      if (isUuid(id) && isSupabaseConfigured && supabase) {
        supabaseUpdates.push(supabase.from('products').update({ price: cleanPrice }).eq('id', id));
      } else {
        nextOverrides[String(id)] = cleanPrice;
      }
    }

    writeLocalPriceOverrides(nextOverrides);

    if (isSupabaseConfigured && supabase) {
      if (supabaseUpdates.length > 0) {
        const results = await Promise.all(supabaseUpdates);
        const failed = results.find((r) => r.error);
        if (failed?.error) return { error: failed.error };
      }
      if (Object.keys(nextOverrides).length > 0) {
        await supabase
          .from('site_settings')
          .upsert({ key: 'product_price_overrides', value: nextOverrides }, { onConflict: 'key' });
      }
    }

    setProducts((prev) =>
      prev.map((p) =>
        priceMap.has(String(p.id)) ? { ...p, price: priceMap.get(String(p.id)) } : p
      )
    );
    return { error: null };
  };

  const seedStarterProductsToSupabase = async () => {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase is not configured.' };
    }
    const rows = products.map((p) => ({
      name: p.name,
      slug: p.slug,
      category_slug: p.category_slug,
      subcategory_slug: p.subcategory_slug || null,
      description: p.description || '',
      price: Number(p.price) > 0 ? Number(p.price) : 0,
      image_url: p.raw_image_url || p.image_url,
      gallery_urls: p.gallery_urls || [p.image_url],
      inclusions: p.inclusions || [],
      customizations: p.customizations || [],
      badge: p.badge || '',
      is_bestseller: Boolean(p.is_bestseller),
      is_new_arrival: Boolean(p.is_new_arrival),
      is_available: p.is_available !== false,
    }));

    const { error: seedErr } = await supabase
      .from('products')
      .upsert(rows, { onConflict: 'slug' });
    if (seedErr) return { ok: false, error: seedErr.message };
    await loadCatalog();
    return { ok: true };
  };

  const deleteProduct = async (productId) => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: new Error('Supabase is not configured.') };
    }
    const { error: delErr } = await supabase.from('products').delete().eq('id', productId);
    if (!delErr) {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
    }
    return { error: delErr };
  };

  const assignedProducts = useMemo(() => products.filter((p) => p.isAssigned), [products]);
  const unassignedProducts = useMemo(
    () => products.filter((p) => p.needsSubcategoryAssignment),
    [products]
  );

  return (
    <ProductContext.Provider
      value={{
        categories,
        dbCategories,
        activeCategories,
        products,
        availableProducts,
        assignedProducts,
        unassignedProducts,
        loading,
        dataSource,
        error,
        reloadCatalog: loadCatalog,
        getProductsByFilter,
        getProductByIdOrSlug,
        searchCatalog,
        assignProductSubcategory,
        bulkAssignProductSubcategories,
        addProduct,
        updateProduct,
        setProductPrice,
        bulkSetProductPrices,
        seedStarterProductsToSupabase,
        deleteProduct,
        uploadDecorImage,
      }}
    >
      {children}
    </ProductContext.Provider>
  );
}

export function useProducts() {
  const ctx = useContext(ProductContext);
  if (!ctx) throw new Error('useProducts must be used inside ProductProvider');
  return ctx;
}
