import React, { useEffect, useMemo, useState } from 'react';
import { LazyThreeViewer } from '../components/LazyThreeViewer';
import { SmartImage } from '../components/SmartImage';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassInput, GlassSelect, GlassTextarea } from '../components/ui/GlassInput';
import { ProductCard } from '../components/ui/ProductCard';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seedData';
import { trackAnalyticsEvent } from '../services/analytics';
import { PinServiceabilityResult } from '../types/store';

export const ProductDetailPage: React.FC = () => {
  const {
    products,
    reviews,
    recentlyViewed,
    selectedProductId,
    wishlist,
    profile,
    addToCart,
    startBuyNow,
    toggleWishlist,
    verifyPinCode,
    submitProductReview,
    voteReviewHelpful,
    navigate,
  } = useStore();

  const product = products.find((p) => p.id === selectedProductId) ?? products[0];

  // Default to first available variant (for 5 Mukhi, pre-select 8mm if present cleanly)
  const initialVariant = useMemo(() => {
    return (
      product.variants.find((v) => v.beadSizeMm === 8 && v.mukhi === 5 && v.available) ??
      product.variants.find((v) => v.available && v.stock > 0) ??
      product.variants[0]
    );
  }, [product]);

  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(initialVariant?.id);
  const [customBraceletInches, setCustomBraceletInches] = useState<string>('7.2');
  const [quantity, setQuantity] = useState<number>(product.minQty || 1);
  const [energize, setEnergize] = useState<boolean>(true);

  // Gallery / Zoom / 3D Viewer (Feature 18)
  const [activeGalleryIdx, setActiveGalleryIdx] = useState<number>(0);
  const [zoomActive, setZoomActive] = useState<boolean>(false);
  const [view3D, setView3D] = useState<boolean>(false);

  // Feature 11: Delivery PIN check
  const [pinInput, setPinInput] = useState<string>('110054');
  const [pinResult, setPinResult] = useState<PinServiceabilityResult | null>(null);

  // Feature 16: Certificate viewer modal
  const [certModalOpen, setCertModalOpen] = useState<boolean>(false);

  // Feature 9: Customer Review submission & sorting
  const [reviewSort, setReviewSort] = useState<'newest' | 'highest' | 'helpful'>('newest');
  const [revName, setRevName] = useState<string>(profile.fullName);
  const [revStars, setRevStars] = useState<number>(5);
  const [revText, setRevText] = useState<string>('');
  const [revPhotoNote, setRevPhotoNote] = useState<string>('');
  const [revNotice, setRevNotice] = useState<string | null>(null);

  useEffect(() => {
    setSelectedVariantId(initialVariant?.id);
    setQuantity(product.minQty || 1);
    setActiveGalleryIdx(0);
    setView3D(false);
    setPinResult(verifyPinCode(pinInput, initialVariant?.price ?? product.price));
    trackAnalyticsEvent('view_item', {
      item_id: initialVariant?.sku ?? product.sku,
      item_name: product.name,
      value: initialVariant?.price ?? product.price,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  const activeVariant = product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const displayPrice = activeVariant ? activeVariant.price : product.price;
  const displayMrp = activeVariant ? activeVariant.mrp : product.mrp;
  const displaySku = activeVariant ? activeVariant.sku : product.sku;
  const displayStock = activeVariant ? activeVariant.stock : product.stock;
  const variantUnavailable =
    product.stockStatus === 'out_of_stock' ||
    displayStock <= 0 ||
    (activeVariant ? !activeVariant.available : false);

  const effectiveUnitPrice = displayPrice;
  const discountAmount = Math.max(0, displayMrp - effectiveUnitPrice);
  const discountPercent = displayMrp > effectiveUnitPrice ? Math.round((discountAmount / displayMrp) * 100) : 0;

  const maxAllowedQty = Math.max(1, Math.min(product.maxQty || 10, displayStock || 1));
  const safeQty = Math.min(Math.max(product.minQty || 1, quantity), maxAllowedQty);

  const wished = wishlist.includes(product.id);

  // Gallery resolution — variant image overrides primary gallery slot 0 so variant updates image live!
  const gallerySlides = useMemo(() => {
    const base = [...product.gallery];
    if (activeVariant && base.length > 0) {
      base[0] = {
        ...base[0],
        imageKey: activeVariant.imageKey,
        caption: `${activeVariant.label} · SKU ${activeVariant.sku}`,
      };
    }
    return base.length > 0 ? base : [{ label: 'Primary View', imageKey: product.imageKey, caption: product.name }];
  }, [activeVariant, product.gallery, product.imageKey, product.name]);

  const currentSlide = gallerySlides[activeGalleryIdx] ?? gallerySlides[0];

  // Product reviews (Approved only, real data)
  const productReviews = useMemo(() => {
    const list = reviews.filter((r) => r.productId === product.id && r.status === 'Approved');
    return [...list].sort((a, b) => {
      if (reviewSort === 'highest') return b.ratingValue - a.ratingValue;
      if (reviewSort === 'helpful') return b.helpfulCount - a.helpfulCount;
      return 0;
    });
  }, [product.id, reviewSort, reviews]);

  const avgRating =
    productReviews.length > 0
      ? (productReviews.reduce((s, r) => s + r.ratingValue, 0) / productReviews.length).toFixed(1)
      : null;

  // Related products (Feature 10: prioritise in-stock)
  const relatedProducts = useMemo(() => {
    const explicit = products.filter((p) => product.relatedIds.includes(p.id) && p.id !== product.id);
    const categoryMatches = products.filter(
      (p) => p.category === product.category && p.id !== product.id && !product.relatedIds.includes(p.id)
    );
    return [...explicit, ...categoryMatches]
      .sort((a, b) => (b.stock > 0 ? 1 : 0) - (a.stock > 0 ? 1 : 0))
      .slice(0, 4);
  }, [product.category, product.id, product.relatedIds, products]);

  const recentProducts = products.filter((p) => recentlyViewed.includes(p.id) && p.id !== product.id).slice(0, 4);

  const uniqueMukhis = Array.from(new Set(product.variants.map((v) => v.mukhi).filter(Boolean))) as number[];
  const uniqueBeadSizes = Array.from(new Set(product.variants.map((v) => v.beadSizeMm).filter(Boolean))) as number[];

  const handleSelectMukhi = (mukhi: number) => {
    const exactMatch =
      product.variants.find((v) => v.mukhi === mukhi && v.beadSizeMm === activeVariant?.beadSizeMm) ??
      product.variants.find((v) => v.mukhi === mukhi);
    if (exactMatch) {
      setSelectedVariantId(exactMatch.id);
      setActiveGalleryIdx(0);
    }
  };

  const handleSelectBeadSize = (mm: number) => {
    const exactMatch =
      product.variants.find((v) => v.beadSizeMm === mm && v.mukhi === activeVariant?.mukhi) ??
      product.variants.find((v) => v.beadSizeMm === mm);
    if (exactMatch) {
      setSelectedVariantId(exactMatch.id);
      setActiveGalleryIdx(0);
    }
  };

  const handleCheckPin = (e: React.FormEvent) => {
    e.preventDefault();
    setPinResult(verifyPinCode(pinInput, effectiveUnitPrice * safeQty));
  };

  const handleAddToCart = () => {
    if (variantUnavailable) return;
    addToCart(product.id, {
      variantId: activeVariant?.id,
      quantity: safeQty,
      energizeRequested: energize,
      customBraceletInches: activeVariant?.braceletSize === 'Custom' ? customBraceletInches : undefined,
    });
  };

  const handleBuyNow = () => {
    if (variantUnavailable) return;
    startBuyNow(product.id, {
      variantId: activeVariant?.id,
      quantity: safeQty,
      energizeRequested: energize,
      customBraceletInches: activeVariant?.braceletSize === 'Custom' ? customBraceletInches : undefined,
    });
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revText.trim()) return;
    const res = submitProductReview({
      productId: product.id,
      customerName: revName,
      ratingValue: revStars,
      comment: revText,
      photoNote: revPhotoNote,
    });
    setRevText('');
    setRevPhotoNote('');
    setRevNotice(
      res.verifiedPurchase
        ? 'Published with Verified Purchase badge (linked to your completed order).'
        : 'Published! Verified Purchase badge applies only when matched with a placed order.'
    );
  };

  const specRows: { label: string; value?: string }[] = [
    { label: 'Type', value: product.specifications.type },
    { label: 'Selected Option', value: activeVariant?.label },
    { label: 'SKU', value: displaySku },
    { label: 'Size', value: product.specifications.size },
    { label: 'Length', value: product.specifications.length },
    { label: 'Weight', value: activeVariant?.weight ?? product.specifications.weight },
    { label: 'Colour', value: product.specifications.colour },
    { label: 'Material', value: activeVariant?.material ?? product.specifications.material },
    { label: 'Shape', value: product.specifications.shape },
    {
      label: 'Bead Size (mm)',
      value: activeVariant?.beadSizeMm ? `${activeVariant.beadSizeMm} mm` : product.specifications.beadSize,
    },
    { label: 'Bead Count', value: product.specifications.beadCount },
    { label: 'Package Contents', value: product.specifications.packageContents },
    { label: 'Origin', value: product.specifications.origin },
    { label: 'Consecration', value: product.specifications.energized },
    ...(product.specifications.customFields ?? []),
  ].filter((r) => Boolean(r.value));

  return (
    <StorefrontLayout>
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-6 md:py-10 flex flex-col gap-8 md:gap-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 font-label text-label-sm text-light-on-surface-variant">
          <button type="button" onClick={() => navigate('home')} className="hover:text-light-primary py-1 cursor-pointer">
            Home
          </button>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={() => navigate('shop', { categoryFilter: product.category })}
            className="hover:text-light-primary py-1 cursor-pointer"
          >
            {product.category}
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-light-on-surface font-semibold truncate max-w-[240px] sm:max-w-none">{product.name}</span>
        </nav>

        {/* Primary PDP Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Feature 18: Gallery + Zoom + Thumbnails + 3D View Toggle */}
          <div className="lg:col-span-6 flex flex-col gap-4 min-w-0">
            <div className="relative rounded-2xl overflow-hidden border border-white/80 shadow-[0_14px_38px_-14px_rgba(11,16,38,0.16)] bg-midnight-navy">
              {view3D ? (
                /* Solid dark WebGL surface without backdrop-filter over canvas */
                <LazyThreeViewer
                  kind={product.threeModelKind ?? 'rudraksha'}
                  accentColor="#D8B45B"
                  heightClass="h-80 sm:h-[420px] md:h-[450px]"
                  fallback={
                    <SmartImage
                      imageKey={currentSlide.imageKey}
                      alt={product.name}
                      className="w-full h-80 sm:h-[420px] md:h-[450px] object-cover"
                    />
                  }
                />
              ) : (
                <div className="relative overflow-hidden bg-light-surface-container-low">
                  <SmartImage
                    imageKey={currentSlide.imageKey}
                    alt={`${product.name} - ${currentSlide.label}`}
                    className={`w-full h-80 sm:h-[420px] md:h-[450px] object-cover transition-transform duration-300 ${
                      zoomActive ? 'scale-125 cursor-zoom-out' : 'cursor-zoom-in'
                    }`}
                  />
                  <GlassButton
                    variant="dark-glass"
                    size="xs"
                    onClick={() => setZoomActive((z) => !z)}
                    className="absolute bottom-3 left-3 !bg-space-black/80"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {zoomActive ? 'zoom_out' : 'zoom_in'}
                    </span>
                    {zoomActive ? 'Reset Zoom' : 'Inspect Texture'}
                  </GlassButton>
                </div>
              )}

              <GlassButton
                variant={view3D ? 'gold' : 'secondary'}
                size="sm"
                onClick={() => setView3D((v) => !v)}
                className="absolute top-3 right-3 shadow-md"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {view3D ? 'photo_library' : 'view_in_ar'}
                </span>
                {view3D ? 'View Photos' : '3D Interactive View'}
              </GlassButton>
            </div>

            <p className="font-mono text-xs text-light-on-surface-variant px-1">{currentSlide.caption}</p>

            {/* Thumbnails */}
            <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
              {gallerySlides.map((slide, idx) => (
                <button
                  key={`${slide.label}-${idx}`}
                  type="button"
                  onClick={() => {
                    setActiveGalleryIdx(idx);
                    setView3D(false);
                  }}
                  className={`rounded-xl overflow-hidden border transition-all text-left cursor-pointer glass-subtle ${
                    activeGalleryIdx === idx && !view3D
                      ? 'border-light-primary ring-2 ring-light-primary/35 shadow-sm'
                      : 'border-white/75 opacity-80 hover:opacity-100'
                  }`}
                >
                  <SmartImage imageKey={slide.imageKey} alt={slide.label} className="w-full h-16 object-cover" />
                  <span className="block px-1.5 py-1 font-label text-[10px] truncate text-light-on-surface">{slide.label}</span>
                </button>
              ))}
            </div>

            {/* Feature 15 & 16: Authenticity + Lab Certificate Status Card */}
            <div className="glass-card rounded-2xl p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
                  Authenticity &amp; Certificate Status
                </span>
                <span
                  className={`rounded-full px-3 py-0.5 font-label text-xs border ${
                    product.certificateAvailable
                      ? 'bg-success/10 border-success/30 text-success'
                      : 'bg-white/75 border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  {product.certificateAvailable ? 'Certificate: Available' : 'Certificate: Not Applicable'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-body text-xs">
                <div>
                  <span className="text-light-on-surface-variant">Classification: </span>
                  <strong className="text-light-on-surface">{product.authenticity.naturalStatus}</strong>
                </div>
                <div>
                  <span className="text-light-on-surface-variant">Source: </span>
                  <strong className="text-light-on-surface">{product.authenticity.source}</strong>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-light-on-surface-variant">Verification Method: </span>
                  <span className="text-light-on-surface">{product.authenticity.testingInfo}</span>
                </div>
              </div>
              {product.certificateAvailable && (
                <div className="pt-2.5 border-t border-light-outline-variant/60 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-light-on-surface tabular-nums">
                    Lab: {product.certificateLab} · Serial #{product.certNumber}
                  </span>
                  <GlassButton variant="outline" size="xs" onClick={() => setCertModalOpen(true)}>
                    View / Print Certificate
                  </GlassButton>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Title, MRP & Discount, Stock, Variants (Mukhi/Bead Size/Bracelet Size), Qty, Cart & Buy Now, PIN Check */}
          <div className="lg:col-span-6 glass-card-elevated rounded-2xl p-5 sm:p-7 flex flex-col gap-5 min-w-0">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
                    {product.category} · {product.graha}
                  </span>
                  {product.isNewArrival && (
                    <span className="rounded-full bg-light-primary text-light-on-primary px-2.5 py-0.5 font-label text-[10px]">
                      New Arrival
                    </span>
                  )}
                </div>
                <span className="font-mono text-xs text-light-on-surface-variant tabular-nums">SKU: {displaySku}</span>
              </div>

              <h1 className="font-display text-display-md-mobile md:text-headline-lg text-light-on-surface">
                {product.name}
              </h1>

              {avgRating && (
                <span className="font-mono text-xs text-antique-gold tabular-nums">
                  {avgRating} ★ ({productReviews.length} real customer {productReviews.length === 1 ? 'review' : 'reviews'})
                </span>
              )}

              {/* Feature 2: MRP, Selling Price, Auto Discount %, GST Note (Legal Metrology) */}
              <div className="flex flex-wrap items-baseline gap-3 pt-1">
                <span className="font-mono text-headline-md text-light-on-surface font-semibold tabular-nums">
                  {formatINR(effectiveUnitPrice)}
                </span>
                {displayMrp > effectiveUnitPrice && (
                  <>
                    <span className="font-mono text-body-md text-light-on-surface-variant line-through tabular-nums">
                      MRP {formatINR(displayMrp)}
                    </span>
                    <span className="rounded-full bg-success/10 border border-success/25 text-success px-2.5 py-0.5 font-label text-xs tabular-nums">
                      Save {formatINR(discountAmount)} ({discountPercent}% off)
                    </span>
                  </>
                )}
              </div>
              <p className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
                Inclusive of all taxes ({product.gstPercent}% GST) · {product.offerValidUntil ? `Offer valid till ${product.offerValidUntil}` : 'Studio direct pricing'}
              </p>

              {/* Feature 3: Live Stock Indicator per SKU */}
              <div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-label text-xs tabular-nums border ${
                    variantUnavailable
                      ? 'bg-error/10 border-error/25 text-error'
                      : displayStock <= 4
                      ? 'bg-antique-gold/15 border-antique-gold/40 text-light-on-surface'
                      : 'bg-success/10 border-success/25 text-success'
                  }`}
                >
                  {variantUnavailable
                    ? product.stockStatus === 'pre_order'
                      ? 'Pre-Order'
                      : 'Out of Stock for this Variant'
                    : displayStock <= 4
                    ? `Limited Stock · Only ${displayStock} left (${displaySku})`
                    : `In Stock · ${displayStock} units ready to dispatch`}
                </span>
              </div>

              <p className="font-body text-body-md text-light-on-surface-variant pt-1">{product.description}</p>
            </div>

            {/* Feature 12 & 13: Dedicated Mukhi + Bead Size mm Selectors */}
            {(uniqueMukhis.length > 0 || uniqueBeadSizes.length > 0) && (
              <div className="glass-subtle rounded-xl p-4 flex flex-col gap-4">
                {uniqueMukhis.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <span className="font-label text-label-sm text-light-on-surface">
                      Mukhi Selection (1–24 Mukhi Range Available via Custom Studio)
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {uniqueMukhis.map((m) => (
                        <GlassButton
                          key={m}
                          size="sm"
                          variant={activeVariant?.mukhi === m ? 'primary' : 'secondary'}
                          onClick={() => handleSelectMukhi(m)}
                        >
                          {m} Mukhi
                        </GlassButton>
                      ))}
                    </div>
                  </div>
                )}

                {uniqueBeadSizes.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-light-on-surface tabular-nums">
                        Bead Size (mm) — Selected: {activeVariant?.beadSizeMm ?? 8} mm
                      </span>
                      <span className="font-mono text-[11px] text-light-on-surface-variant">
                        Scale: 6mm small · 8mm standard · 12mm bold
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {uniqueBeadSizes.map((mm) => {
                        const matchVar =
                          product.variants.find((v) => v.beadSizeMm === mm && v.mukhi === activeVariant?.mukhi) ??
                          product.variants.find((v) => v.beadSizeMm === mm);
                        const oos = !matchVar || !matchVar.available || matchVar.stock <= 0;
                        const active = activeVariant?.beadSizeMm === mm;
                        return (
                          <GlassButton
                            key={mm}
                            size="sm"
                            variant={active ? 'primary' : oos ? 'danger' : 'secondary'}
                            onClick={() => handleSelectBeadSize(mm)}
                            className={`font-mono tabular-nums ${oos && !active ? 'line-through opacity-75' : ''}`}
                          >
                            {mm} mm {oos ? '(OOS)' : ''}
                          </GlassButton>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Feature 4 & 14: Variant / Bracelet Size (S/M/L/XL/Custom + Wrist Guide) Selector */}
            {product.variants.length > 0 && (
              <div className="flex flex-col gap-2.5">
                <span className="font-label text-label-sm text-light-on-surface">
                  {product.category === 'Bracelets' ? 'Wrist Size Selection (S / M / L / XL / Custom)' : 'Variant / Mounting Option'}
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => {
                    const active = v.id === activeVariant?.id;
                    const oos = !v.available || v.stock <= 0;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariantId(v.id);
                          setActiveGalleryIdx(0);
                        }}
                        className={`rounded-xl px-3.5 py-2.5 font-label text-xs text-left border transition-all min-h-[44px] cursor-pointer ${
                          active
                            ? 'border-light-primary bg-light-primary text-light-on-primary shadow-md'
                            : oos
                            ? 'border-light-outline-variant bg-white/40 text-light-on-surface-variant opacity-60'
                            : 'glass-subtle hover:border-light-primary/60'
                        }`}
                      >
                        <span className="block font-semibold">{v.label}</span>
                        <span className="font-mono text-[11px] tabular-nums opacity-90">
                          {formatINR(v.price)} · {oos ? 'Out of Stock' : `${v.stock} left`}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {activeVariant?.braceletSize && (
                  <div className="glass-subtle rounded-xl p-3.5 flex flex-col gap-2 text-xs">
                    <span className="font-label text-label-sm text-light-primary">
                      Wrist Measurement Guide (cm / inches)
                    </span>
                    <p className="font-mono text-light-on-surface-variant tabular-nums">
                      S: 15.2–16.3 cm (6.0–6.4 in) · M: 16.5–17.8 cm (6.5–7.0 in) · L: 18.0–19.3 cm (7.1–7.6 in) · XL: 19.5–21.1 cm (7.7–8.3 in)
                    </p>
                    {activeVariant.braceletSize === 'Custom' && (
                      <GlassInput
                        label="Enter Custom Wrist Size (inches or cm) — carried to studio fulfillment notes:"
                        type="text"
                        value={customBraceletInches}
                        onChange={(e) => setCustomBraceletInches(e.target.value)}
                        placeholder="e.g. 7.3 in / 18.5 cm"
                        className="font-mono text-xs"
                      />
                    )}
                  </div>
                )}
              </div>
            )}

            <label className="flex items-center gap-2.5 font-body text-body-md text-light-on-surface-variant cursor-pointer">
              <input
                type="checkbox"
                checked={energize}
                onChange={(e) => setEnergize(e.target.checked)}
                className="w-4 h-4 rounded border-light-outline text-light-primary focus:ring-light-primary"
              />
              <span>Include complimentary Acharya Prana Pratishtha consecration</span>
            </label>

            {/* Feature 5: Quantity Selector with direct input + live subtotal + min/max bounds */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-light-outline-variant/60 pt-4">
              <div className="flex items-center gap-3">
                <span className="font-label text-label-sm">Quantity</span>
                <div className="inline-flex items-center glass-subtle rounded-full p-0.5">
                  <button
                    type="button"
                    disabled={safeQty <= (product.minQty || 1)}
                    onClick={() => setQuantity((q) => Math.max(product.minQty || 1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-9 h-9 rounded-full font-mono text-mono-md disabled:opacity-40 hover:bg-white/80 cursor-pointer"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    aria-label="Quantity input"
                    min={product.minQty || 1}
                    max={maxAllowedQty}
                    value={safeQty}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (!Number.isNaN(v)) setQuantity(Math.min(maxAllowedQty, Math.max(1, v)));
                    }}
                    className="w-12 text-center font-mono text-mono-md tabular-nums bg-transparent focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={safeQty >= maxAllowedQty}
                    onClick={() => setQuantity((q) => Math.min(maxAllowedQty, q + 1))}
                    aria-label="Increase quantity"
                    className="w-9 h-9 rounded-full font-mono text-mono-md disabled:opacity-40 hover:bg-white/80 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="text-right">
                <span className="font-label text-xs text-light-on-surface-variant block">Item Subtotal</span>
                <span className="font-mono text-title-lg text-light-on-surface font-semibold tabular-nums">
                  {formatINR(effectiveUnitPrice * safeQty)}
                </span>
              </div>
            </div>

            {/* Feature 6, 7 & 8: Add to Cart, Independent Buy Now & Wishlist */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <GlassButton
                variant="primary"
                size="lg"
                disabled={variantUnavailable}
                onClick={handleAddToCart}
                className="flex-1"
              >
                {variantUnavailable ? 'Currently Unavailable' : 'Add to Cart'}
              </GlassButton>
              <GlassButton
                variant="gold"
                size="lg"
                disabled={variantUnavailable}
                onClick={handleBuyNow}
                className="flex-1"
              >
                Buy Now
              </GlassButton>
              <GlassButton
                variant={wished ? 'danger' : 'secondary'}
                size="lg"
                onClick={() => toggleWishlist(product.id)}
                aria-label={wished ? 'Saved in Wishlist' : 'Save to Wishlist'}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {wished ? 'favorite' : 'favorite_border'}
                </span>
                {wished ? 'Saved' : 'Wishlist'}
              </GlassButton>
            </div>

            {/* Feature 11: 6-digit PIN Code Delivery Estimate & COD Checker */}
            <div className="glass-subtle rounded-xl p-4 flex flex-col gap-3">
              <span className="font-label text-label-sm text-light-on-surface">
                Check Delivery Date, Shipping Fee &amp; COD Availability
              </span>
              <form onSubmit={handleCheckPin} className="flex flex-col sm:flex-row gap-2">
                <GlassInput
                  type="text"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit PIN (e.g. 110054)"
                  containerClassName="flex-1"
                  className="font-mono tabular-nums"
                />
                <GlassButton type="submit" variant="primary" size="md" rounded="xl">
                  Check PIN
                </GlassButton>
              </form>
              {pinResult && (
                <div className="text-xs font-body flex flex-col gap-1">
                  <p className={pinResult.serviceable ? 'text-success font-medium' : 'text-error font-medium'}>
                    {pinResult.message}
                  </p>
                  {pinResult.serviceable && (
                    <p className="text-light-on-surface-variant font-mono tabular-nums">
                      Courier: {pinResult.courierName} · Shipping: {pinResult.shippingFee === 0 ? 'Complimentary' : formatINR(pinResult.shippingFee)} · COD:{' '}
                      {pinResult.codAvailable ? `Available (+${formatINR(pinResult.codFee)} COD fee)` : 'Prepaid only for this PIN/value'}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Feature 1 & 17: Dynamic Product Specifications & Origin Details */}
        <section className="glass-card rounded-2xl p-5 sm:p-8 flex flex-col gap-5">
          <div>
            <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">Technical &amp; Origin Details</span>
            <h2 className="font-headline text-headline-md text-light-on-surface mt-1">Product Specifications</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {specRows.map((row) => (
              <div key={row.label} className="glass-subtle rounded-xl p-3.5 flex flex-col gap-1">
                <span className="font-label text-xs text-light-on-surface-variant">{row.label}</span>
                <span className="font-body text-body-md text-light-on-surface font-medium tabular-nums">{row.value}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Feature 9: Customer Reviews — Verified Purchase strictly tied to Orders */}
        <section className="glass-card rounded-2xl p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface tabular-nums">
                  Customer Reviews ({productReviews.length})
                </h2>
                <p className="font-mono text-xs text-light-on-surface-variant mt-0.5 tabular-nums">
                  {avgRating ? `Rated ${avgRating} ★ based on approved reviews` : 'No reviews yet for this product.'}
                </p>
              </div>
              <GlassSelect
                aria-label="Sort reviews"
                value={reviewSort}
                onChange={(e) => setReviewSort(e.target.value as typeof reviewSort)}
                containerClassName="w-44"
                className="!min-h-[38px] text-xs"
              >
                <option value="newest">Newest</option>
                <option value="highest">Highest Rated</option>
                <option value="helpful">Most Helpful</option>
              </GlassSelect>
            </div>

            {productReviews.length === 0 ? (
              <div className="glass-subtle rounded-xl p-6 font-body text-body-md text-light-on-surface-variant">
                Be the first buyer to leave an honest review after receiving your item.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {productReviews.map((r) => (
                  <article key={r.id} className="glass-subtle rounded-xl p-4 flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-title text-title-md text-light-on-surface">{r.customerName}</span>
                        {r.verifiedPurchase && (
                          <span className="rounded-full bg-success/10 border border-success/25 text-success px-2.5 py-0.5 font-label text-[11px]">
                            Verified Purchase
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-xs text-antique-gold tabular-nums">{r.rating} · {r.date}</span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant">{r.comment}</p>
                    {r.photoNote && <span className="font-mono text-[11px] text-light-primary">Photo attached: {r.photoNote}</span>}
                    {r.adminReply && (
                      <div className="rounded-lg bg-white/80 p-2.5 border border-light-outline-variant/60 text-xs">
                        <strong>Studio Reply:</strong> {r.adminReply}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => voteReviewHelpful(r.id)}
                      className="self-start font-label text-xs text-light-primary hover:underline tabular-nums cursor-pointer"
                    >
                      Helpful ({r.helpfulCount})
                    </button>
                  </article>
                ))}
              </div>
            )}

            {product.faqs && product.faqs.length > 0 && (
              <div className="mt-4 glass-subtle rounded-xl p-5 flex flex-col gap-3">
                <h3 className="font-title text-title-md text-light-on-surface">Product Questions &amp; Care</h3>
                {product.faqs.map((faq) => (
                  <details key={faq.id} className="rounded-xl bg-white/75 border border-light-outline-variant/60 p-3.5">
                    <summary className="font-label text-label-md text-light-on-surface cursor-pointer">{faq.question}</summary>
                    <p className="font-body text-body-sm text-light-on-surface-variant mt-2">{faq.answer}</p>
                  </details>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmitReview} className="lg:col-span-5 glass-subtle rounded-xl p-5 flex flex-col gap-3.5 self-start">
            <h3 className="font-title text-title-lg text-light-on-surface">Write a Review</h3>
            <GlassInput
              label="Your Name"
              type="text"
              value={revName}
              onChange={(e) => setRevName(e.target.value)}
              required
            />
            <GlassSelect
              label="Star Rating"
              value={revStars}
              onChange={(e) => setRevStars(Number(e.target.value))}
              className="font-mono"
            >
              {[5, 4, 3, 2, 1].map((s) => (
                <option key={s} value={s}>
                  {s} ★
                </option>
              ))}
            </GlassSelect>
            <GlassTextarea
              label="Review Experience"
              rows={3}
              value={revText}
              onChange={(e) => setRevText(e.target.value)}
              required
              placeholder="Share bead finish, sizing accuracy, or packaging feedback..."
            />
            <GlassInput
              label="Optional Photo Filename / Note"
              type="text"
              value={revPhotoNote}
              onChange={(e) => setRevPhotoNote(e.target.value)}
              placeholder="e.g. bead-8mm-unboxing.jpg"
              className="font-mono text-xs"
            />
            <GlassButton type="submit" variant="primary" size="md" fullWidth>
              Submit Review
            </GlassButton>
            {revNotice && <p className="font-mono text-xs text-success">{revNotice}</p>}
          </form>
        </section>

        {/* Feature 10: Related & Complementary + Recently Viewed */}
        <section className="flex flex-col gap-6">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Related &amp; Complementary Artifacts
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {relatedProducts.map((rp) => {
              const rpReviews = reviews.filter((r) => r.productId === rp.id && r.status === 'Approved');
              const rpAvg =
                rpReviews.length > 0
                  ? Number((rpReviews.reduce((sum, r) => sum + r.ratingValue, 0) / rpReviews.length).toFixed(1))
                  : 0;
              return (
                <ProductCard
                  key={rp.id}
                  product={rp}
                  isWished={wishlist.includes(rp.id)}
                  ratingAvg={rpAvg}
                  ratingCount={rpReviews.length}
                  onOpen={() => navigate('product', { productId: rp.id })}
                  onToggleWishlist={() => toggleWishlist(rp.id)}
                  onAddToCart={() => addToCart(rp.id, { variantId: rp.variants[0]?.id, quantity: 1 })}
                />
              );
            })}
          </div>

          {recentProducts.length > 0 && (
            <div className="pt-4 border-t border-light-outline-variant/60 flex flex-col gap-3">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase">Recently Viewed</span>
              <div className="flex flex-wrap gap-2.5">
                {recentProducts.map((rv) => (
                  <GlassButton
                    key={rv.id}
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate('product', { productId: rv.id })}
                    className="tabular-nums"
                  >
                    {rv.name} · {formatINR(rv.price)}
                  </GlassButton>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Feature 16: Certificate Preview & Print Modal */}
        {certModalOpen && product.certificateAvailable && (
          <div className="fixed inset-0 z-50 bg-space-black/60 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div className="w-full max-w-lg glass-modal rounded-2xl p-6 md:p-8 flex flex-col gap-4">
              <div className="flex items-start justify-between border-b border-light-outline-variant/60 pb-3">
                <div>
                  <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">ISO 9001 Laboratory Record</span>
                  <h2 className="font-headline text-headline-md text-light-on-surface mt-1">
                    Certificate #{product.certNumber}
                  </h2>
                </div>
                <GlassButton
                  variant="secondary"
                  size="icon"
                  onClick={() => setCertModalOpen(false)}
                  aria-label="Close certificate"
                >
                  <span className="material-symbols-outlined">close</span>
                </GlassButton>
              </div>
              <div className="glass-subtle rounded-xl p-4 flex flex-col gap-2 font-body text-body-md">
                <p><strong>Item:</strong> {product.name} ({displaySku})</p>
                <p><strong>Laboratory:</strong> {product.certificateLab}</p>
                <p><strong>Issue Date:</strong> {product.certificateDate}</p>
                <p><strong>Classification:</strong> {product.authenticity.naturalStatus}</p>
                <p><strong>Examination Findings:</strong> {product.certificateSummary}</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <GlassButton variant="primary" size="md" onClick={() => window.print()} className="flex-1">
                  Print / Save PDF
                </GlassButton>
                <GlassButton variant="secondary" size="md" onClick={() => setCertModalOpen(false)}>
                  Close
                </GlassButton>
              </div>
            </div>
          </div>
        )}
      </main>
    </StorefrontLayout>
  );
};
