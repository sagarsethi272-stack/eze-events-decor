import React, { useState } from 'react';
import { RefreshCw, Upload, Plus, CheckCircle2 } from 'lucide-react';
import { useProducts } from '../../context/ProductContext';
import {
  upsertCategoryInDb,
  upsertSubcategoryInDb,
  syncAll20CategoriesToSupabase,
  uploadDecorImage,
} from '../../services/categoryStore';

export default function CategoryManagement() {
  const { categories, reloadCatalog, getProductsByFilter } = useProducts();
  const [selectedSlug, setSelectedSlug] = useState(categories[0]?.slug || '');
  const selected = categories.find((c) => c.slug === selectedSlug) || categories[0];

  const [editForm, setEditForm] = useState({
    name: selected?.name || '',
    slug: selected?.slug || '',
    description: selected?.description || '',
    image_url: selected?.image_url || '',
    is_active: selected?.is_active !== false,
    isPopular: Boolean(selected?.isPopular),
  });

  const [newSubName, setNewSubName] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const pickCategory = (cat) => {
    setSelectedSlug(cat.slug);
    setEditForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      image_url: cat.image_url,
      is_active: cat.is_active !== false,
      isPopular: Boolean(cat.isPopular),
    });
    setStatusMsg('');
  };

  const handleSyncAll20 = async () => {
    setBusy(true);
    setStatusMsg('');
    const res = await syncAll20CategoriesToSupabase();
    if (!res.ok) setStatusMsg(`Sync error: ${res.error}`);
    else {
      await reloadCatalog();
      setStatusMsg('All 20 canonical categories and all subcategories synced to Supabase!');
    }
    setBusy(false);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await upsertCategoryInDb({
      ...selected,
      ...editForm,
    });
    if (error) setStatusMsg(error.message);
    else {
      await reloadCatalog();
      setStatusMsg(`Saved "${editForm.name}" cleanly.`);
    }
    setBusy(false);
  };

  const handleUploadCategoryImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    const { url, error } = await uploadDecorImage(file, 'categories');
    if (error || !url) setStatusMsg(error?.message || 'Upload failed.');
    else {
      setEditForm((prev) => ({ ...prev, image_url: url }));
      setStatusMsg('Category image uploaded to Supabase Storage.');
    }
    setBusy(false);
  };

  const handleAddSubcategory = async (e) => {
    e.preventDefault();
    if (!newSubName.trim() || !selected?.id) return;
    setBusy(true);
    const { error } = await upsertSubcategoryInDb(selected.id, {
      name: newSubName.trim(),
      image_url: selected.image_url,
      sort_order: (selected.subcategories?.length || 0) + 1,
    });
    if (error) {
      setStatusMsg(
        `${error.message} (Tip: Click "Sync All 20 Categories to Supabase" first if this category is not yet seeded in Supabase.)`
      );
    } else {
      setNewSubName('');
      await reloadCatalog();
      setStatusMsg(`Added subcategory "${newSubName.trim()}" under ${selected.name}.`);
    }
    setBusy(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="card-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.35rem' }}>
            Category &amp; Subcategory Manager ({categories.length} Reconciled Categories)
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--eze-muted)' }}>
            Reconciled single source of truth — exactly 20 main categories, zero duplicates, parent-scoped subcategories.
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={handleSyncAll20} disabled={busy}>
          <RefreshCw size={15} />
          Sync All 20 Categories to Supabase
        </button>
      </div>

      {statusMsg && (
        <div
          className="card-panel"
          style={{ padding: 14, background: '#f0fdf4', color: '#166534', fontWeight: 600, fontSize: '0.88rem', display: 'flex', gap: 8, alignItems: 'center' }}
        >
          <CheckCircle2 size={17} />
          <span>{statusMsg}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 0.9fr) minmax(0, 1.3fr)', gap: 20, alignItems: 'start' }}>
        <div className="card-panel" style={{ padding: 14, maxHeight: 620, overflowY: 'auto' }}>
          {categories.map((cat, idx) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => pickCategory(cat)}
              className={`admin-nav-btn ${selected?.slug === cat.slug ? 'active' : ''}`}
              style={{ justifyContent: 'space-between', marginBottom: 4 }}
            >
              <span>
                {idx + 1}. {cat.name}
              </span>
              <span style={{ fontSize: '0.74rem', opacity: 0.8 }}>
                {cat.subcategories.length} sub
              </span>
            </button>
          ))}
        </div>

        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <form className="card-panel" onSubmit={handleSaveCategory}>
              <h3 style={{ margin: '0 0 14px' }}>Edit Category: {selected.name}</h3>
              <div className="form-grid">
                <div className="form-field">
                  <label className="form-label">Category Name</label>
                  <input
                    className="form-input"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Slug</label>
                  <input
                    className="form-input"
                    value={editForm.slug}
                    onChange={(e) => setEditForm({ ...editForm, slug: e.target.value })}
                  />
                </div>
                <div className="form-field form-field--full">
                  <label className="form-label">Category Image</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="form-input"
                      value={editForm.image_url}
                      onChange={(e) => setEditForm({ ...editForm, image_url: e.target.value })}
                    />
                    <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                      <Upload size={15} /> Upload
                      <input type="file" accept="image/*" hidden onChange={handleUploadCategoryImage} />
                    </label>
                  </div>
                </div>
                <div className="form-field form-field--full">
                  <label className="form-label">Description</label>
                  <textarea
                    rows={3}
                    className="form-textarea"
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  />
                </div>
                <div className="form-field form-field--full" style={{ flexDirection: 'row', gap: 18 }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.88rem' }}>
                    <input
                      type="checkbox"
                      checked={editForm.is_active}
                      onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                    />
                    Visible on Storefront
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.88rem' }}>
                    <input
                      type="checkbox"
                      checked={editForm.isPopular}
                      onChange={(e) => setEditForm({ ...editForm, isPopular: e.target.checked })}
                    />
                    Featured in Popular Categories
                  </label>
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-sm" style={{ marginTop: 14 }} disabled={busy}>
                Save Category Changes
              </button>
            </form>

            <div className="card-panel">
              <h3 style={{ margin: '0 0 10px' }}>
                Subcategories in {selected.name} ({selected.subcategories.length})
              </h3>
              <form onSubmit={handleAddSubcategory} style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                <input
                  className="form-input"
                  value={newSubName}
                  onChange={(e) => setNewSubName(e.target.value)}
                  placeholder="Add new subcategory name..."
                />
                <button type="submit" className="btn btn-secondary btn-sm" disabled={busy}>
                  <Plus size={14} /> Add
                </button>
              </form>
              <div className="chip-row">
                {selected.subcategories.map((sub) => {
                  const count = getProductsByFilter(selected.slug, sub.slug, true).length;
                  return (
                    <span key={sub.compositeKey} className="chip" style={{ cursor: 'default' }}>
                      {sub.name} <strong style={{ color: 'var(--eze-pink-dark)' }}>({count})</strong>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
