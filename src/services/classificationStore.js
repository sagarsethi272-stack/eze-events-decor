import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import {
  MAIN_CATEGORIES,
  isValidCategorySubcategoryPair,
  getCategoryBySlug,
  getSubcategoryByComposite,
} from '../data/occasionCatalog';

/**
 * Resolves a display-safe URL for legacy product images WITHOUT mutating the database value.
 * Handles bare Unsplash photo IDs (e.g., "photo-1530103862676-de8c9debad1d"),
 * full https:// URLs, and relative /images/... paths cleanly.
 */
export function resolveProductDisplayImage(rawImageUrl, fallbackUrl = '/images/hero-royal-celebration.jpg') {
  const raw = String(rawImageUrl || '').trim();
  if (!raw) return fallbackUrl;
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('data:')) {
    return raw;
  }
  if (raw.startsWith('photo-')) {
    return `https://images.unsplash.com/${raw}?auto=format&fit=crop&w=640&q=80`;
  }
  if (raw.startsWith('/')) {
    return raw;
  }
  return `/${raw}`;
}

/**
 * Surgical classification-only UPDATE on public.products.
 * SAFETY GUARANTEES:
 * - Validates exact (category_slug, subcategory_slug) relationship against the 20 canonical categories.
 * - Updates ONLY `category_slug` and `subcategory_slug` on the existing Supabase product row.
 * - NEVER touches name, price, image_url, description, is_available, legacy_id, or deletes/recreates rows.
 * - Records an admin-only audit entry in `product_classification_audit` when the table is present.
 */
export async function saveProductClassification({
  product,
  categorySlug,
  subcategorySlug,
  adminUser = null,
  changeMode = 'individual',
  categories = MAIN_CATEGORIES,
}) {
  if (!product?.id) {
    return { data: null, audit: null, error: 'Missing product record ID.' };
  }

  const cleanCat = String(categorySlug || '').trim().toLowerCase();
  const cleanSub = String(subcategorySlug || '').trim().toLowerCase();

  if (!cleanCat || !cleanSub) {
    return {
      data: null,
      audit: null,
      error: 'Both a main category and an exact subcategory must be selected.',
    };
  }

  if (!isValidCategorySubcategoryPair(cleanCat, cleanSub, categories)) {
    return {
      data: null,
      audit: null,
      error: `Invalid classification: "${cleanSub}" does not belong to "${cleanCat}".`,
    };
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      data: null,
      audit: null,
      error: 'Supabase is not configured. Connect Supabase to save product classifications.',
    };
  }

  // Verify exact classification-only update — zero edits to price, image_url, name, or description
  const { data: updatedRow, error: updateErr } = await supabase
    .from('products')
    .update({
      category_slug: cleanCat,
      subcategory_slug: cleanSub,
    })
    .eq('id', product.id)
    .select('id, category_id, category_slug, subcategory_slug, updated_at')
    .single();

  if (updateErr || !updatedRow) {
    return {
      data: null,
      audit: null,
      error:
        updateErr?.message ||
        'Permission denied or database error while saving classification. Verify you are signed in as an active admin.',
    };
  }

  // Record audit history cleanly (if audit table exists in Supabase)
  const auditRecord = {
    product_id: product.id,
    product_name: product.name || '',
    previous_category_id: product.db_category_id || product.category_id || null,
    previous_category_slug:
      product.raw_category_slug || product.db_category_slug || product.category_slug || '',
    previous_subcategory_slug: product.raw_subcategory_slug || null,
    new_category_slug: cleanCat,
    new_subcategory_slug: cleanSub,
    admin_user_id: adminUser?.id || null,
    admin_email: adminUser?.email || '',
    change_mode: changeMode,
  };

  let savedAudit = { ...auditRecord, id: `session-${Date.now()}`, changed_at: new Date().toISOString() };

  try {
    const { data: auditRow, error: auditErr } = await supabase
      .from('product_classification_audit')
      .insert(auditRecord)
      .select()
      .single();
    if (!auditErr && auditRow) {
      savedAudit = auditRow;
    }
  } catch {
    // Non-fatal if audit table has not been applied in SQL Editor yet
  }

  const catObj = getCategoryBySlug(cleanCat, categories);
  const subObj = getSubcategoryByComposite(cleanCat, cleanSub, categories);

  return {
    data: {
      ...updatedRow,
      category_name: catObj?.name || cleanCat,
      subcategory_name: subObj?.name || cleanSub,
    },
    audit: savedAudit,
    error: null,
  };
}

/**
 * Bulk classification helper — saves each selected product individually and reports
 * succeeded and failed products separately (never removes failed records from queue).
 */
export async function bulkSaveProductClassifications({
  products,
  categorySlug,
  subcategorySlug,
  adminUser = null,
  categories = MAIN_CATEGORIES,
}) {
  const succeeded = [];
  const failed = [];
  const audits = [];

  for (const product of products) {
    const res = await saveProductClassification({
      product,
      categorySlug,
      subcategorySlug,
      adminUser,
      changeMode: product.isAssigned ? 'correction' : 'bulk',
      categories,
    });

    if (res.error || !res.data) {
      failed.push({
        productId: product.id,
        productName: product.name,
        error: res.error || 'Unknown save error',
      });
    } else {
      succeeded.push({
        productId: product.id,
        productName: product.name,
        data: res.data,
      });
      if (res.audit) audits.push(res.audit);
    }
  }

  return { succeeded, failed, audits };
}

export async function fetchClassificationAuditHistory(limit = 40) {
  if (!isSupabaseConfigured || !supabase) return [];
  try {
    const { data, error } = await supabase
      .from('product_classification_audit')
      .select('*')
      .order('changed_at', { ascending: false })
      .limit(limit);
    if (error || !Array.isArray(data)) return [];
    return data;
  } catch {
    return [];
  }
}
