import React, { useState } from 'react';
import { AdminLayout } from '../components/AdminLayout';
import { SmartImage } from '../components/SmartImage';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassInput, GlassSelect, GlassTextarea } from '../components/ui/GlassInput';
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
          <GlassButton
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => {
              setTab('products');
              setShowCsvPanel((v) => !v);
              setCsvFeedback(null);
            }}
          >
            Bulk Import CSV
          </GlassButton>
          <GlassButton type="button" size="sm" variant="outline" onClick={handleExportProductsCsv}>
            Export CSV
          </GlassButton>
          <GlassButton
            type="button"
            size="sm"
            variant="primary"
            onClick={() => {
              setTab('products');
              setShowAddPanel((v) => !v);
            }}
          >
            + Add Product
          </GlassButton>
        </>
      }
    >
      {/* Module Switcher */}
      <div className="flex flex-wrap gap-2 border-b border-light-outline-variant/70 pb-3">
        {[
          { id: 'products' as const, label: `Product Catalogue (${products.length})` },
          { id: 'inventory' as const, label: 'Variant & SKU Inventory Manager' },
          { id: 'categories' as const, label: `Categories & Subcategories (${categories.length})` },
        ].map((t) => (
          <GlassButton
            key={t.id}
            type="button"
            size="sm"
            variant={tab === t.id ? 'primary' : 'secondary'}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </GlassButton>
        ))}
      </div>

      {/* Bulk CSV Import Panel */}
      {showCsvPanel && (
        <section className="glass-card-elevated rounded-2xl p-5 sm:p-6 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface">Bulk Import Products via CSV</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Format: SKU, Name, Category, Price, MRP, Stock (one product per line)
              </p>
            </div>
            <GlassButton type="button" size="xs" variant="ghost" onClick={() => setShowCsvPanel(false)}>
              Close
            </GlassButton>
          </div>
          <GlassTextarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="font-mono text-mono-sm"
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
            <GlassButton
              type="button"
              size="sm"
              variant="primary"
              onClick={() => {
                const count = bulkImportProductsCsv(csvText);
                setCsvFeedback(count > 0 ? `Imported ${count} catalogue products.` : 'No valid CSV rows detected.');
              }}
            >
              Run CSV Import
            </GlassButton>
          </div>
          {csvFeedback && <p className="font-mono text-mono-sm text-success">{csvFeedback}</p>}
        </section>
      )}

      {/* Add Product Panel */}
      {showAddPanel && (
        <form onSubmit={handleCreateSku} className="glass-card-elevated rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-lg text-light-on-surface">New Catalogue SKU</h2>
            <GlassButton type="button" size="xs" variant="ghost" onClick={() => setShowAddPanel(false)}>
              Close
            </GlassButton>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <GlassInput
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Product Title"
              required
              containerClassName="lg:col-span-2"
            />
            <GlassInput
              type="text"
              value={newSku}
              onChange={(e) => setNewSku(e.target.value)}
              placeholder="SKU (e.g. ALS-RUD-07)"
              className="font-mono text-mono-sm"
            />
            <GlassSelect
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </GlassSelect>
            <GlassInput
              type="number"
              value={newMrp}
              onChange={(e) => setNewMrp(e.target.value)}
              placeholder="MRP INR"
              className="font-mono text-mono-sm"
            />
            <GlassInput
              type="number"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="Selling Price INR"
              required
              className="font-mono text-mono-sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="w-48">
              <GlassSelect
                label="Authenticity Status"
                value={newNaturalStatus}
                onChange={(e) => setNewNaturalStatus(e.target.value as Product['authenticity']['naturalStatus'])}
              >
                <option value="Natural">Natural</option>
                <option value="Untreated">Untreated</option>
                <option value="Lab-Grown">Lab-Grown</option>
                <option value="Treated">Treated</option>
                <option value="Handcrafted">Handcrafted</option>
              </GlassSelect>
            </div>
            <label className="inline-flex items-center gap-2 font-body text-body-md min-h-[42px] pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={newCertAvail}
                onChange={(e) => setNewCertAvail(e.target.checked)}
                className="w-4 h-4 accent-light-primary"
              />
              <span>ISO Certificate Issued</span>
            </label>
            <GlassButton type="submit" size="sm" variant="primary" className="sm:ml-auto">
              Save SKU
            </GlassButton>
          </div>
        </form>
      )}

      {/* Tab 1: Products Table + Mobile Cards */}
      {tab === 'products' && (
        <section className="glass-card rounded-2xl overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-light-outline-variant/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(['All', ...categories.map((c) => c.id), 'Low Stock'] as ('All' | ProductCategory | 'Low Stock')[]).map(
                (f) => (
                  <GlassButton
                    key={f}
                    type="button"
                    size="xs"
                    variant={filterCat === f ? 'primary' : 'secondary'}
                    onClick={() => setFilterCat(f)}
                  >
                    {f}
                  </GlassButton>
                )
              )}
            </div>
            <div className="w-full lg:w-68">
              <GlassInput
                type="search"
                leadingIcon="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SKU or name..."
                className="rounded-full"
              />
            </div>
          </div>

          {/* Mobile Stacked Product Cards */}
          <div className="md:hidden p-4 flex flex-col gap-3">
            {filtered.map((prod) => (
              <div key={prod.id} className="glass-subtle rounded-xl p-4 flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <SmartImage
                    imageKey={prod.imageKey}
                    alt={prod.name}
                    className="w-14 h-14 rounded-xl object-cover shrink-0 border border-white/70"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-light-primary">{prod.sku}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-label text-xs ${
                          prod.publishStatus === 'published'
                            ? 'bg-success/15 text-success'
                            : 'bg-white/70 border border-light-outline-variant/60'
                        }`}
                      >
                        {prod.publishStatus}
                      </span>
                    </div>
                    <p className="font-title text-title-md text-light-on-surface mt-0.5">{prod.name}</p>
                    <p className="font-mono text-xs text-light-on-surface-variant">
                      {prod.category} · {prod.variants.length} variants · {prod.authenticity.naturalStatus}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-light-outline-variant/60 pt-2.5">
                  <div className="font-mono text-mono-sm tabular-nums flex items-baseline gap-2">
                    <span className="font-semibold text-light-on-surface">{formatINR(prod.price)}</span>
                    <span className="text-xs text-light-on-surface-variant line-through">{formatINR(prod.mrp)}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <GlassButton type="button" size="xs" variant="outline" onClick={() => setEditingProd(prod)}>
                      Edit
                    </GlassButton>
                    <GlassButton type="button" size="xs" variant="secondary" onClick={() => duplicateProduct(prod.id)}>
                      Copy
                    </GlassButton>
                    <GlassButton type="button" size="xs" variant="danger" onClick={() => deleteProduct(prod.id)}>
                      Delete
                    </GlassButton>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant/70 bg-white/50 font-label text-label-sm text-light-on-surface-variant">
                  <th className="py-3 px-5">Product</th>
                  <th className="py-3 px-5">SKU / Variants</th>
                  <th className="py-3 px-5">Category</th>
                  <th className="py-3 px-5">MRP / Price</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5">Actions</th>
                </tr>
              </thead>
              <tbody className="font-body text-body-md divide-y divide-light-outline-variant/60">
                {filtered.map((prod) => (
                  <tr key={prod.id} className="hover:bg-white/50 transition-colors">
                    <td className="py-3 px-5 flex items-center gap-3">
                      <SmartImage
                        imageKey={prod.imageKey}
                        alt={prod.name}
                        className="w-11 h-11 rounded-lg object-cover shrink-0 border border-white/70"
                      />
                      <div>
                        <span className="font-title text-title-md block">{prod.name}</span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          {prod.authenticity.naturalStatus} ·{' '}
                          {prod.certificateAvailable ? `Cert #${prod.certNumber}` : 'No Cert'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-5 font-mono text-mono-sm">
                      <div>{prod.sku}</div>
                      <div className="text-light-primary tabular-nums">{prod.variants.length} variants</div>
                    </td>
                    <td className="py-3 px-5">{prod.category}</td>
                    <td className="py-3 px-5 font-mono text-mono-sm tabular-nums">
                      <div className="font-semibold">{formatINR(prod.price)}</div>
                      <div className="text-light-on-surface-variant line-through">{formatINR(prod.mrp)}</div>
                    </td>
                    <td className="py-3 px-5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                          prod.publishStatus === 'published'
                            ? 'bg-success/15 text-success'
                            : 'glass-subtle'
                        }`}
                      >
                        {prod.publishStatus}
                      </span>
                    </td>
                    <td className="py-3 px-5">
                      <div className="flex flex-wrap gap-2">
                        <GlassButton type="button" size="xs" variant="outline" onClick={() => setEditingProd(prod)}>
                          Edit
                        </GlassButton>
                        <GlassButton type="button" size="xs" variant="secondary" onClick={() => duplicateProduct(prod.id)}>
                          Duplicate
                        </GlassButton>
                        <GlassButton type="button" size="xs" variant="danger" onClick={() => deleteProduct(prod.id)}>
                          Delete
                        </GlassButton>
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
            <div key={prod.id} className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant/60 pb-3">
                <div>
                  <h2 className="font-title text-title-lg text-light-on-surface">{prod.name}</h2>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    Base SKU: {prod.sku} · Combined Stock: {prod.stock} units
                  </span>
                </div>
                <span
                  className={`rounded-full px-3 py-1 font-label text-label-sm ${
                    prod.stock <= 4 ? 'bg-error/10 text-error' : 'bg-success/15 text-success'
                  }`}
                >
                  {prod.stockStatus}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {prod.variants.map((v) => (
                  <div key={v.id} className="glass-subtle rounded-xl p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-title text-title-md truncate">{v.label}</p>
                      <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {v.sku} · {formatINR(v.price)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-mono text-mono-sm tabular-nums ${
                          v.stock <= 3 ? 'text-error font-semibold' : 'text-success font-semibold'
                        }`}
                      >
                        {v.stock} qty
                      </span>
                      <GlassButton
                        type="button"
                        size="xs"
                        rounded="lg"
                        variant="secondary"
                        onClick={() => adjustStock(prod.id, -1, v.id)}
                        className="min-w-[36px] px-0 font-mono"
                        aria-label={`Decrease stock for ${v.label}`}
                      >
                        -
                      </GlassButton>
                      <GlassButton
                        type="button"
                        size="xs"
                        rounded="lg"
                        variant="secondary"
                        onClick={() => adjustStock(prod.id, 1, v.id)}
                        className="min-w-[36px] px-0 font-mono"
                        aria-label={`Increase stock for ${v.label}`}
                      >
                        +
                      </GlassButton>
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
            <GlassButton type="button" size="sm" variant="primary" onClick={() => setShowAddCat((v) => !v)}>
              + New Category
            </GlassButton>
          </div>

          {showAddCat && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCatLabel.trim()) return;
                const slug = newCatLabel
                  .trim()
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, '-');
                addCategoryConfig({
                  id: newCatLabel.trim() as ProductCategory,
                  slug,
                  label: newCatLabel.trim(),
                  description: newCatDesc.trim() || 'Vedic studio curated collection',
                  subcategories: newCatSubs
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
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
              className="glass-card-elevated rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-center"
            >
              <GlassInput
                type="text"
                required
                value={newCatLabel}
                onChange={(e) => setNewCatLabel(e.target.value)}
                placeholder="Category Name"
              />
              <GlassInput
                type="text"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Short category description"
              />
              <GlassInput
                type="text"
                value={newCatSubs}
                onChange={(e) => setNewCatSubs(e.target.value)}
                placeholder="Subcategories (comma-separated)"
              />
              <GlassSelect value={newCatImg} onChange={(e) => setNewCatImg(e.target.value as ImageKey)}>
                <option value="shriYantra">Yantra / Brass Studio Image</option>
                <option value="rudraksha">Rudraksh Image</option>
                <option value="yellowSapphire">Gemstone Image</option>
                <option value="crystalTree">Crystal Image</option>
                <option value="tulsiMala">Mala / Bracelet Image</option>
                <option value="shankh">Shankh Image</option>
              </GlassSelect>
              <label className="inline-flex items-center gap-2 font-body text-body-md min-h-[42px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newCatHomeTile}
                  onChange={(e) => setNewCatHomeTile(e.target.checked)}
                  className="w-4 h-4 accent-light-primary"
                />
                <span>Feature as Homepage Tile</span>
              </label>
              <GlassButton type="submit" size="sm" variant="primary" className="justify-self-start">
                Create Category
              </GlassButton>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {categories.map((cat) => (
              <article key={cat.id} className="glass-card rounded-2xl p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                      Order #{cat.order} · /{cat.slug}
                      {cat.isHomeTile ? ' · Home Tile' : ''}
                    </span>
                    <h3 className="font-title text-title-lg text-light-on-surface">{cat.label}</h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <GlassButton
                      type="button"
                      size="xs"
                      variant={cat.visible ? 'secondary' : 'danger'}
                      onClick={() => toggleCategoryVisibility(cat.id)}
                    >
                      {cat.visible ? 'Visible' : 'Hidden'}
                    </GlassButton>
                    <GlassButton type="button" size="xs" variant="outline" onClick={() => setEditingCat(cat)}>
                      Edit
                    </GlassButton>
                  </div>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant">{cat.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  {cat.subcategories.map((sub) => (
                    <span key={sub} className="glass-subtle rounded-full px-2.5 py-0.5 font-mono text-mono-sm">
                      {sub}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Edit Product Modal */}
      {editingProd && (
        <div
          className="fixed inset-0 z-50 bg-space-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl glass-modal rounded-2xl p-5 sm:p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-light-outline-variant/60 pb-3">
              <h2 className="font-headline text-headline-md">Edit Product — {editingProd.sku}</h2>
              <GlassButton type="button" size="xs" variant="ghost" onClick={() => setEditingProd(null)}>
                Close
              </GlassButton>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <GlassInput
                label="Product Name"
                type="text"
                value={editingProd.name}
                onChange={(e) => setEditingProd({ ...editingProd, name: e.target.value })}
              />
              <GlassSelect
                label="Publish Status"
                value={editingProd.publishStatus}
                onChange={(e) => setEditingProd({ ...editingProd, publishStatus: e.target.value as PublishStatus })}
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="hidden">Hidden</option>
              </GlassSelect>
              <GlassInput
                label="MRP (INR)"
                type="number"
                value={editingProd.mrp}
                onChange={(e) => setEditingProd({ ...editingProd, mrp: Number(e.target.value) || 0 })}
                className="font-mono tabular-nums"
              />
              <GlassInput
                label="Selling Price (INR)"
                type="number"
                value={editingProd.price}
                onChange={(e) => setEditingProd({ ...editingProd, price: Number(e.target.value) || 0 })}
                className="font-mono tabular-nums"
              />
              <GlassSelect
                label="Authenticity Status"
                value={editingProd.authenticity.naturalStatus}
                onChange={(e) =>
                  setEditingProd({
                    ...editingProd,
                    authenticity: {
                      ...editingProd.authenticity,
                      naturalStatus: e.target.value as Product['authenticity']['naturalStatus'],
                    },
                  })
                }
              >
                <option value="Natural">Natural</option>
                <option value="Untreated">Untreated</option>
                <option value="Lab-Grown">Lab-Grown</option>
                <option value="Treated">Treated</option>
                <option value="Handcrafted">Handcrafted</option>
              </GlassSelect>
              <GlassInput
                label="Lab Certificate Number"
                type="text"
                value={editingProd.certNumber}
                onChange={(e) => setEditingProd({ ...editingProd, certNumber: e.target.value })}
                className="font-mono"
              />
            </div>
            <label className="inline-flex items-center gap-2 font-body text-body-md min-h-[38px] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editingProd.isNewArrival)}
                onChange={(e) => setEditingProd({ ...editingProd, isNewArrival: e.target.checked })}
                className="w-4 h-4 accent-light-primary"
              />
              <span>Mark as New Arrival on Homepage</span>
            </label>
            <GlassTextarea
              label="Origin & Testing Details (Only verifiable facts)"
              rows={2}
              value={editingProd.authenticity.testingInfo}
              onChange={(e) =>
                setEditingProd({
                  ...editingProd,
                  authenticity: { ...editingProd.authenticity, testingInfo: e.target.value },
                })
              }
            />

            {/* Variant Option Editor */}
            <div className="border-t border-light-outline-variant/60 pt-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-title text-title-md">Variant Options ({editingProd.variants.length})</span>
                <GlassButton
                  type="button"
                  size="xs"
                  variant="outline"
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
                >
                  + Add Variant
                </GlassButton>
              </div>
              {editingProd.variants.map((v, idx) => (
                <div
                  key={v.id}
                  className="glass-subtle rounded-xl p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                >
                  <GlassInput
                    type="text"
                    value={v.label}
                    onChange={(e) => {
                      const next = [...editingProd.variants];
                      next[idx] = { ...v, label: e.target.value };
                      setEditingProd({ ...editingProd, variants: next });
                    }}
                    placeholder="Label"
                    containerClassName="sm:col-span-4"
                  />
                  <GlassInput
                    type="text"
                    value={v.sku}
                    onChange={(e) => {
                      const next = [...editingProd.variants];
                      next[idx] = { ...v, sku: e.target.value };
                      setEditingProd({ ...editingProd, variants: next });
                    }}
                    placeholder="SKU"
                    className="font-mono text-mono-sm"
                    containerClassName="sm:col-span-3"
                  />
                  <GlassInput
                    type="number"
                    value={v.price}
                    onChange={(e) => {
                      const next = [...editingProd.variants];
                      next[idx] = { ...v, price: Number(e.target.value) || 0 };
                      setEditingProd({ ...editingProd, variants: next });
                    }}
                    placeholder="Price"
                    className="font-mono text-mono-sm tabular-nums"
                    containerClassName="sm:col-span-2"
                  />
                  <GlassInput
                    type="number"
                    value={v.stock}
                    onChange={(e) => {
                      const stockVal = Math.max(0, Number(e.target.value) || 0);
                      const next = [...editingProd.variants];
                      next[idx] = { ...v, stock: stockVal, available: stockVal > 0 };
                      setEditingProd({ ...editingProd, variants: next });
                    }}
                    placeholder="Stock"
                    className="font-mono text-mono-sm tabular-nums"
                    containerClassName="sm:col-span-2"
                  />
                  <GlassButton
                    type="button"
                    size="xs"
                    variant="danger"
                    onClick={() =>
                      setEditingProd({
                        ...editingProd,
                        variants: editingProd.variants.filter((item) => item.id !== v.id),
                      })
                    }
                    className="sm:col-span-1"
                    aria-label={`Remove ${v.label}`}
                  >
                    &times;
                  </GlassButton>
                </div>
              ))}
            </div>

            {/* Product FAQs Editor */}
            <div className="border-t border-light-outline-variant/60 pt-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-title text-title-md">
                  Product Q&amp;A / Care FAQs ({editingProd.faqs?.length ?? 0})
                </span>
                <GlassButton
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() =>
                    setEditingProd({
                      ...editingProd,
                      faqs: [
                        ...(editingProd.faqs ?? []),
                        {
                          id: `pfaq-${Date.now()}`,
                          question: 'Care & usage question',
                          answer: 'Factual studio guidance',
                        },
                      ],
                    })
                  }
                >
                  + Add Product FAQ
                </GlassButton>
              </div>
              {(editingProd.faqs ?? []).map((fq, idx) => (
                <div key={fq.id} className="glass-subtle rounded-xl p-3 flex flex-col gap-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <GlassInput
                      type="text"
                      value={fq.question}
                      onChange={(e) => {
                        const next = [...(editingProd.faqs ?? [])];
                        next[idx] = { ...fq, question: e.target.value };
                        setEditingProd({ ...editingProd, faqs: next });
                      }}
                      containerClassName="flex-1"
                    />
                    <GlassButton
                      type="button"
                      size="xs"
                      variant="danger"
                      onClick={() =>
                        setEditingProd({
                          ...editingProd,
                          faqs: (editingProd.faqs ?? []).filter((item) => item.id !== fq.id),
                        })
                      }
                    >
                      Remove
                    </GlassButton>
                  </div>
                  <GlassInput
                    type="text"
                    value={fq.answer}
                    onChange={(e) => {
                      const next = [...(editingProd.faqs ?? [])];
                      next[idx] = { ...fq, answer: e.target.value };
                      setEditingProd({ ...editingProd, faqs: next });
                    }}
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <GlassButton type="button" variant="secondary" onClick={() => setEditingProd(null)}>
                Cancel
              </GlassButton>
              <GlassButton
                type="button"
                variant="primary"
                onClick={() => {
                  const totalStock =
                    editingProd.variants.length > 0
                      ? editingProd.variants.reduce((s, v) => s + v.stock, 0)
                      : editingProd.stock;
                  updateProduct({
                    ...editingProd,
                    stock: totalStock,
                    stockStatus:
                      totalStock === 0
                        ? 'out_of_stock'
                        : totalStock <= 4
                        ? 'limited_stock'
                        : editingProd.stockStatus,
                  });
                  setEditingProd(null);
                }}
              >
                Save Changes
              </GlassButton>
            </div>
          </div>
        </div>
      )}

      {/* Edit Category Modal */}
      {editingCat && (
        <div
          className="fixed inset-0 z-50 bg-space-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg glass-modal rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
            <h2 className="font-headline text-headline-md">Edit Category: {editingCat.label}</h2>
            <GlassInput
              label="Description"
              type="text"
              value={editingCat.description}
              onChange={(e) => setEditingCat({ ...editingCat, description: e.target.value })}
            />
            <GlassInput
              label="Subcategories (comma-separated)"
              type="text"
              value={editingCat.subcategories.join(', ')}
              onChange={(e) =>
                setEditingCat({
                  ...editingCat,
                  subcategories: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
            />
            <div className="flex justify-end gap-2">
              <GlassButton type="button" variant="secondary" onClick={() => setEditingCat(null)}>
                Cancel
              </GlassButton>
              <GlassButton
                type="button"
                variant="primary"
                onClick={() => {
                  updateCategoryConfig(editingCat);
                  setEditingCat(null);
                }}
              >
                Save Category
              </GlassButton>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
