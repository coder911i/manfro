import React, { useState } from 'react';
import { AdminLayout } from '../components/AdminLayout';
import { SmartImage } from '../components/SmartImage';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seedData';
import { CategoryConfig, ImageKey, Product, ProductCategory, PublishStatus } from '../types/store';

export const AdminProductsPage: React.FC = () => {
  const {
    products,
    categories,
    addProduct,
    updateProduct,
    duplicateProduct,
    deleteProduct,
    bulkImportProductsCsv,
    adjustStock,
    toggleCategoryVisibility,
    updateCategoryConfig,
    addCategoryConfig,
  } = useStore();

  const [tab, setTab] = useState<'products' | 'categories' | 'inventory'>('products');
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [showCsvPanel, setShowCsvPanel] = useState(false);
  const [csvText, setCsvText] = useState(
    'SKU,Name,Category,Price,MRP,Stock\nALS-NEW-01,Natural 6 Mukhi Rudraksh Bead,Rudraksh,1850,2400,12\nALS-NEW-02,Natural Clear Quartz Tower,Crystals,1400,1800,8'
  );
  const [csvFeedback, setCsvFeedback] = useState<string | null>(null);
  const [filterCat, setFilterCat] = useState<'All' | ProductCategory | 'Low Stock'>('All');
  const [search, setSearch] = useState('');

  // Quick Add SKU fields
  const [newTitle, setNewTitle] = useState('');
  const [newSku, setNewSku] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newMrp, setNewMrp] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('Rudraksh');
  const [newNaturalStatus, setNewNaturalStatus] = useState<Product['authenticity']['naturalStatus']>('Natural');
  const [newCertAvail, setNewCertAvail] = useState(true);

  // New Category form state
  const [showAddCat, setShowAddCat] = useState(false);
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatSubs, setNewCatSubs] = useState('');
  const [newCatHomeTile, setNewCatHomeTile] = useState(false);
  const [newCatImg, setNewCatImg] = useState<ImageKey>('shriYantra');

  // Full Edit Product Modal
  const [editingProd, setEditingProd] = useState<Product | null>(null);
  const [editingCat, setEditingCat] = useState<CategoryConfig | null>(null);

  const handleCreateSku = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newPrice) return;
    addProduct({
      name: newTitle,
      sku: newSku,
      price: Number(newPrice),
      mrp: newMrp ? Number(newMrp) : undefined,
      category: newCategory,
      naturalStatus: newNaturalStatus,
      certificateAvailable: newCertAvail,
    });
    setNewTitle('');
    setNewSku('');
    setNewPrice('');
    setNewMrp('');
    setShowAddPanel(false);
  };

  const handleExportProductsCsv = () => {
    const rows = [
      ['ID', 'SKU', 'Name', 'Category', 'MRP', 'Price', 'Total Stock', 'Status', 'Certificate'],
      ...products.map((p) => [
        p.id,
        p.sku,
        `"${p.name}"`,
        p.category,
        String(p.mrp),
        String(p.price),
        String(p.stock),
        p.publishStatus,
        p.certificateAvailable ? p.certNumber : 'Not Available',
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `astro-logical-catalogue-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = products.filter((p) => {
    const matchesCat =
      filterCat === 'All'
        ? true
        : filterCat === 'Low Stock'
        ? p.stock <= 5
        : p.category === filterCat;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.variants.some((v) => v.sku.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  });

  return (
    <AdminLayout
      title="Products, Categories, Variants & Inventory"
      subtitle="Unlimited categories/subcategories, per-variant SKU stock, authenticity & certificates"
      headerActions={
        <>
          <button
            type="button"
            onClick={() => {
              setTab('products');
              setShowCsvPanel((v) => !v);
              setCsvFeedback(null);
            }}
            className="rounded-full border border-light-outline-variant px-4 py-2 font-label text-label-sm hover:bg-light-surface-container-low whitespace-nowrap"
          >
            Bulk Import CSV
          </button>
          <button
            type="button"
            onClick={handleExportProductsCsv}
            className="rounded-full border border-light-outline-variant px-4 py-2 font-label text-label-sm hover:bg-light-surface-container-low whitespace-nowrap"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('products');
              setShowAddPanel((v) => !v);
            }}
            className="rounded-full bg-light-primary text-light-on-primary px-5 py-2.5 font-label text-label-lg hover:bg-light-secondary whitespace-nowrap"
          >
            + Add Product
          </button>
        </>
      }
    >
      {/* Module Switcher */}
      <div className="flex flex-wrap gap-2 border-b border-light-outline-variant pb-3">
        {[
          { id: 'products' as const, label: `Product Catalogue (${products.length})` },
          { id: 'inventory' as const, label: 'Variant & SKU Inventory Manager' },
          { id: 'categories' as const, label: `Categories & Subcategories (${categories.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 font-label text-label-sm whitespace-nowrap ${
              tab === t.id
                ? 'bg-light-primary text-light-on-primary'
                : 'border border-light-outline-variant bg-light-surface text-light-on-surface-variant'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Bulk CSV Import Panel */}
      {showCsvPanel && (
        <section className="rounded-xl bg-light-surface border border-light-primary p-6 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface">Bulk Import Products via CSV</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Format: SKU, Name, Category, Price, MRP, Stock (one product per line)
              </p>
            </div>
            <button type="button" onClick={() => setShowCsvPanel(false)} className="font-label text-label-sm text-light-on-surface-variant">
              Close
            </button>
          </div>
          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="rounded-md border border-light-outline-variant p-3 font-mono text-mono-sm"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="file"
              accept=".csv,.txt"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                file.text().then((content) => setCsvText(content));
              }}
              className="font-body text-body-md"
            />
            <button
              type="button"
              onClick={() => {
                const count = bulkImportProductsCsv(csvText);
                setCsvFeedback(count > 0 ? `Imported ${count} catalogue products.` : 'No valid CSV rows detected.');
              }}
              className="rounded-full bg-light-primary text-light-on-primary px-5 py-2 font-label text-label-sm"
            >
              Run CSV Import
            </button>
          </div>
          {csvFeedback && <p className="font-mono text-mono-sm text-success">{csvFeedback}</p>}
        </section>
      )}

      {/* Add Product Panel */}
      {showAddPanel && (
        <form onSubmit={handleCreateSku} className="rounded-xl bg-light-surface border border-light-primary p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-lg text-light-on-surface">New Catalogue SKU</h2>
            <button type="button" onClick={() => setShowAddPanel(false)} className="font-label text-label-sm text-light-on-surface-variant">
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Product Title"
              required
              className="md:col-span-2 rounded-md border border-light-outline-variant px-3.5 py-2 font-body text-body-md"
            />
            <input
              type="text"
              value={newSku}
              onChange={(e) => setNewSku(e.target.value)}
              placeholder="SKU (e.g. ALS-RUD-07)"
              className="rounded-md border border-light-outline-variant px-3.5 py-2 font-mono text-mono-sm"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
              className="rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
            <input
              type="number"
              value={newMrp}
              onChange={(e) => setNewMrp(e.target.value)}
              placeholder="MRP INR"
              className="rounded-md border border-light-outline-variant px-3 py-2 font-mono text-mono-sm"
            />
            <input
              type="number"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="Selling Price INR"
              required
              className="rounded-md border border-light-outline-variant px-3 py-2 font-mono text-mono-sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 font-body text-body-md">
              <span>Status:</span>
              <select
                value={newNaturalStatus}
                onChange={(e) => setNewNaturalStatus(e.target.value as Product['authenticity']['naturalStatus'])}
                className="rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body text-body-md"
              >
                <option value="Natural">Natural</option>
                <option value="Untreated">Untreated</option>
                <option value="Lab-Grown">Lab-Grown</option>
                <option value="Treated">Treated</option>
                <option value="Handcrafted">Handcrafted</option>
              </select>
            </label>
            <label className="flex items-center gap-2 font-body text-body-md">
              <input type="checkbox" checked={newCertAvail} onChange={(e) => setNewCertAvail(e.target.checked)} />
              <span>ISO Certificate Issued</span>
            </label>
            <button type="submit" className="ml-auto rounded-full bg-light-primary text-light-on-primary px-6 py-2 font-label text-label-sm">
              Save SKU
            </button>
          </div>
        </form>
      )}

      {/* Tab 1: Products Table with Edit / Duplicate / Delete */}
      {tab === 'products' && (
        <section className="rounded-xl bg-light-surface border border-light-outline-variant overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(['All', ...categories.map((c) => c.id), 'Low Stock'] as ('All' | ProductCategory | 'Low Stock')[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilterCat(f)}
                  className={
                    filterCat === f
                      ? 'rounded-full bg-light-primary text-light-on-primary px-3.5 py-1 font-label text-label-sm whitespace-nowrap'
                      : 'rounded-full border border-light-outline-variant px-3.5 py-1 font-label text-label-sm text-light-on-surface-variant whitespace-nowrap'
                  }
                >
                  {f}
                </button>
              ))}
            </div>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKU or name..."
              className="w-full sm:w-64 rounded-full border border-light-outline-variant px-4 py-2 font-body text-body-md"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low font-label text-label-sm text-light-on-surface-variant">
                  <th className="py-3 px-5">Product</th>
                  <th className="py-3 px-5">SKU / Variants</th>
                  <th className="py-3 px-5">Category</th>
                  <th className="py-3 px-5">MRP / Price</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5">Actions</th>
                </tr>
              </thead>
              <tbody className="font-body text-body-md divide-y divide-light-outline-variant">
                {filtered.map((prod) => (
                  <tr key={prod.id} className="hover:bg-light-surface-container-low/50">
                    <td className="py-3 px-5 flex items-center gap-3">
                      <SmartImage imageKey={prod.imageKey} alt={prod.name} className="w-10 h-10 rounded-md object-cover shrink-0" />
                      <div>
                        <span className="font-title text-title-md block">{prod.name}</span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          {prod.authenticity.naturalStatus} · {prod.certificateAvailable ? `Cert #${prod.certNumber}` : 'No Cert'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-5 font-mono text-mono-sm">
                      <div>{prod.sku}</div>
                      <div className="text-light-primary">{prod.variants.length} variants</div>
                    </td>
                    <td className="py-3 px-5">{prod.category}</td>
                    <td className="py-3 px-5 font-mono text-mono-sm tabular-nums">
                      <div>{formatINR(prod.price)}</div>
                      <div className="text-light-on-surface-variant line-through">{formatINR(prod.mrp)}</div>
                    </td>
                    <td className="py-3 px-5">
                      <span className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${prod.publishStatus === 'published' ? 'bg-success/15 text-success' : 'bg-light-surface-container-low border border-light-outline-variant'}`}>
                        {prod.publishStatus}
                      </span>
                    </td>
                    <td className="py-3 px-5">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => setEditingProd(prod)} className="font-label text-label-sm text-light-primary hover:underline">
                          Edit
                        </button>
                        <button type="button" onClick={() => duplicateProduct(prod.id)} className="font-label text-label-sm text-light-on-surface-variant hover:underline">
                          Duplicate
                        </button>
                        <button type="button" onClick={() => deleteProduct(prod.id)} className="font-label text-label-sm text-error hover:underline">
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Tab 2: Per-Variant & Bead Size / Bracelet Size Inventory Manager */}
      {tab === 'inventory' && (
        <section className="flex flex-col gap-4">
          {products.map((prod) => (
            <div key={prod.id} className="rounded-xl bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
                <div>
                  <h2 className="font-title text-title-lg text-light-on-surface">{prod.name}</h2>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    Base SKU: {prod.sku} · Combined Stock: {prod.stock} units
                  </span>
                </div>
                <span className={`rounded-full px-3 py-1 font-label text-label-sm ${prod.stock <= 4 ? 'bg-error/10 text-error' : 'bg-success/15 text-success'}`}>
                  {prod.stockStatus}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {prod.variants.map((v) => (
                  <div key={v.id} className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-title text-title-md truncate">{v.label}</p>
                      <p className="font-mono text-mono-sm text-light-on-surface-variant">
                        {v.sku} · {formatINR(v.price)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`font-mono text-mono-sm tabular-nums ${v.stock <= 3 ? 'text-error' : 'text-success'}`}>
                        {v.stock} qty
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustStock(prod.id, -1, v.id)}
                        className="w-7 h-7 rounded border border-light-outline-variant bg-light-surface font-mono"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustStock(prod.id, 1, v.id)}
                        className="w-7 h-7 rounded border border-light-outline-variant bg-light-surface font-mono"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Tab 3: Category & Subcategory Management */}
      {tab === 'categories' && (
        <section className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-title text-title-lg text-light-on-surface">
              Storefront &amp; Production Categories ({categories.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowAddCat((v) => !v)}
              className="rounded-full bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-sm"
            >
              + New Category
            </button>
          </div>

          {showAddCat && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCatLabel.trim()) return;
                const slug = newCatLabel.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
                addCategoryConfig({
                  id: newCatLabel.trim() as ProductCategory,
                  slug,
                  label: newCatLabel.trim(),
                  description: newCatDesc.trim() || 'Vedic studio curated collection',
                  subcategories: newCatSubs.split(',').map((s) => s.trim()).filter(Boolean),
                  imageKey: newCatImg,
                  isHomeTile: newCatHomeTile,
                  visible: true,
                  order: categories.length + 1,
                });
                setNewCatLabel('');
                setNewCatDesc('');
                setNewCatSubs('');
                setShowAddCat(false);
              }}
              className="rounded-xl bg-light-surface border border-light-primary p-5 grid grid-cols-1 md:grid-cols-3 gap-3"
            >
              <input
                type="text"
                required
                value={newCatLabel}
                onChange={(e) => setNewCatLabel(e.target.value)}
                placeholder="Category Name"
                className="rounded-md border border-light-outline-variant px-3 py-2 font-body text-body-md"
              />
              <input
                type="text"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Short category description"
                className="rounded-md border border-light-outline-variant px-3 py-2 font-body text-body-md"
              />
              <input
                type="text"
                value={newCatSubs}
                onChange={(e) => setNewCatSubs(e.target.value)}
                placeholder="Subcategories (comma-separated)"
                className="rounded-md border border-light-outline-variant px-3 py-2 font-body text-body-md"
              />
              <select
                value={newCatImg}
                onChange={(e) => setNewCatImg(e.target.value as ImageKey)}
                className="rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md"
              >
                <option value="shriYantra">Yantra / Brass Studio Image</option>
                <option value="rudraksha">Rudraksh Image</option>
                <option value="yellowSapphire">Gemstone Image</option>
                <option value="crystalTree">Crystal Image</option>
                <option value="tulsiMala">Mala / Bracelet Image</option>
                <option value="shankh">Shankh Image</option>
              </select>
              <label className="flex items-center gap-2 font-body text-body-md">
                <input type="checkbox" checked={newCatHomeTile} onChange={(e) => setNewCatHomeTile(e.target.checked)} />
                <span>Feature as Homepage Tile</span>
              </label>
              <button type="submit" className="rounded-full bg-light-primary text-light-on-primary px-5 py-2 font-label text-label-sm">
                Create Category
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {categories.map((cat) => (
              <article key={cat.id} className="rounded-xl bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-mono-sm text-light-primary">
                      Order #{cat.order} · /{cat.slug}{cat.isHomeTile ? ' · Home Tile' : ''}
                    </span>
                    <h3 className="font-title text-title-lg text-light-on-surface">{cat.label}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleCategoryVisibility(cat.id)}
                      className={`rounded-full px-3 py-1 font-label text-label-sm ${cat.visible ? 'bg-success/15 text-success' : 'bg-error/10 text-error'}`}
                    >
                      {cat.visible ? 'Visible' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCat(cat)}
                      className="font-label text-label-sm text-light-primary hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant">{cat.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  {cat.subcategories.map((sub) => (
                    <span key={sub} className="rounded-full bg-light-surface-container-low border border-light-outline-variant px-2.5 py-0.5 font-mono text-mono-sm">
                      {sub}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Edit Product Modal (Authenticity, Cert, Publish, Specs, Variants) */}
      {editingProd && (
        <div className="fixed inset-0 z-50 bg-space-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-2xl rounded-xl bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
              <h2 className="font-headline text-headline-md">Edit Product — {editingProd.sku}</h2>
              <button type="button" onClick={() => setEditingProd(null)} className="font-label text-label-sm text-light-on-surface-variant">
                Close
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Product Name</span>
                <input
                  type="text"
                  value={editingProd.name}
                  onChange={(e) => setEditingProd({ ...editingProd, name: e.target.value })}
                  className="rounded-md border border-light-outline-variant px-3 py-2 font-body text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Publish Status</span>
                <select
                  value={editingProd.publishStatus}
                  onChange={(e) => setEditingProd({ ...editingProd, publishStatus: e.target.value as PublishStatus })}
                  className="rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="hidden">Hidden</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">MRP (INR)</span>
                <input
                  type="number"
                  value={editingProd.mrp}
                  onChange={(e) => setEditingProd({ ...editingProd, mrp: Number(e.target.value) || 0 })}
                  className="rounded-md border border-light-outline-variant px-3 py-2 font-mono text-mono-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Selling Price (INR)</span>
                <input
                  type="number"
                  value={editingProd.price}
                  onChange={(e) => setEditingProd({ ...editingProd, price: Number(e.target.value) || 0 })}
                  className="rounded-md border border-light-outline-variant px-3 py-2 font-mono text-mono-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Authenticity Status</span>
                <select
                  value={editingProd.authenticity.naturalStatus}
                  onChange={(e) =>
                    setEditingProd({
                      ...editingProd,
                      authenticity: { ...editingProd.authenticity, naturalStatus: e.target.value as Product['authenticity']['naturalStatus'] },
                    })
                  }
                  className="rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md"
                >
                  <option value="Natural">Natural</option>
                  <option value="Untreated">Untreated</option>
                  <option value="Lab-Grown">Lab-Grown</option>
                  <option value="Treated">Treated</option>
                  <option value="Handcrafted">Handcrafted</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Lab Certificate Number</span>
                <input
                  type="text"
                  value={editingProd.certNumber}
                  onChange={(e) => setEditingProd({ ...editingProd, certNumber: e.target.value })}
                  className="rounded-md border border-light-outline-variant px-3 py-2 font-mono text-mono-md"
                />
              </label>
            </div>
            <label className="flex items-center gap-2 font-body text-body-md">
              <input
                type="checkbox"
                checked={Boolean(editingProd.isNewArrival)}
                onChange={(e) => setEditingProd({ ...editingProd, isNewArrival: e.target.checked })}
              />
              <span>Mark as New Arrival on Homepage</span>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Origin &amp; Testing Details (Only verifiable facts)</span>
              <textarea
                rows={2}
                value={editingProd.authenticity.testingInfo}
                onChange={(e) =>
                  setEditingProd({
                    ...editingProd,
                    authenticity: { ...editingProd.authenticity, testingInfo: e.target.value },
                  })
                }
                className="rounded-md border border-light-outline-variant px-3 py-2 font-body text-body-md"
              />
            </label>

            {/* Variant Option Editor */}
            <div className="border-t border-light-outline-variant pt-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-title text-title-md">Variant Options ({editingProd.variants.length})</span>
                <button
                  type="button"
                  onClick={() =>
                    setEditingProd({
                      ...editingProd,
                      variants: [
                        ...editingProd.variants,
                        {
                          id: `var-${Date.now()}`,
                          sku: `${editingProd.sku}-V${editingProd.variants.length + 1}`,
                          label: 'New Variant Option',
                          mrp: editingProd.mrp,
                          price: editingProd.price,
                          stock: 5,
                          imageKey: editingProd.imageKey,
                          available: true,
                        },
                      ],
                    })
                  }
                  className="font-label text-label-sm text-light-primary hover:underline"
                >
                  + Add Variant
                </button>
              </div>
              {editingProd.variants.map((v, idx) => (
                <div key={v.id} className="rounded-lg bg-light-surface-container-low p-2.5 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={v.label}
                    onChange={(e) => {
                      const next = [...editingProd.variants];
                      next[idx] = { ...v, label: e.target.value };
                      setEditingProd({ ...editingProd, variants: next });
                    }}
                    placeholder="Label"
                    className="sm:col-span-4 rounded border border-light-outline-variant bg-light-surface px-2 py-1 font-body text-body-md"
                  />
                  <input
                    type="text"
                    value={v.sku}
                    onChange={(e) => {
                      const next = [...editingProd.variants];
                      next[idx] = { ...v, sku: e.target.value };
                      setEditingProd({ ...editingProd, variants: next });
                    }}
                    placeholder="SKU"
                    className="sm:col-span-3 rounded border border-light-outline-variant bg-light-surface px-2 py-1 font-mono text-mono-sm"
                  />
                  <input
                    type="number"
                    value={v.price}
                    onChange={(e) => {
                      const next = [...editingProd.variants];
                      next[idx] = { ...v, price: Number(e.target.value) || 0 };
                      setEditingProd({ ...editingProd, variants: next });
                    }}
                    placeholder="Price"
                    className="sm:col-span-2 rounded border border-light-outline-variant bg-light-surface px-2 py-1 font-mono text-mono-sm"
                  />
                  <input
                    type="number"
                    value={v.stock}
                    onChange={(e) => {
                      const stockVal = Math.max(0, Number(e.target.value) || 0);
                      const next = [...editingProd.variants];
                      next[idx] = { ...v, stock: stockVal, available: stockVal > 0 };
                      setEditingProd({ ...editingProd, variants: next });
                    }}
                    placeholder="Stock"
                    className="sm:col-span-2 rounded border border-light-outline-variant bg-light-surface px-2 py-1 font-mono text-mono-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setEditingProd({
                        ...editingProd,
                        variants: editingProd.variants.filter((item) => item.id !== v.id),
                      })
                    }
                    className="sm:col-span-1 font-label text-label-sm text-error text-center"
                    aria-label={`Remove ${v.label}`}
                  >
                    &times;
                  </button>
                </div>
              ))}
            </div>

            {/* Product FAQs Editor */}
            <div className="border-t border-light-outline-variant pt-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-title text-title-md">Product Q&amp;A / Care FAQs ({editingProd.faqs?.length ?? 0})</span>
                <button
                  type="button"
                  onClick={() =>
                    setEditingProd({
                      ...editingProd,
                      faqs: [
                        ...(editingProd.faqs ?? []),
                        { id: `pfaq-${Date.now()}`, question: 'Care & usage question', answer: 'Factual studio guidance' },
                      ],
                    })
                  }
                  className="font-label text-label-sm text-light-primary hover:underline"
                >
                  + Add Product FAQ
                </button>
              </div>
              {(editingProd.faqs ?? []).map((fq, idx) => (
                <div key={fq.id} className="rounded-lg bg-light-surface-container-low p-2.5 flex flex-col gap-1.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={fq.question}
                      onChange={(e) => {
                        const next = [...(editingProd.faqs ?? [])];
                        next[idx] = { ...fq, question: e.target.value };
                        setEditingProd({ ...editingProd, faqs: next });
                      }}
                      className="flex-1 rounded border border-light-outline-variant bg-light-surface px-2 py-1 font-body text-body-md"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditingProd({
                          ...editingProd,
                          faqs: (editingProd.faqs ?? []).filter((item) => item.id !== fq.id),
                        })
                      }
                      className="font-label text-label-sm text-error px-2"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    type="text"
                    value={fq.answer}
                    onChange={(e) => {
                      const next = [...(editingProd.faqs ?? [])];
                      next[idx] = { ...fq, answer: e.target.value };
                      setEditingProd({ ...editingProd, faqs: next });
                    }}
                    className="rounded border border-light-outline-variant bg-light-surface px-2 py-1 font-body text-body-md"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setEditingProd(null)} className="rounded-full border border-light-outline-variant px-5 py-2 font-label text-label-sm">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const totalStock =
                    editingProd.variants.length > 0
                      ? editingProd.variants.reduce((s, v) => s + v.stock, 0)
                      : editingProd.stock;
                  updateProduct({
                    ...editingProd,
                    stock: totalStock,
                    stockStatus: totalStock === 0 ? 'out_of_stock' : totalStock <= 4 ? 'limited_stock' : editingProd.stockStatus,
                  });
                  setEditingProd(null);
                }}
                className="rounded-full bg-light-primary text-light-on-primary px-6 py-2 font-label text-label-sm"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Category Modal */}
      {editingCat && (
        <div className="fixed inset-0 z-50 bg-space-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-xl bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
            <h2 className="font-headline text-headline-md">Edit Category: {editingCat.label}</h2>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Description</span>
              <input
                type="text"
                value={editingCat.description}
                onChange={(e) => setEditingCat({ ...editingCat, description: e.target.value })}
                className="rounded-md border border-light-outline-variant px-3 py-2 font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Subcategories (comma-separated)</span>
              <input
                type="text"
                value={editingCat.subcategories.join(', ')}
                onChange={(e) =>
                  setEditingCat({
                    ...editingCat,
                    subcategories: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                className="rounded-md border border-light-outline-variant px-3 py-2 font-body text-body-md"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingCat(null)} className="rounded-full border border-light-outline-variant px-4 py-2 font-label text-label-sm">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  updateCategoryConfig(editingCat);
                  setEditingCat(null);
                }}
                className="rounded-full bg-light-primary text-light-on-primary px-5 py-2 font-label text-label-sm"
              >
                Save Category
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
