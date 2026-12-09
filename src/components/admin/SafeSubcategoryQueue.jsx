import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  History,
  Layers,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  X,
  RefreshCw,
} from 'lucide-react';
import { useProducts } from '../../context/ProductContext';
import { useAuth } from '../../context/AuthContext';
import { formatPriceINR, formatIndianDate } from '../../config/businessConfig';
import { getCategoryBySlug, getSubcategoryByComposite } from '../../data/occasionCatalog';
import { fetchClassificationAuditHistory } from '../../services/classificationStore';

const PAGE_SIZE = 20;

export default function SafeSubcategoryQueue() {
  const {
    categories,
    dbCategories,
    products,
    assignedProducts,
    unassignedProducts,
    loading,
    reloadCatalog,
    assignProductSubcategory,
    bulkAssignProductSubcategories,
  } = useProducts();
  const { user, profile } = useAuth();

  // Filters, search, sort & pagination
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('unassigned'); // 'unassigned' | 'assigned' | 'all'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all'); // 'all' | 'available' | 'hidden'
  const [sortBy, setSortBy] = useState('name-asc'); // 'name-asc' | 'name-desc' | 'newest' | 'oldest'
  const [page, setPage] = useState(1);

  // Per-row draft selections: { [productId]: { categorySlug, subcategorySlug } }
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState('');
  const [rowStatus, setRowStatus] = useState({}); // { [productId]: { type: 'ok'|'error', text } }
  const [copiedId, setCopiedId] = useState('');

  // Correction confirmation modal (so existing assignments are NEVER silently overwritten)
  const [correctionConfirm, setCorrectionConfirm] = useState(null);

  // Optional visual bulk selection (never auto-selects all 178)
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkCategorySlug, setBulkCategorySlug] = useState(categories[0]?.slug || '');
  const [bulkSubcategorySlug, setBulkSubcategorySlug] = useState('');
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkReport, setBulkReport] = useState(null);

  // Live session counters & Audit History
  const [sessionAssignedCount, setSessionAssignedCount] = useState(0);
  const [sessionErrorCount, setSessionErrorCount] = useState(0);
  const [showAudit, setShowAudit] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);

  useEffect(() => {
    fetchClassificationAuditHistory(40).then(setAuditLogs);
  }, []);

  // Build filter dropdown options combining real DB categories + canonical 20 categories
  const filterCategoryOptions = useMemo(() => {
    const dbOpts = (dbCategories || []).map((c) => ({
      value: `db:${c.slug}`,
      label: `DB: ${c.name} (${c.slug})`,
    }));
    const canonOpts = categories.map((c) => ({
      value: `canon:${c.slug}`,
      label: `Storefront: ${c.name}`,
    }));
    return { dbOpts, canonOpts };
  }, [dbCategories, categories]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = products.filter((p) => {
      if (statusFilter === 'unassigned' && !p.needsSubcategoryAssignment) return false;
      if (statusFilter === 'assigned' && !p.isAssigned) return false;

      if (availabilityFilter === 'available' && !p.is_available) return false;
      if (availabilityFilter === 'hidden' && p.is_available) return false;

      if (categoryFilter !== 'all') {
        if (categoryFilter.startsWith('db:')) {
          const slug = categoryFilter.slice(3);
          if (p.db_category_slug !== slug) return false;
        } else if (categoryFilter.startsWith('canon:')) {
          const slug = categoryFilter.slice(6);
          if (p.category_slug !== slug) return false;
        }
      }

      if (q) {
        const matchesName = String(p.name || '').toLowerCase().includes(q);
        const matchesId = String(p.id || '').toLowerCase().includes(q);
        const matchesDbCat = String(p.db_category_name || '').toLowerCase().includes(q);
        if (!matchesName && !matchesId && !matchesDbCat) return false;
      }

      return true;
    });

    const sorted = [...list];
    if (sortBy === 'name-asc') {
      sorted.sort((a, b) => String(a.name).localeCompare(String(b.name)));
    } else if (sortBy === 'name-desc') {
      sorted.sort((a, b) => String(b.name).localeCompare(String(a.name)));
    } else if (sortBy === 'newest') {
      sorted.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
    } else if (sortBy === 'oldest') {
      sorted.sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || '')));
    }
    return sorted;
  }, [products, search, statusFilter, categoryFilter, availabilityFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, categoryFilter, availabilityFilter, sortBy]);

  const getRowDraft = (prod) => {
    if (drafts[prod.id]) return drafts[prod.id];
    const defaultCat =
      (prod.category_slug && getCategoryBySlug(prod.category_slug, categories)?.slug) ||
      categories[0]?.slug ||
      '';
    return {
      categorySlug: defaultCat,
      // Deliberate selection required for unassigned items; show saved value for assigned items
      subcategorySlug: prod.isAssigned ? prod.subcategory_slug || '' : '',
    };
  };

  const setRowCategory = (prod, nextCatSlug) => {
    setDrafts((prev) => ({
      ...prev,
      [prod.id]: {
        categorySlug: nextCatSlug,
        subcategorySlug: '', // Reset subcategory strictly when parent changes
      },
    }));
    setRowStatus((prev) => ({ ...prev, [prod.id]: undefined }));
  };

  const setRowSubcategory = (prod, nextSubSlug) => {
    const current = getRowDraft(prod);
    setDrafts((prev) => ({
      ...prev,
      [prod.id]: {
        categorySlug: current.categorySlug,
        subcategorySlug: nextSubSlug,
      },
    }));
    setRowStatus((prev) => ({ ...prev, [prod.id]: undefined }));
  };

  const executeSingleSave = async (prod, categorySlug, subcategorySlug) => {
    setSavingId(prod.id);
    setRowStatus((prev) => ({ ...prev, [prod.id]: undefined }));

    const res = await assignProductSubcategory(prod.id, {
      categorySlug,
      subcategorySlug,
      adminUser: { id: user?.id, email: profile?.email || user?.email || '' },
      changeMode: prod.isAssigned ? 'correction' : 'individual',
    });

    if (res.error) {
      setSessionErrorCount((c) => c + 1);
      setRowStatus((prev) => ({
        ...prev,
        [prod.id]: { type: 'error', text: res.error },
      }));
    } else {
      setSessionAssignedCount((c) => c + 1);
      setSelectedIds((prev) => prev.filter((id) => id !== prod.id));
      if (res.audit) {
        setAuditLogs((prev) => [res.audit, ...prev].slice(0, 50));
      }
      setRowStatus((prev) => ({
        ...prev,
        [prod.id]: {
          type: 'ok',
          text: `Saved: ${res.data.category_name} → ${res.data.subcategory_name}`,
        },
      }));
      // Clear draft so if viewed in Assigned mode it reflects saved DB state
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[prod.id];
        return next;
      });
    }
    setSavingId('');
  };

  const handleSaveRowClick = (prod) => {
    const draft = getRowDraft(prod);
    if (!draft.categorySlug || !draft.subcategorySlug) {
      setRowStatus((prev) => ({
        ...prev,
        [prod.id]: { type: 'error', text: 'Select both a main category and exact subcategory first.' },
      }));
      return;
    }

    // Never silently overwrite an existing assignment — confirm correction first!
    if (prod.isAssigned) {
      if (
        prod.category_slug === draft.categorySlug &&
        prod.subcategory_slug === draft.subcategorySlug
      ) {
        setRowStatus((prev) => ({
          ...prev,
          [prod.id]: { type: 'ok', text: 'Already assigned to this exact category & subcategory.' },
        }));
        return;
      }
      setCorrectionConfirm({
        prod,
        categorySlug: draft.categorySlug,
        subcategorySlug: draft.subcategorySlug,
      });
      return;
    }

    executeSingleSave(prod, draft.categorySlug, draft.subcategorySlug);
  };

  const toggleSelectId = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectCurrentPage = () => {
    const pageIds = pageProducts.map((p) => p.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const selectedProductsList = useMemo(
    () => products.filter((p) => selectedIds.includes(p.id)),
    [products, selectedIds]
  );

  const bulkCatObj = getCategoryBySlug(bulkCategorySlug, categories);
  const bulkSubObj = getSubcategoryByComposite(bulkCategorySlug, bulkSubcategorySlug, categories);

  const handleConfirmBulkAssign = async () => {
    if (!bulkCategorySlug || !bulkSubcategorySlug || selectedIds.length === 0) return;
    setBulkSaving(true);
    setBulkReport(null);

    const result = await bulkAssignProductSubcategories({
      productIds: selectedIds,
      categorySlug: bulkCategorySlug,
      subcategorySlug: bulkSubcategorySlug,
      adminUser: { id: user?.id, email: profile?.email || user?.email || '' },
    });

    setSessionAssignedCount((c) => c + result.succeeded.length);
    setSessionErrorCount((c) => c + result.failed.length);
    if (result.audits.length > 0) {
      setAuditLogs((prev) => [...result.audits, ...prev].slice(0, 50));
    }

    // Keep ONLY failed items selected so admin can inspect/retry them; remove succeeded ones
    const failedIds = result.failed.map((f) => f.productId);
    setSelectedIds(failedIds);

    setBulkReport({
      succeededCount: result.succeeded.length,
      failed: result.failed,
      targetLabel: `${bulkCatObj?.name || bulkCategorySlug} → ${bulkSubObj?.name || bulkSubcategorySlug}`,
    });

    setBulkSaving(false);
    setBulkConfirmOpen(false);
  };

  const handleCopyId = (id) => {
    navigator.clipboard?.writeText(String(id));
    setCopiedId(id);
    setTimeout(() => setCopiedId(''), 1600);
  };

  const completionPct =
    products.length > 0 ? Math.round((assignedProducts.length / products.length) * 100) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Executive Header & Safety Banner */}
      <div
        className="exec-surface"
        style={{
          background: 'linear-gradient(135deg, #fffaf5 0%, #f8f0ff 100%)',
          borderColor: 'rgba(124, 58, 237, 0.2)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
          }}
        >
          <div>
            <span className="section-eyebrow" style={{ marginBottom: 4 }}>
              <ShieldCheck size={13} />
              Data-Safe Classification Workbench
            </span>
            <h1 style={{ margin: 0, fontSize: '1.5rem' }}>
              Safe Subcategory Assignment Queue ({unassignedProducts.length} Unassigned)
            </h1>
            <p style={{ margin: '6px 0 0', fontSize: '0.86rem', color: 'var(--eze-muted)', maxWidth: 740 }}>
              Assign each existing Supabase product to its exact main category and parent-scoped{' '}
              <code>subcategory_slug</code>. Existing product IDs, prices, images, descriptions, and
              availability are strictly preserved — zero auto-guessing, zero deletions, zero duplicates.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowAudit((v) => !v)}
            >
              <History size={15} />
              {showAudit ? 'Hide Audit Log' : `Audit History (${auditLogs.length})`}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={reloadCatalog}
              disabled={loading}
            >
              <RefreshCw size={15} />
              Refresh DB
            </button>
          </div>
        </div>

        {/* Live Progress Bar */}
        <div style={{ marginTop: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700 }}>
            <span>Catalogue Classification Progress</span>
            <span style={{ color: 'var(--eze-pink-dark)' }}>
              {assignedProducts.length} of {products.length} assigned ({completionPct}%)
            </span>
          </div>
          <div className="exec-progress-track">
            <div className="exec-progress-fill" style={{ width: `${completionPct}%` }} />
          </div>
        </div>
      </div>

      {/* 5 Live Queue Statistics Cards (All from actual Supabase data) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
          gap: 14,
        }}
      >
        <div className="exec-kpi-card" style={{ padding: '16px 18px', '--kpi-accent': '#4C1D95' }}>
          <div className="exec-kpi-label">Total Products</div>
          <div className="exec-kpi-value" style={{ marginTop: 6 }}>{products.length}</div>
          <div className="exec-kpi-foot">Live Supabase rows</div>
        </div>
        <div className="exec-kpi-card" style={{ padding: '16px 18px', '--kpi-accent': '#F59E0B' }}>
          <div className="exec-kpi-label">Unassigned</div>
          <div className="exec-kpi-value" style={{ marginTop: 6, color: '#B45309' }}>
            {unassignedProducts.length}
          </div>
          <div className="exec-kpi-foot">Missing subcategory_slug</div>
        </div>
        <div className="exec-kpi-card" style={{ padding: '16px 18px', '--kpi-accent': '#16A34A' }}>
          <div className="exec-kpi-label">Assigned</div>
          <div className="exec-kpi-value" style={{ marginTop: 6, color: '#15803D' }}>
            {assignedProducts.length}
          </div>
          <div className="exec-kpi-foot">Exact subcategory saved</div>
        </div>
        <div className="exec-kpi-card" style={{ padding: '16px 18px', '--kpi-accent': '#E11D74' }}>
          <div className="exec-kpi-label">Session Saved</div>
          <div className="exec-kpi-value" style={{ marginTop: 6, color: '#BE125D' }}>
            {sessionAssignedCount}
          </div>
          <div className="exec-kpi-foot">Assigned in this session</div>
        </div>
        <div className="exec-kpi-card" style={{ padding: '16px 18px', '--kpi-accent': '#DC2626' }}>
          <div className="exec-kpi-label">Save Errors</div>
          <div className="exec-kpi-value" style={{ marginTop: 6, color: sessionErrorCount ? '#DC2626' : '#5B4F6E' }}>
            {sessionErrorCount}
          </div>
          <div className="exec-kpi-foot">Retained safely in queue</div>
        </div>
      </div>

      {/* Audit History Drawer */}
      {showAudit && (
        <div className="exec-surface">
          <div className="exec-surface__head">
            <h2 className="exec-surface__title">Classification Audit History (Admin Only)</h2>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAudit(false)}>
              Close
            </button>
          </div>
          {auditLogs.length === 0 ? (
            <p style={{ color: 'var(--eze-muted)', fontSize: '0.88rem' }}>
              No classification changes logged yet. Every individual save, bulk assignment, and
              correction is recorded here with previous &amp; new slugs, admin ID, and timestamp.
            </p>
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Previous Classification</th>
                    <th>New Classification</th>
                    <th>Mode</th>
                    <th>Admin &amp; Time</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td>
                        <strong>{log.product_name || 'Product'}</strong>
                        <div style={{ fontSize: '0.72rem', color: 'var(--eze-muted)', fontFamily: 'monospace' }}>
                          {String(log.product_id).slice(0, 8)}...
                        </div>
                      </td>
                      <td style={{ fontSize: '0.8rem' }}>
                        {log.previous_category_slug || '—'} → {log.previous_subcategory_slug || 'Unassigned'}
                      </td>
                      <td style={{ fontSize: '0.8rem', fontWeight: 700, color: '#15803d' }}>
                        {log.new_category_slug} → {log.new_subcategory_slug}
                      </td>
                      <td>
                        <span className="status-pill status-pill--completed">{log.change_mode}</span>
                      </td>
                      <td style={{ fontSize: '0.78rem', color: 'var(--eze-muted)' }}>
                        {log.admin_email || String(log.admin_user_id || '').slice(0, 8)}
                        <div>{formatIndianDate(log.changed_at)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Bulk Report Feedback Banner */}
      {bulkReport && (
        <div
          className="exec-surface"
          style={{
            padding: 16,
            background: bulkReport.failed.length > 0 ? '#fffbeb' : '#f0fdf4',
            borderColor: bulkReport.failed.length > 0 ? '#f59e0b' : '#86efac',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
            <div>
              <strong style={{ color: '#166534', display: 'block', fontSize: '0.94rem' }}>
                Bulk Assignment Complete: {bulkReport.succeededCount} succeeded → {bulkReport.targetLabel}
              </strong>
              {bulkReport.failed.length > 0 && (
                <div style={{ marginTop: 8, color: '#b91c1c', fontSize: '0.84rem' }}>
                  <strong>{bulkReport.failed.length} record(s) failed and remain in the queue:</strong>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                    {bulkReport.failed.map((f) => (
                      <li key={f.productId}>
                        <strong>{f.productName}</strong> ({String(f.productId).slice(0, 8)}): {f.error}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setBulkReport(null)}
              style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Search, Filter & Sort Toolbar */}
      <div className="exec-surface" style={{ padding: 18 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(220px, 1.4fr) repeat(4, minmax(145px, 1fr))',
            gap: 10,
            alignItems: 'center',
          }}
          className="queue-filter-bar"
        >
          <div className="header-search__box" style={{ padding: '7px 12px' }}>
            <Search size={15} color="#9333EA" />
            <input
              className="header-search__input"
              placeholder="Search product name or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="form-select"
            style={{ padding: '9px 10px', fontSize: '0.84rem' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter assignment status"
          >
            <option value="unassigned">Unassigned Only ({unassignedProducts.length})</option>
            <option value="assigned">Assigned / Correction ({assignedProducts.length})</option>
            <option value="all">All Products ({products.length})</option>
          </select>

          <select
            className="form-select"
            style={{ padding: '9px 10px', fontSize: '0.84rem' }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {filterCategoryOptions.dbOpts.length > 0 && (
              <optgroup label="Existing Database Categories">
                {filterCategoryOptions.dbOpts.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="Storefront 20 Main Categories">
              {filterCategoryOptions.canonOpts.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </optgroup>
          </select>

          <select
            className="form-select"
            style={{ padding: '9px 10px', fontSize: '0.84rem' }}
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            aria-label="Filter availability"
          >
            <option value="all">All Availability</option>
            <option value="available">Available Only</option>
            <option value="hidden">Hidden Only</option>
          </select>

          <select
            className="form-select"
            style={{ padding: '9px 10px', fontSize: '0.84rem' }}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort products"
          >
            <option value="name-asc">Sort: Name (A → Z)</option>
            <option value="name-desc">Sort: Name (Z → A)</option>
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
          </select>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            marginTop: 12,
            paddingTop: 12,
            borderTop: '1px solid var(--eze-border)',
            fontSize: '0.82rem',
            color: 'var(--eze-muted)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, cursor: 'pointer', color: 'var(--eze-charcoal)' }}>
              <input
                type="checkbox"
                checked={
                  pageProducts.length > 0 && pageProducts.every((p) => selectedIds.includes(p.id))
                }
                onChange={toggleSelectCurrentPage}
              />
              Select visible page ({pageProducts.length})
            </label>
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                style={{ border: 'none', background: 'transparent', color: '#dc2626', fontWeight: 700, cursor: 'pointer' }}
              >
                Clear {selectedIds.length} selected
              </button>
            )}
          </div>
          <span>
            Showing <strong>{pageProducts.length}</strong> of <strong>{filteredProducts.length}</strong> matching products (Page {safePage} of {totalPages})
          </span>
        </div>
      </div>

      {/* Optional Visual Bulk Assignment Bar (Shown ONLY when admin selects 1+ products) */}
      {selectedIds.length > 0 && (
        <div
          className="exec-surface"
          style={{
            padding: 16,
            background: 'linear-gradient(135deg, #241436 0%, #5b1854 100%)',
            color: '#fff',
            borderColor: 'rgba(245, 207, 134, 0.4)',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'auto 1fr 1fr auto',
              gap: 12,
              alignItems: 'center',
            }}
            className="queue-bulk-bar"
          >
            <div>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#FDE68A', textTransform: 'uppercase' }}>
                Visual Bulk Action
              </span>
              <div style={{ fontSize: '1.05rem', fontWeight: 800 }}>
                {selectedIds.length} Selected
              </div>
            </div>

            <select
              className="form-select"
              value={bulkCategorySlug}
              onChange={(e) => {
                setBulkCategorySlug(e.target.value);
                setBulkSubcategorySlug('');
              }}
              aria-label="Bulk main category"
            >
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              className="form-select"
              value={bulkSubcategorySlug}
              onChange={(e) => setBulkSubcategorySlug(e.target.value)}
              aria-label="Bulk subcategory"
            >
              <option value="">-- Choose Exact Subcategory --</option>
              {(bulkCatObj?.subcategories || []).map((s) => (
                <option key={s.compositeKey} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="btn-gold-glamour"
              disabled={!bulkCategorySlug || !bulkSubcategorySlug || bulkSaving}
              onClick={() => setBulkConfirmOpen(true)}
            >
              <Layers size={15} />
              Review &amp; Assign ({selectedIds.length})
            </button>
          </div>
        </div>
      )}

      {/* Queue Product Cards List */}
      {loading ? (
        <div className="exec-surface" style={{ textAlign: 'center', padding: 48 }}>
          <p style={{ color: 'var(--eze-muted)', fontWeight: 600 }}>
            Loading actual Supabase products...
          </p>
        </div>
      ) : pageProducts.length === 0 ? (
        <div className="exec-surface" style={{ textAlign: 'center', padding: 48 }}>
          <CheckCircle2 size={42} color="#16A34A" style={{ margin: '0 auto 10px' }} />
          <h2 style={{ margin: '0 0 8px' }}>
            {statusFilter === 'unassigned' && unassignedProducts.length === 0
              ? 'All Products Are Safely Classified!'
              : 'No Matching Products for This Filter'}
          </h2>
          <p style={{ color: 'var(--eze-muted)', margin: 0 }}>
            {statusFilter === 'unassigned' && unassignedProducts.length === 0
              ? 'Every product in Supabase now has an exact category and subcategory_slug.'
              : 'Try adjusting your search or filter criteria above.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {pageProducts.map((prod) => {
            const draft = getRowDraft(prod);
            const draftCatObj = getCategoryBySlug(draft.categorySlug, categories);
            const subOptions = draftCatObj?.subcategories || [];
            const isChecked = selectedIds.includes(prod.id);
            const feedback = rowStatus[prod.id];
            const hintCat = prod.legacyMappingHint
              ? getCategoryBySlug(prod.legacyMappingHint.categorySlug, categories)
              : null;
            const hintSub =
              prod.legacyMappingHint?.subcategorySlug && hintCat
                ? getSubcategoryByComposite(
                    hintCat.slug,
                    prod.legacyMappingHint.subcategorySlug,
                    categories
                  )
                : null;

            return (
              <article
                key={prod.id}
                className="exec-surface"
                style={{
                  padding: '16px 18px',
                  borderColor: isChecked
                    ? 'var(--eze-pink)'
                    : feedback?.type === 'error'
                    ? '#dc2626'
                    : undefined,
                  background: isChecked ? '#fff8fc' : '#fff',
                }}
              >
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'auto 68px minmax(210px, 1.25fr) minmax(195px, 0.95fr) minmax(205px, 1fr) auto',
                    gap: 14,
                    alignItems: 'center',
                  }}
                  className="queue-product-row"
                >
                  {/* 0. Bulk Selection Checkbox */}
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleSelectId(prod.id)}
                    aria-label={`Select ${prod.name}`}
                    style={{ width: 17, height: 17, cursor: 'pointer' }}
                  />

                  {/* 1. Product Image (preserved, safe fallback if local image missing) */}
                  <img
                    src={prod.image_url}
                    alt={prod.name}
                    loading="lazy"
                    onError={(e) => {
                      if (e.currentTarget.dataset.fallbackApplied) return;
                      e.currentTarget.dataset.fallbackApplied = '1';
                      e.currentTarget.src =
                        prod.fallback_image_url || '/images/hero-royal-celebration.jpg';
                    }}
                    style={{
                      width: 68,
                      height: 68,
                      borderRadius: 14,
                      objectFit: 'cover',
                      border: '1px solid var(--eze-border)',
                      background: 'var(--eze-ivory)',
                    }}
                  />

                  {/* 2-7. Name, ID, Current Category, Current Subcategory, Price, Availability */}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.98rem', color: 'var(--eze-charcoal)' }}>
                        {prod.name}
                      </strong>
                      <span
                        className={`status-pill ${
                          prod.is_available ? 'status-pill--active' : 'status-pill--cancelled'
                        }`}
                        style={{ fontSize: '0.68rem', padding: '2px 8px' }}
                      >
                        {prod.is_available ? 'Available' : 'Hidden'}
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 10,
                        alignItems: 'center',
                        marginTop: 4,
                        fontSize: '0.78rem',
                        color: 'var(--eze-muted)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => handleCopyId(prod.id)}
                        title={`Full ID: ${prod.id} (click to copy)`}
                        style={{
                          border: 'none',
                          background: 'var(--eze-cream)',
                          padding: '2px 7px',
                          borderRadius: 6,
                          fontFamily: 'monospace',
                          fontSize: '0.72rem',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          color: 'var(--eze-charcoal)',
                        }}
                      >
                        <span>ID: {String(prod.id).slice(0, 8)}</span>
                        {copiedId === prod.id ? <Check size={11} color="#16A34A" /> : <Copy size={11} />}
                      </button>

                      <strong style={{ color: 'var(--eze-pink-dark)', fontSize: '0.84rem' }}>
                        {formatPriceINR(prod.price)}
                      </strong>
                    </div>

                    <div style={{ marginTop: 6, fontSize: '0.77rem', display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                      <span style={{ color: 'var(--eze-muted)' }}>
                        Current Category:{' '}
                        <strong style={{ color: 'var(--eze-charcoal)' }}>
                          {prod.db_category_name || prod.category_name || 'None'}
                        </strong>
                        {prod.db_category_slug && (
                          <code style={{ marginLeft: 4, fontSize: '0.71rem' }}>
                            ({prod.db_category_slug})
                          </code>
                        )}
                      </span>
                      <span>•</span>
                      <span>
                        Subcategory:{' '}
                        {prod.isAssigned ? (
                          <span className="status-pill status-pill--confirmed" style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
                            {prod.subcategory_name || prod.subcategory_slug}
                          </span>
                        ) : (
                          <span className="status-pill status-pill--pending" style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
                            Unassigned
                          </span>
                        )}
                      </span>
                    </div>

                    {/* Advisory reference when DB category slug matches a known mapping (never auto-saved!) */}
                    {!prod.isAssigned && hintCat && (
                      <div style={{ marginTop: 5, fontSize: '0.73rem', color: 'var(--eze-purple)' }}>
                        Reference DB slug <code>{prod.legacyMappingHint.dbSlug}</code> →{' '}
                        <strong>{hintCat.name}</strong>
                        {hintSub ? ` → ${hintSub.name}` : ' (choose exact subcategory)'}
                      </div>
                    )}
                  </div>

                  {/* 8. Main Category Dropdown (20 Canonical Categories) */}
                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        color: 'var(--eze-muted)',
                        marginBottom: 4,
                      }}
                    >
                      Main Category
                    </label>
                    <select
                      className="form-select"
                      style={{ padding: '8px 10px', fontSize: '0.84rem' }}
                      value={draft.categorySlug}
                      onChange={(e) => setRowCategory(prod, e.target.value)}
                      aria-label={`Main category for ${prod.name}`}
                    >
                      {categories.map((cat) => (
                        <option key={cat.slug} value={cat.slug}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 9. Dependent Subcategory Dropdown (Strict Parent Scope) */}
                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        color: 'var(--eze-muted)',
                        marginBottom: 4,
                      }}
                    >
                      Exact Subcategory ({subOptions.length})
                    </label>
                    <select
                      className="form-select"
                      style={{ padding: '8px 10px', fontSize: '0.84rem' }}
                      value={draft.subcategorySlug}
                      onChange={(e) => setRowSubcategory(prod, e.target.value)}
                      aria-label={`Subcategory for ${prod.name}`}
                    >
                      <option value="">-- Choose Subcategory --</option>
                      {subOptions.map((sub) => (
                        <option key={sub.compositeKey} value={sub.slug}>
                          {sub.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 10. Save Assignment Button */}
                  <div style={{ alignSelf: 'end' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={!draft.categorySlug || !draft.subcategorySlug || savingId === prod.id}
                      onClick={() => handleSaveRowClick(prod)}
                    >
                      {savingId === prod.id
                        ? 'Saving...'
                        : prod.isAssigned
                        ? 'Update'
                        : 'Save Assignment'}
                    </button>
                  </div>
                </div>

                {/* Inline Row Feedback */}
                {feedback && (
                  <div
                    style={{
                      marginTop: 10,
                      padding: '8px 12px',
                      borderRadius: 10,
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      background: feedback.type === 'error' ? '#fef2f2' : '#f0fdf4',
                      color: feedback.type === 'error' ? '#dc2626' : '#15803d',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    {feedback.type === 'error' ? <AlertTriangle size={15} /> : <CheckCircle2 size={15} />}
                    <span>{feedback.text}</span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div
          className="exec-surface"
          style={{
            padding: '12px 18px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft size={15} /> Previous
          </button>
          <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>
            Page {safePage} of {totalPages} ({filteredProducts.length} products)
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next <ChevronRight size={15} />
          </button>
        </div>
      )}

      {/* Correction Confirmation Modal (Never silently overwrite an existing assignment!) */}
      {correctionConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 200,
            background: 'rgba(18, 10, 28, 0.68)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
          }}
        >
          <div className="exec-surface" style={{ maxWidth: 520, width: '100%' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '1.3rem' }}>Confirm Assignment Correction</h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.88rem', color: 'var(--eze-muted)' }}>
              <strong>{correctionConfirm.prod.name}</strong> already has a saved subcategory. Confirm
              updating its classification (price, image, and description remain untouched):
            </p>
            <div style={{ padding: 14, borderRadius: 14, background: 'var(--eze-cream)', fontSize: '0.86rem', marginBottom: 18 }}>
              <div>
                <strong>Previous:</strong> {correctionConfirm.prod.category_name} →{' '}
                {correctionConfirm.prod.subcategory_name || correctionConfirm.prod.subcategory_slug}
              </div>
              <div style={{ marginTop: 6, color: '#15803d' }}>
                <strong>New:</strong>{' '}
                {getCategoryBySlug(correctionConfirm.categorySlug, categories)?.name} →{' '}
                {
                  getSubcategoryByComposite(
                    correctionConfirm.categorySlug,
                    correctionConfirm.subcategorySlug,
                    categories
                  )?.name
                }
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setCorrectionConfirm(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const target = correctionConfirm;
                  setCorrectionConfirm(null);
                  executeSingleSave(target.prod, target.categorySlug, target.subcategorySlug);
                }}
              >
                Confirm Correction
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Assignment Confirmation Modal */}
      {bulkConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 200,
            background: 'rgba(18, 10, 28, 0.68)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
          }}
        >
          <div className="exec-surface" style={{ maxWidth: 580, width: '100%' }}>
            <h3 style={{ margin: '0 0 8px', fontSize: '1.32rem' }}>
              Confirm Bulk Subcategory Assignment
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.88rem', color: 'var(--eze-muted)' }}>
              Please verify all <strong>{selectedProductsList.length}</strong> selected products
              genuinely belong to this exact classification. Existing prices, images, and IDs will
              NOT be modified.
            </p>
            <div
              style={{
                padding: 14,
                borderRadius: 14,
                background: 'var(--grad-soft-festive)',
                border: '1px solid var(--eze-border-warm)',
                marginBottom: 14,
                fontSize: '0.9rem',
              }}
            >
              <strong>Target Classification:</strong>{' '}
              <span style={{ color: 'var(--eze-pink-dark)' }}>
                {bulkCatObj?.name} → {bulkSubObj?.name}
              </span>
            </div>
            <div
              style={{
                maxHeight: 200,
                overflowY: 'auto',
                border: '1px solid var(--eze-border)',
                borderRadius: 12,
                padding: 10,
                marginBottom: 18,
                fontSize: '0.83rem',
              }}
            >
              {selectedProductsList.map((p) => (
                <div key={p.id} style={{ padding: '4px 0', borderBottom: '1px solid var(--eze-border)' }}>
                  <strong>{p.name}</strong>{' '}
                  <span style={{ color: 'var(--eze-muted)' }}>
                    (Current: {p.db_category_name || p.category_name}
                    {p.isAssigned ? ` → ${p.subcategory_name}` : ' — Unassigned'})
                  </span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={bulkSaving}
                onClick={() => setBulkConfirmOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={bulkSaving}
                onClick={handleConfirmBulkAssign}
              >
                {bulkSaving
                  ? 'Saving Assignments...'
                  : `Confirm & Save ${selectedProductsList.length} Product(s)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
