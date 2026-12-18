import React, { useState } from 'react';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassInput, GlassSelect } from '../components/ui/GlassInput';
import { ProductCard } from '../components/ui/ProductCard';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seedData';
import { ProductCategory } from '../types/store';

export const ShopPage: React.FC = () => {
  const {
    products,
    categories,
    reviews,
    wishlist,
    toggleWishlist,
    addToCart,
    navigate,
    searchQuery,
    setSearchQuery,
    selectedCategoryFilter,
    setSelectedCategoryFilter,
    selectedSubcategoryFilter,
    setSelectedSubcategoryFilter,
    selectedFeaturedGroup,
    setSelectedFeaturedGroup,
  } = useStore();

  const [priceCap, setPriceCap] = useState<number>(60000);
  const [selectedMukhi, setSelectedMukhi] = useState<number | 'All'>('All');
  const [selectedBeadMm, setSelectedBeadMm] = useState<number | 'All'>('All');
  const [availabilityOnly, setAvailabilityOnly] = useState<boolean>(false);
  const [minRating, setMinRating] = useState<number>(0);
  const [sortOrder, setSortOrder] = useState<'featured' | 'price-asc' | 'price-desc' | 'newest'>('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);

  const visibleCategories = categories.filter((c) => c.visible).sort((a, b) => a.order - b.order);
  const categoryOptions: ('All' | ProductCategory)[] = ['All', ...visibleCategories.map((c) => c.id)];

  const activeCategoryConfig = visibleCategories.find((c) => c.id === selectedCategoryFilter);

  const getProductAvgRating = (productId: string) => {
    const revs = reviews.filter((r) => r.productId === productId && r.status === 'Approved');
    if (revs.length === 0) return { avg: 0, count: 0 };
    return {
      avg: revs.reduce((s, r) => s + r.ratingValue, 0) / revs.length,
      count: revs.length,
    };
  };

  const filtered = products
    .filter((p) => p.publishStatus === 'published')
    .filter((p) => {
      if (selectedCategoryFilter !== 'All' && p.category !== selectedCategoryFilter) return false;
      if (selectedSubcategoryFilter && p.subcategory !== selectedSubcategoryFilter) return false;
      if (selectedFeaturedGroup && p.featuredGroup !== selectedFeaturedGroup) return false;
      if (p.price > priceCap) return false;
      if (availabilityOnly && (p.stock <= 0 || p.stockStatus === 'out_of_stock')) return false;

      if (selectedMukhi !== 'All') {
        const hasMukhi = p.variants.some((v) => v.mukhi === selectedMukhi) || p.name.includes(`${selectedMukhi} Mukhi`);
        if (!hasMukhi) return false;
      }

      if (selectedBeadMm !== 'All') {
        const hasSize = p.variants.some((v) => v.beadSizeMm === selectedBeadMm);
        if (!hasSize) return false;
      }

      if (minRating > 0) {
        const { avg, count } = getProductAvgRating(p.id);
        if (count === 0 || avg < minRating) return false;
      }

      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const hits =
          p.name.toLowerCase().includes(q) ||
          p.graha.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q)) ||
          p.variants.some((v) => v.label.toLowerCase().includes(q) || v.sku.toLowerCase().includes(q));
        if (!hits) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortOrder === 'price-asc') return a.price - b.price;
      if (sortOrder === 'price-desc') return b.price - a.price;
      if (sortOrder === 'newest') return Number(Boolean(b.isNewArrival)) - Number(Boolean(a.isNewArrival));
      return Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller));
    });

  const resetAllFilters = () => {
    setSelectedCategoryFilter('All');
    setSelectedSubcategoryFilter('');
    setSelectedFeaturedGroup('');
    setSearchQuery('');
    setPriceCap(60000);
    setSelectedMukhi('All');
    setSelectedBeadMm('All');
    setAvailabilityOnly(false);
    setMinRating(0);
  };

  return (
    <StorefrontLayout>
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-8 md:py-10 flex flex-col gap-6">
        <div className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="font-label text-label-sm text-light-primary uppercase">
              {selectedFeaturedGroup || selectedCategoryFilter} · Lab-Verified Catalogue
            </span>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface mt-1">
              Sacred Artifacts &amp; Jyotish Ratna
            </h1>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
            <div className="flex-1 md:w-64 min-w-0">
              <GlassInput
                type="search"
                leadingIcon="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search 5 Mukhi, 8mm, Pukhraj, SKU..."
              />
            </div>
            <GlassSelect
              aria-label="Sort products"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: New Arrivals</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </GlassSelect>
          </div>
        </div>

        {/* All Preserved Catalogue Category Chips */}
        <div className="flex flex-wrap items-center gap-2">
          {categoryOptions.map((cat) => {
            const active = selectedCategoryFilter === cat;
            return (
              <GlassButton
                key={cat}
                variant={active ? 'primary' : 'secondary'}
                size="xs"
                onClick={() => {
                  setSelectedCategoryFilter(cat);
                  setSelectedSubcategoryFilter('');
                  setSelectedFeaturedGroup('');
                }}
              >
                {cat}
              </GlassButton>
            );
          })}
          {selectedFeaturedGroup && (
            <GlassButton variant="outline" size="xs" onClick={() => setSelectedFeaturedGroup('')}>
              {selectedFeaturedGroup} ×
            </GlassButton>
          )}
        </div>

        {/* Subcategory bar when a category is selected */}
        {activeCategoryConfig && activeCategoryConfig.subcategories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-label text-label-sm text-light-on-surface-variant mr-1">Subcategory:</span>
            <GlassButton
              variant={!selectedSubcategoryFilter ? 'primary' : 'secondary'}
              size="xs"
              rounded="lg"
              onClick={() => setSelectedSubcategoryFilter('')}
            >
              All {activeCategoryConfig.label}
            </GlassButton>
            {activeCategoryConfig.subcategories.map((sub) => (
              <GlassButton
                key={sub}
                variant={selectedSubcategoryFilter === sub ? 'primary' : 'secondary'}
                size="xs"
                rounded="lg"
                onClick={() => setSelectedSubcategoryFilter(sub)}
              >
                {sub}
              </GlassButton>
            ))}
          </div>
        )}

        {/* Mobile Filter Toggle */}
        <div className="lg:hidden flex items-center justify-between gap-3">
          <GlassButton
            variant="secondary"
            size="sm"
            onClick={() => setMobileFiltersOpen((v) => !v)}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              tune
            </span>
            <span>{mobileFiltersOpen ? 'Hide Filters' : 'Filter by Price, Mukhi & Size'}</span>
          </GlassButton>
          <span className="font-mono text-xs text-light-on-surface-variant tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {/* Sidebar Filters + Product Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <aside
            className={`${
              mobileFiltersOpen ? 'flex' : 'hidden'
            } lg:flex lg:col-span-3 glass-card rounded-2xl p-5 flex-col gap-5`}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-light-on-surface">Refine Catalogue</h2>
              <button
                type="button"
                onClick={resetAllFilters}
                className="font-label text-label-sm text-light-primary hover:underline cursor-pointer"
              >
                Reset
              </button>
            </div>

            <label className="flex flex-col gap-1.5">
              <div className="flex justify-between font-label text-label-sm">
                <span>Max Price</span>
                <span className="font-mono tabular-nums">{formatINR(priceCap)}</span>
              </div>
              <input
                type="range"
                min={1000}
                max={60000}
                step={500}
                value={priceCap}
                onChange={(e) => setPriceCap(Number(e.target.value))}
                className="accent-light-primary"
              />
            </label>

            <div className="flex flex-col gap-2">
              <span className="font-label text-label-sm">Rudraksh Mukhi</span>
              <div className="flex flex-wrap gap-1.5">
                {(['All', 1, 5, 7] as const).map((m) => (
                  <GlassButton
                    key={String(m)}
                    variant={selectedMukhi === m ? 'primary' : 'secondary'}
                    size="xs"
                    rounded="lg"
                    onClick={() => setSelectedMukhi(m)}
                  >
                    {m === 'All' ? 'Any' : `${m} Mukhi`}
                  </GlassButton>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-label text-label-sm">Bead Size (mm)</span>
              <div className="flex flex-wrap gap-1.5">
                {(['All', 6, 8, 10, 12, 14] as const).map((mm) => (
                  <GlassButton
                    key={String(mm)}
                    variant={selectedBeadMm === mm ? 'primary' : 'secondary'}
                    size="xs"
                    rounded="lg"
                    onClick={() => setSelectedBeadMm(mm)}
                  >
                    {mm === 'All' ? 'Any' : `${mm} mm`}
                  </GlassButton>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 font-body text-body-md cursor-pointer">
              <input
                type="checkbox"
                checked={availabilityOnly}
                onChange={(e) => setAvailabilityOnly(e.target.checked)}
                className="rounded border-light-outline text-light-primary"
              />
              <span>In Stock Only</span>
            </label>

            <GlassSelect
              label="Minimum Verified Rating"
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
            >
              <option value={0}>Any Rating</option>
              <option value={4}>4.0 ★ &amp; above</option>
              <option value={5}>5.0 ★ Only</option>
            </GlassSelect>

            <div className="border-t border-light-outline-variant/60 pt-4 flex flex-col gap-2.5">
              <span className="font-label text-label-sm text-light-primary">Custom Sourcing</span>
              <p className="font-body text-xs text-light-on-surface-variant">
                Seeking 1–24 Mukhi rarity or bespoke sizing not listed?
              </p>
              <GlassButton variant="outline" size="sm" fullWidth onClick={() => navigate('product-on-demand')}>
                Request Product on Demand
              </GlassButton>
            </div>
          </aside>

          <div className="lg:col-span-9">
            {filtered.length === 0 ? (
              <div className="glass-card rounded-2xl p-10 sm:p-12 text-center flex flex-col items-center gap-3">
                <h2 className="font-headline text-headline-md">No Matching Products</h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Try widening your price ceiling or clearing Mukhi / bead-size filters.
                </p>
                <GlassButton variant="primary" size="md" onClick={resetAllFilters}>
                  Reset All Filters
                </GlassButton>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {filtered.map((prod) => {
                  const { avg, count } = getProductAvgRating(prod.id);
                  return (
                    <ProductCard
                      key={prod.id}
                      product={prod}
                      isWished={wishlist.includes(prod.id)}
                      ratingAvg={avg}
                      ratingCount={count}
                      onOpen={() => navigate('product', { productId: prod.id })}
                      onToggleWishlist={() => toggleWishlist(prod.id)}
                      onAddToCart={() => addToCart(prod.id)}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </StorefrontLayout>
  );
};
