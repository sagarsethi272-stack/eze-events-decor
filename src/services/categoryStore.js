import { supabase, isSupabaseConfigured, STORAGE_BUCKET } from '../lib/supabaseClient';
import { MAIN_CATEGORIES, slugifyLabel, makeSubcategoryKey } from '../data/occasionCatalog';

/**
 * Reconciles Supabase categories & subcategories with the canonical 20-category catalogue.
 * Guarantees exactly 20 canonical main categories (no duplicates, no missing categories)
 * while respecting Admin edits stored in Supabase.
 */
export async function fetchCategoriesWithSubcategories() {
  if (!isSupabaseConfigured || !supabase) {
    return MAIN_CATEGORIES;
  }

  try {
    const [{ data: dbCategories, error: catErr }, { data: dbSubs, error: subErr }] = await Promise.all([
      supabase.from('categories').select('*').order('sort_order', { ascending: true }),
      supabase.from('subcategories').select('*').order('sort_order', { ascending: true }),
    ]);

    if (catErr || !dbCategories || dbCategories.length === 0) {
      return MAIN_CATEGORIES;
    }

    const dbBySlug = new Map();
    dbCategories.forEach((row) => {
      if (row?.slug) dbBySlug.set(row.slug.toLowerCase(), row);
    });

    const subsByCatId = new Map();
    if (!subErr && Array.isArray(dbSubs)) {
      dbSubs.forEach((s) => {
        const list = subsByCatId.get(s.category_id) || [];
        list.push(s);
        subsByCatId.set(s.category_id, list);
      });
    }

    // Reconcile canonical 20 categories first
    const reconciled = MAIN_CATEGORIES.map((canon) => {
      const dbRow = dbBySlug.get(canon.slug);
      if (!dbRow) return canon;

      const dbSubRows = subsByCatId.get(dbRow.id) || [];
      const mergedSubsMap = new Map();

      canon.subcategories.forEach((sub) => {
        mergedSubsMap.set(sub.slug, { ...sub });
      });

      dbSubRows.forEach((subRow) => {
        const sSlug = slugifyLabel(subRow.slug || subRow.name);
        mergedSubsMap.set(sSlug, {
          id: subRow.id,
          category_id: dbRow.id,
          compositeKey: makeSubcategoryKey(canon.slug, sSlug),
          categorySlug: canon.slug,
          name: subRow.name,
          slug: sSlug,
          description: subRow.description || '',
          image_url: subRow.image_url || dbRow.image_url || canon.image_url,
          sort_order: subRow.sort_order ?? 99,
          is_active: subRow.is_active !== false,
        });
      });

      return {
        ...canon,
        id: dbRow.id,
        name: dbRow.name || canon.name,
        description: dbRow.description || canon.description,
        image_url: dbRow.image_url || canon.image_url,
        occasionGroup: dbRow.occasion_group || canon.occasionGroup,
        sort_order: dbRow.sort_order ?? canon.sort_order,
        is_active: dbRow.is_active !== false,
        isPopular: typeof dbRow.is_popular === 'boolean' ? dbRow.is_popular : canon.isPopular,
        subcategories: Array.from(mergedSubsMap.values()).sort(
          (a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99)
        ),
      };
    });

    return reconciled;
  } catch (err) {
    console.warn('[categoryStore] Falling back to canonical 20 categories:', err?.message);
    return MAIN_CATEGORIES;
  }
}

export async function upsertCategoryInDb(categoryPayload) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.') };
  }

  const slug = slugifyLabel(categoryPayload.slug || categoryPayload.name);
  const payload = {
    name: categoryPayload.name.trim(),
    slug,
    description: categoryPayload.description || '',
    image_url: categoryPayload.image_url || '',
    occasion_group: categoryPayload.occasionGroup || 'Special Celebrations',
    sort_order: Number(categoryPayload.sort_order) || 1,
    is_active: categoryPayload.is_active !== false,
    is_popular: Boolean(categoryPayload.isPopular),
  };

  return supabase
    .from('categories')
    .upsert(payload, { onConflict: 'slug' })
    .select()
    .single();
}

export async function upsertSubcategoryInDb(categoryId, subcategoryPayload) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: new Error('Supabase is not configured.') };
  }

  const slug = slugifyLabel(subcategoryPayload.slug || subcategoryPayload.name);
  const payload = {
    category_id: categoryId,
    name: subcategoryPayload.name.trim(),
    slug,
    description: subcategoryPayload.description || '',
    image_url: subcategoryPayload.image_url || '',
    sort_order: Number(subcategoryPayload.sort_order) || 1,
    is_active: subcategoryPayload.is_active !== false,
  };

  return supabase
    .from('subcategories')
    .upsert(payload, { onConflict: 'category_id,slug' })
    .select()
    .single();
}

export async function syncAll20CategoriesToSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  for (const cat of MAIN_CATEGORIES) {
    const { data: savedCat, error: catErr } = await upsertCategoryInDb(cat);
    if (catErr) return { ok: false, error: catErr.message };

    if (savedCat?.id && Array.isArray(cat.subcategories)) {
      const subRows = cat.subcategories.map((sub, idx) => ({
        category_id: savedCat.id,
        name: sub.name,
        slug: sub.slug,
        image_url: sub.image_url || cat.image_url,
        sort_order: idx + 1,
        is_active: true,
      }));
      const { error: subErr } = await supabase
        .from('subcategories')
        .upsert(subRows, { onConflict: 'category_id,slug' });
      if (subErr) return { ok: false, error: subErr.message };
    }
  }

  return { ok: true };
}

export async function uploadDecorImage(file, folder = 'products') {
  if (!isSupabaseConfigured || !supabase) {
    return { url: null, error: new Error('Supabase Storage is not configured.') };
  }
  if (!file) {
    return { url: null, error: new Error('No file selected.') };
  }

  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const safeName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(safeName, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    return { url: null, error: uploadError };
  }

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(safeName);
  return { url: data?.publicUrl || null, error: null };
}
