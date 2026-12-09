import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Upload,
  Search,
  AlertTriangle,
  CheckCircle2,
  IndianRupee,
  Shuffle,
  Database,
  Camera,
} from 'lucide-react';
import { useProducts } from '../../context/ProductContext';
import { formatPriceINR } from '../../config/businessConfig';

const EMPTY_FORM = {
  id: null,
  name: '',
  category_slug: 'birthday-balloon-decoration',
  subcategory_slug: '',
  price: 18500,
  description: '',
  image_url: '/images/cat-birthday.jpg',
  inclusionsText: '',
  customizationsText: '',
  badge: '',
  is_bestseller: false,
  is_new_arrival: false,
  is_available: true,
};

const QUICK_PRICE_PRESETS = [
  { label: '₹15,000', value: 15000 },
  { label: '₹20,000', value: 20000 },
  { label: '₹25,000', value: 25000 },
  { label: '₹30,000', value: 30000 },
  { label: '₹35,000', value: 35000 },
  { label: '₹40,000', value: 40000 },
  { label: 'Enquiry (₹0)', value: 0 },
];

export default function ProductManagement({ onOpenQueue = null }) {
  const {
    categories,
    products,
    unassignedProducts,
    dataSource,
    addProduct,
    updateProduct,
    setProductPrice,
    bulkSetProductPrices,
    seedStarterProductsToSupabase,
    deleteProduct,
    uploadDecorImage,
  } = useProducts();

  const [form, setForm] = useState(EMPTY_FORM);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('all');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const editFormRef = useRef(null);

  // Inline quick price & image upload state per product row
  const [rowPrices, setRowPrices] = useState({});
  const [savingRowId, setSavingRowId] = useState('');
  const [uploadingRowId, setUploadingRowId] = useState('');

  // Bulk price tool state
  const [bulkPriceInput, setBulkPriceInput] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  // Safe manual assignment state for legacy products with missing subcategory_slug
  const [manualAssign, setManualAssign] = useState({});

  const selectedCategory = useMemo(
    () => categories.find((c) => c.slug === form.category_slug) || categories[0],
    [categories, form.category_slug]
  );

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (filterCat !== 'all' && p.category_slug !== filterCat) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.category_name.toLowerCase().includes(q) ||
        (p.subcategory_name || '').toLowerCase().includes(q)
      );
    });
  }, [products, filterCat, search]);

  const handleImageFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFeedback({ type: '', text: '' });
    const { url, error } = await uploadDecorImage(file, 'products');
    if (error || !url) {
      setFeedback({ type: 'error', text: error?.message || 'Image upload failed.' });
    } else {
      setForm((prev) => ({ ...prev, image_url: url }));
      setFeedback({ type: 'ok', text: 'Image uploaded to Supabase Storage!' });
    }
    setUploading(false);
  };

  const handleQuickRowImageUpload = async (prod, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingRowId(prod.id);
    setFeedback({ type: '', text: '' });
    const { url, error } = await uploadDecorImage(file, 'products');
    if (error || !url) {
      setFeedback({
        type: 'error',
        text: error?.message || 'Image upload failed. Check Supabase Storage bucket "decor-images".',
      });
      setUploadingRowId('');
      return;
    }
    const { error: saveErr } = await updateProduct(prod.id, {
      image_url: url,
      gallery_urls: [url],
    });
    if (saveErr) {
      setFeedback({ type: 'error', text: saveErr.message });
    } else {
      setFeedback({
        type: 'ok',
        text: `Updated photo for "${prod.name}"! It is now live on the website.`,
      });
    }
    setUploadingRowId('');
  };

  const handleEdit = (prod) => {
    setForm({
      id: prod.id,
      name: prod.name,
      category_slug: prod.category_slug,
      subcategory_slug: prod.subcategory_slug || '',
      price: prod.price || 0,
      description: prod.description || '',
      image_url: prod.image_url || '',
      inclusionsText: (prod.inclusions || []).join('\n'),
      customizationsText: (prod.customizations || []).join('\n'),
      badge: prod.badge || '',
      is_bestseller: Boolean(prod.is_bestseller),
      is_new_arrival: Boolean(prod.is_new_arrival),
      is_available: prod.is_available !== false,
    });
    setTimeout(() => {
      editFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.category_slug) return;
    setSaving(true);
    setFeedback({ type: '', text: '' });

    const payload = {
      name: form.name.trim(),
      category_slug: form.category_slug,
      subcategory_slug: form.subcategory_slug || null,
      price: Number(form.price) > 0 ? Number(form.price) : 0,
      description: form.description.trim(),
      image_url: form.image_url.trim(),
      gallery_urls: [form.image_url.trim()],
      inclusions: form.inclusionsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      customizations: form.customizationsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      badge: form.badge,
      is_bestseller: form.is_bestseller,
      is_new_arrival: form.is_new_arrival,
      is_available: form.is_available,
    };

    const res = form.id ? await updateProduct(form.id, payload) : await addProduct(payload);
    if (res.error) {
      setFeedback({ type: 'error', text: res.error.message });
    } else {
      setFeedback({
        type: 'ok',
        text: form.id ? 'Product updated successfully.' : 'New decoration product added.',
      });
      setForm(EMPTY_FORM);
    }
    setSaving(false);
  };

  const handleQuickRowPriceSave = async (prod) => {
    const rawVal = rowPrices[prod.id] !== undefined ? rowPrices[prod.id] : prod.price;
    const cleanPrice = Math.max(0, Math.round(Number(rawVal) || 0));
    setSavingRowId(prod.id);
    const { error } = await setProductPrice(prod.id, cleanPrice);
    if (error) {
      setFeedback({ type: 'error', text: error.message });
    } else {
      setFeedback({
        type: 'ok',
        text: `Updated price for "${prod.name}" to ${formatPriceINR(cleanPrice)}.`,
      });
    }
    setSavingRowId('');
  };

  const handleBulkUniformPrice = async () => {
    if (bulkPriceInput === '' || filteredProducts.length === 0) return;
    const cleanPrice = Math.max(0, Math.round(Number(bulkPriceInput) || 0));
    setBulkBusy(true);
    const entries = filteredProducts.map((p) => ({ id: p.id, price: cleanPrice }));
    const { error } = await bulkSetProductPrices(entries);
    if (error) setFeedback({ type: 'error', text: error.message });
    else {
      setRowPrices({});
      setFeedback({
        type: 'ok',
        text: `Set ${filteredProducts.length} products to ${formatPriceINR(cleanPrice)}.`,
      });
    }
    setBulkBusy(false);
  };

  const handleRandomizePrices15kTo40k = async () => {
    if (filteredProducts.length === 0) return;
    setBulkBusy(true);
    // Clean ₹500 step prices between ₹15,000 and ₹40,000
    const entries = filteredProducts.map((p) => {
      const steps = Math.floor(Math.random() * 51); // 0..50 * 500 = 0..25000
      return { id: p.id, price: 15000 + steps * 500 };
    });
    const { error } = await bulkSetProductPrices(entries);
    if (error) setFeedback({ type: 'error', text: error.message });
    else {
      setRowPrices({});
      setFeedback({
        type: 'ok',
        text: `Updated ${filteredProducts.length} products with randomized INR prices between ₹15,000 and ₹40,000!`,
      });
    }
    setBulkBusy(false);
  };

  const handleSeedToSupabase = async () => {
    setBulkBusy(true);
    const res = await seedStarterProductsToSupabase();
    if (!res.ok) setFeedback({ type: 'error', text: res.error });
    else setFeedback({ type: 'ok', text: 'All starter products & INR prices synced to Supabase products table!' });
    setBulkBusy(false);
  };

  const handleManualSubcategorySave = async (prod) => {
    const chosen = manualAssign[prod.id];
    if (!chosen?.category_slug || !chosen?.subcategory_slug) return;
    const { error } = await updateProduct(prod.id, {
      category_slug: chosen.category_slug,
      subcategory_slug: chosen.subcategory_slug,
    });
    if (error) setFeedback({ type: 'error', text: error.message });
    else setFeedback({ type: 'ok', text: `Assigned exact subcategory for "${prod.name}".` });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Safe Legacy Subcategory Assignment Queue Link Banner */}
      {unassignedProducts.length > 0 && (
        <div
          className="exec-surface"
          style={{
            borderColor: '#f59e0b',
            background: '#fffbeb',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
            padding: '18px 22px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <AlertTriangle size={22} color="#b45309" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <h3 style={{ margin: 0, color: '#92400e', fontSize: '1.08rem' }}>
                Safe Subcategory Assignment Queue ({unassignedProducts.length} products awaiting exact subcategory)
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#78350f' }}>
                Classify all {unassignedProducts.length} unassigned Supabase products with search,
                filters, pagination, visual bulk confirmation, and audit history.
              </p>
            </div>
          </div>
          {onOpenQueue && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenQueue}>
              Open Full Subcategory Queue →
            </button>
          )}
        </div>
      )}

      {/* Quick Price Setter & Bulk Pricing Bar */}
      <div className="exec-surface" style={{ background: 'var(--grad-soft-festive)' }}>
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
              <IndianRupee size={13} />
              Price Control Center
            </span>
            <h2 style={{ margin: 0, fontSize: '1.28rem' }}>
              Set Individual or Bulk Product Prices (INR ₹)
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.83rem', color: 'var(--eze-muted)' }}>
              Edit any single product&apos;s price inline in the table below, or apply bulk / randomized
              ₹15,000–₹40,000 pricing across filtered decorations. Set ₹0 to display &ldquo;Price on enquiry&rdquo;.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <input
              type="number"
              min="0"
              className="form-input"
              style={{ width: 150, padding: '8px 12px' }}
              placeholder="Set ₹ amount..."
              value={bulkPriceInput}
              onChange={(e) => setBulkPriceInput(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={bulkBusy || bulkPriceInput === ''}
              onClick={handleBulkUniformPrice}
            >
              Apply to {filteredProducts.length} Shown
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={bulkBusy}
              onClick={handleRandomizePrices15kTo40k}
            >
              <Shuffle size={14} />
              Randomize ₹15k–₹40k
            </button>
            {dataSource !== 'supabase' && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={bulkBusy}
                onClick={handleSeedToSupabase}
              >
                <Database size={14} />
                Sync to Supabase
              </button>
            )}
          </div>
        </div>
      </div>

      {feedback.text && (
        <div
          className="card-panel"
          style={{
            padding: 14,
            background: feedback.type === 'error' ? '#fef2f2' : '#f0fdf4',
            color: feedback.type === 'error' ? '#dc2626' : '#15803d',
            fontSize: '0.88rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          {feedback.type === 'ok' && <CheckCircle2 size={17} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Products Catalogue Table with INLINE PRICE SETTER */}
      <div className="exec-surface">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>
            All Decoration Products ({filteredProducts.length})
          </h2>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setForm(EMPTY_FORM);
                setTimeout(() => {
                  editFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 40);
              }}
            >
              <Plus size={15} /> Add New Product
            </button>
            <div className="header-search__box" style={{ padding: '6px 12px' }}>
              <Search size={15} color="#9333EA" />
              <input
                className="header-search__input"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value)}
            >
              <option value="all">All 20 Categories</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Decoration</th>
                <th>Category &amp; Exact Subcategory</th>
                <th>Set Price (₹ INR)</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => {
                const draftPrice = rowPrices[p.id] !== undefined ? rowPrices[p.id] : p.price;
                return (
                  <tr key={p.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <img
                          src={p.image_url}
                          alt={p.name}
                          style={{
                            width: 54,
                            height: 54,
                            borderRadius: 10,
                            objectFit: 'cover',
                            border: '1px solid var(--eze-border)',
                            flexShrink: 0,
                          }}
                        />
                        <div>
                          <strong>{p.name}</strong>
                          <div style={{ fontSize: '0.74rem', color: 'var(--eze-muted)', marginTop: 2 }}>
                            Live: <strong style={{ color: 'var(--eze-pink-dark)' }}>{formatPriceINR(p.price)}</strong>
                          </div>
                          <label
                            className="btn btn-secondary btn-sm"
                            style={{
                              cursor: uploadingRowId === p.id ? 'wait' : 'pointer',
                              marginTop: 5,
                              padding: '3px 8px',
                              fontSize: '0.72rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <Camera size={12} />
                            {uploadingRowId === p.id ? 'Uploading...' : 'Change Photo'}
                            <input
                              type="file"
                              accept="image/*"
                              hidden
                              disabled={uploadingRowId === p.id}
                              onChange={(e) => handleQuickRowImageUpload(p, e)}
                            />
                          </label>
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong>{p.category_name}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--eze-purple)' }}>
                        {p.subcategory_name || 'Unassigned subcategory'}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontWeight: 700, color: 'var(--eze-muted)' }}>₹</span>
                        <input
                          type="number"
                          min="0"
                          step="100"
                          className="form-input"
                          style={{ width: 108, padding: '6px 9px', fontSize: '0.86rem', fontWeight: 700 }}
                          value={draftPrice}
                          onChange={(e) =>
                            setRowPrices((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleQuickRowPriceSave(p);
                            }
                          }}
                          aria-label={`Price in INR for ${p.name}`}
                        />
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                          disabled={savingRowId === p.id}
                          onClick={() => handleQuickRowPriceSave(p)}
                        >
                          {savingRowId === p.id ? '...' : 'Set'}
                        </button>
                      </div>
                    </td>
                    <td>
                      <span className={`status-pill ${p.is_available ? 'status-pill--active' : 'status-pill--cancelled'}`}>
                        {p.is_available ? 'Available' : 'Hidden'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleEdit(p)}>
                          <Edit3 size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ color: '#dc2626' }}
                          onClick={() => deleteProduct(p.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Full Form */}
      <form ref={editFormRef} className="exec-surface" onSubmit={handleSubmit}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: '1.35rem' }}>
            {form.id ? 'Edit Decoration Product' : 'Add New Decoration Product'}
          </h2>
          {form.id && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setForm(EMPTY_FORM)}>
              Cancel Edit
            </button>
          )}
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label">Product Name *</label>
            <input
              className="form-input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Pastel Rose Gold Birthday Arch"
            />
          </div>

          <div className="form-field">
            <label className="form-label">Price in INR (₹) — 0 displays &ldquo;Price on enquiry&rdquo;</label>
            <input
              type="number"
              min="0"
              className="form-input"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
            <div className="chip-row" style={{ marginTop: 6 }}>
              {QUICK_PRICE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className={`chip ${Number(form.price) === preset.value ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                  onClick={() => setForm({ ...form, price: preset.value })}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="form-field">
            <label className="form-label">Main Category (Exact 20 Categories) *</label>
            <select
              className="form-select"
              required
              value={form.category_slug}
              onChange={(e) => setForm({ ...form, category_slug: e.target.value, subcategory_slug: '' })}
            >
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label className="form-label">Exact Subcategory (Scoped to Selected Main Category)</label>
            <select
              className="form-select"
              required={!form.id}
              value={form.subcategory_slug}
              onChange={(e) => setForm({ ...form, subcategory_slug: e.target.value })}
            >
              <option value="">-- Select Exact Subcategory --</option>
              {(selectedCategory?.subcategories || []).map((sub) => (
                <option key={sub.compositeKey} value={sub.slug}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label className="form-label">Product Image URL or Upload</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="form-input"
                value={form.image_url}
                onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                placeholder="https://... or /images/cat-birthday.jpg"
              />
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={15} />
                {uploading ? '...' : 'Upload'}
                <input type="file" accept="image/*" hidden onChange={handleImageFile} />
              </label>
            </div>
          </div>

          <div className="form-field">
            <label className="form-label">Label Badge</label>
            <select
              className="form-select"
              value={form.badge}
              onChange={(e) => setForm({ ...form, badge: e.target.value })}
            >
              <option value="">None</option>
              <option value="Bestseller">Bestseller</option>
              <option value="Popular">Popular</option>
              <option value="Trending">Trending</option>
              <option value="New Arrival">New Arrival</option>
            </select>
          </div>

          {form.image_url && (
            <div className="form-field form-field--full">
              <span className="form-label">Live Image Preview</span>
              <img
                src={form.image_url}
                alt="Preview"
                style={{
                  width: 140,
                  height: 140,
                  objectFit: 'cover',
                  borderRadius: 14,
                  border: '1px solid var(--eze-border)',
                }}
              />
            </div>
          )}

          <div className="form-field form-field--full">
            <label className="form-label">Description</label>
            <textarea
              rows={3}
              className="form-textarea"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Package Inclusions (one per line)</label>
            <textarea
              rows={3}
              className="form-textarea"
              value={form.inclusionsText}
              onChange={(e) => setForm({ ...form, inclusionsText: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label className="form-label">Available Customisations (one per line)</label>
            <textarea
              rows={3}
              className="form-textarea"
              value={form.customizationsText}
              onChange={(e) => setForm({ ...form, customizationsText: e.target.value })}
            />
          </div>

          <div className="form-field form-field--full" style={{ flexDirection: 'row', gap: 18, flexWrap: 'wrap' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.88rem' }}>
              <input
                type="checkbox"
                checked={form.is_available}
                onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
              />
              Available for Booking
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.88rem' }}>
              <input
                type="checkbox"
                checked={form.is_bestseller}
                onChange={(e) => setForm({ ...form, is_bestseller: e.target.checked })}
              />
              Show in Bestsellers
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.88rem' }}>
              <input
                type="checkbox"
                checked={form.is_new_arrival}
                onChange={(e) => setForm({ ...form, is_new_arrival: e.target.checked })}
              />
              Show in New Arrivals
            </label>
          </div>
        </div>

        {feedback.text && (
          <div
            className="card-panel"
            style={{
              marginTop: 16,
              padding: 12,
              background: feedback.type === 'error' ? '#fef2f2' : '#f0fdf4',
              color: feedback.type === 'error' ? '#dc2626' : '#15803d',
              fontSize: '0.88rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            {feedback.type === 'ok' ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}
            <span>{feedback.text}</span>
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 16, alignItems: 'center' }}>
          <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
            <CheckCircle2 size={16} />
            {saving
              ? 'Saving to Supabase...'
              : form.id
                ? 'Confirm & Update Product'
                : 'Confirm & Add Product'}
          </button>
          {form.id && (
            <button type="button" className="btn btn-secondary" onClick={() => setForm(EMPTY_FORM)}>
              Cancel Edit
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
