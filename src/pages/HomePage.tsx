import React, { useState } from 'react';
import { LazyThreeViewer } from '../components/LazyThreeViewer';
import { SmartImage } from '../components/SmartImage';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassInput } from '../components/ui/GlassInput';
import { ProductCard } from '../components/ui/ProductCard';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seedData';
import { FeaturedGroupName } from '../types/store';

export const HomePage: React.FC = () => {
  const {
    products,
    categories,
    reviews,
    wishlist,
    heroConfig,
    banners,
    whyChooseUs,
    consultationServices,
    subscribeNewsletter,
    navigate,
    addToCart,
    toggleWishlist,
  } = useStore();

  const [hero3DActive, setHero3DActive] = useState(false);
  const [featuredGroupTab, setFeaturedGroupTab] = useState<FeaturedGroupName>('Premium Rudraksh');
  const [spotlight3D, setSpotlight3D] = useState(false);

  // R11 Homepage Newsletter state
  const [email, setEmail] = useState('');
  const [topics, setTopics] = useState<string[]>(['New products', 'Offers', 'Astrology & numerology updates']);
  const [consent, setConsent] = useState(true);
  const [newsFeedback, setNewsFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const publishedProducts = products.filter((p) => p.publishStatus === 'published');
  const visibleCategories = categories.filter((c) => c.visible).sort((a, b) => a.order - b.order);
  const homeCategoryTiles = visibleCategories.filter((c) => c.isHomeTile !== false).slice(0, 6);
  const activeBanner = banners.find((b) => b.active);

  const bestSellers = publishedProducts.filter((p) => p.isBestSeller).slice(0, 4);
  const newArrivals = publishedProducts.filter((p) => p.isNewArrival).slice(0, 4);

  const featuredGroups: FeaturedGroupName[] = [
    'Premium Rudraksh',
    'Special Gemstone Bracelets',
    'Exclusive Pooja Products',
    'AMMOGH™ Premium Collection',
  ];
  const groupProducts = publishedProducts.filter((p) => p.featuredGroup === featuredGroupTab);
  const spotlightProd = groupProducts[0] ?? publishedProducts[0];

  const approvedReviews = reviews.filter((r) => r.status === 'Approved');
  const avgRating =
    approvedReviews.length > 0
      ? (approvedReviews.reduce((s, r) => s + r.ratingValue, 0) / approvedReviews.length).toFixed(1)
      : null;

  const getProductRating = (productId: string) => {
    const revs = approvedReviews.filter((r) => r.productId === productId);
    if (revs.length === 0) return { avg: 0, count: 0 };
    return {
      avg: revs.reduce((s, r) => s + r.ratingValue, 0) / revs.length,
      count: revs.length,
    };
  };

  const handleNewsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) {
      setNewsFeedback({ ok: false, msg: 'Consent checkbox is required.' });
      return;
    }
    const res = subscribeNewsletter(email, topics);
    setNewsFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) setEmail('');
  };

  return (
    <StorefrontLayout>
      {/* R01 Attractive Hero Banner */}
      {heroConfig.visible && (
        <section className="relative overflow-hidden bg-midnight-navy text-dark-on-surface border-b border-white/10">
          <div
            className="pointer-events-none absolute -top-32 right-0 w-[34rem] h-[34rem] rounded-full bg-aqua/15 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-36 -left-24 w-[28rem] h-[28rem] rounded-full bg-solar-gold/10 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-10 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 flex flex-col gap-5">
              <span className="font-label text-label-sm text-solar-gold uppercase tracking-widest">
                {heroConfig.badge}
              </span>
              <h1 className="font-display text-display-md-mobile md:text-display-lg text-white">
                {heroConfig.headline}
              </h1>
              <p className="font-body text-body-lg text-dark-on-surface-variant max-w-xl">
                {heroConfig.description}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <GlassButton variant="gold" size="lg" onClick={() => navigate('shop')}>
                  {heroConfig.primaryCtaLabel}
                </GlassButton>
                <GlassButton
                  variant="dark-glass"
                  size="lg"
                  onClick={() => navigate('shop', { categoryFilter: 'Rudraksh' })}
                >
                  {heroConfig.secondaryCtaLabel}
                </GlassButton>
                {heroConfig.show3D && (
                  <GlassButton
                    variant={hero3DActive ? 'aqua' : 'dark-glass'}
                    size="md"
                    onClick={() => setHero3DActive((v) => !v)}
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {hero3DActive ? 'photo_camera' : '3d_rotation'}
                    </span>
                    <span>{hero3DActive ? 'Studio Photo' : 'Inspect 3D Scene'}</span>
                  </GlassButton>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              {heroConfig.show3D && hero3DActive ? (
                <div className="rounded-2xl overflow-hidden border border-white/15 bg-midnight-navy shadow-2xl">
                  <LazyThreeViewer
                    kind="yantra"
                    accentColor="#FFD66B"
                    heightClass="h-72 md:h-96"
                    fallback={
                      <SmartImage
                        imageKey="heroNavagraha"
                        alt="Curated Navagraha Sacred Artifacts"
                        className="w-full h-72 md:h-96 rounded-2xl object-cover"
                      />
                    }
                  />
                </div>
              ) : (
                <div className="glass-panel-dark rounded-2xl p-2 shadow-2xl">
                  <SmartImage
                    imageKey="heroNavagraha"
                    alt="Curated Navagraha Sacred Artifacts"
                    className="w-full h-72 md:h-96 rounded-xl object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* R03 Shop by Category — 6 PRD Home Tiles + Link to All 11 Production Collections */}
      <section className="max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-10 md:py-12 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="font-label text-label-sm text-light-primary uppercase">Explore Six Core Collections</span>
            <h2 className="font-headline text-headline-lg text-light-on-surface mt-1">Shop by Category</h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
            <GlassButton
              variant="secondary"
              size="sm"
              onClick={() => navigate('shop', { categoryFilter: 'All', subcategoryFilter: '' })}
            >
              View All {visibleCategories.length} Categories →
            </GlassButton>
            <GlassButton variant="outline" size="sm" onClick={() => navigate('product-on-demand')}>
              Product on Demand →
            </GlassButton>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {homeCategoryTiles.map((cat) => {
            const count = publishedProducts.filter((p) => p.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate('shop', { categoryFilter: cat.id, subcategoryFilter: '' })}
                className="group glass-card rounded-2xl overflow-hidden text-left hover:border-light-primary hover:-translate-y-0.5 transition-all flex flex-col cursor-pointer"
              >
                <div className="relative overflow-hidden aspect-[4/3] w-full">
                  <SmartImage
                    imageKey={cat.imageKey}
                    alt={cat.label}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-3.5 flex flex-col gap-1">
                  <h3 className="font-title text-title-md text-light-on-surface group-hover:text-light-primary">
                    {cat.label}
                  </h3>
                  <span className="font-mono text-xs text-light-on-surface-variant tabular-nums">
                    {count > 0 ? `${count} listed` : 'Coming soon'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {activeBanner && (
          <div className="glass-card-elevated rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-primary uppercase">Scheduled Studio Spotlight</span>
              <h3 className="font-title text-title-lg text-light-on-surface">{activeBanner.title}</h3>
              <p className="font-body text-body-md text-light-on-surface-variant">{activeBanner.subtitle}</p>
            </div>
            <GlassButton variant="primary" size="md" onClick={() => navigate(activeBanner.ctaRoute)}>
              {activeBanner.ctaLabel}
            </GlassButton>
          </div>
        )}
      </section>

      {/* R04 Best Sellers — Unified Liquid Glass ProductCard */}
      <section className="max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 pb-12 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-light-outline-variant/60 pb-4">
          <div>
            <span className="font-label text-label-sm text-light-primary uppercase">Customer Favourites</span>
            <h2 className="font-headline text-headline-lg text-light-on-surface mt-1">Best Sellers</h2>
          </div>
          <GlassButton variant="ghost" size="sm" onClick={() => navigate('shop')}>
            Browse Full Catalogue →
          </GlassButton>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {bestSellers.map((prod) => {
            const rating = getProductRating(prod.id);
            return (
              <ProductCard
                key={prod.id}
                product={prod}
                isWished={wishlist.includes(prod.id)}
                ratingAvg={rating.avg}
                ratingCount={rating.count}
                onOpen={() => navigate('product', { productId: prod.id })}
                onToggleWishlist={() => toggleWishlist(prod.id)}
                onAddToCart={() => addToCart(prod.id)}
              />
            );
          })}
        </div>
      </section>

      {/* R05 New Arrivals */}
      <section className="max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 pb-12 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-light-outline-variant/60 pb-4">
          <div>
            <span className="font-label text-label-sm text-light-primary uppercase">Fresh Studio Curations</span>
            <h2 className="font-headline text-headline-lg text-light-on-surface mt-1">New Arrivals</h2>
          </div>
          <GlassButton variant="ghost" size="sm" onClick={() => navigate('shop')}>
            Shop New Releases →
          </GlassButton>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {newArrivals.map((prod) => (
            <article
              key={prod.id}
              className="glass-card rounded-2xl overflow-hidden flex flex-col hover:-translate-y-0.5 transition-transform duration-200 group"
            >
              <div className="relative overflow-hidden aspect-[4/3]">
                <button
                  type="button"
                  onClick={() => navigate('product', { productId: prod.id })}
                  className="block w-full h-full cursor-pointer"
                >
                  <SmartImage
                    imageKey={prod.imageKey}
                    alt={prod.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </button>
                <span className="absolute top-3 left-3 rounded-lg bg-midnight-navy/80 backdrop-blur-md text-white px-2.5 py-1 font-label text-[11px] border border-white/20">
                  New Arrival
                </span>
              </div>
              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-primary">{prod.category}</span>
                  <h3 className="font-title text-title-md text-light-on-surface">{prod.name}</h3>
                  <p className="font-body text-xs text-light-on-surface-variant line-clamp-2">{prod.subtitle}</p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant/60">
                  <span className="font-mono text-title-md text-light-on-surface tabular-nums font-semibold">
                    {formatINR(prod.price)}
                  </span>
                  <GlassButton
                    variant="secondary"
                    size="xs"
                    onClick={() => navigate('product', { productId: prod.id })}
                  >
                    View Product
                  </GlassButton>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* R06 Featured Products — 4 Groups including exact AMMOGH™ + Optional 3D Spotlight */}
      <section className="glass-subtle border-y border-white/70 py-12">
        <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 flex flex-col gap-7">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <span className="font-label text-label-sm text-light-primary uppercase">Curated Collections</span>
              <h2 className="font-headline text-headline-lg text-light-on-surface mt-1">Featured Collections</h2>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {featuredGroups.map((g) => (
                <GlassButton
                  key={g}
                  variant={featuredGroupTab === g ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => {
                    setFeaturedGroupTab(g);
                    setSpotlight3D(false);
                  }}
                >
                  {g}
                </GlassButton>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {spotlightProd && (
              <div className="lg:col-span-6 glass-card-elevated rounded-2xl p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-primary uppercase">
                    {featuredGroupTab} Spotlight
                  </span>
                  <GlassButton
                    variant={spotlight3D ? 'primary' : 'secondary'}
                    size="xs"
                    onClick={() => setSpotlight3D((v) => !v)}
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {spotlight3D ? 'photo_camera' : '3d_rotation'}
                    </span>
                    <span>{spotlight3D ? 'Studio Photo' : 'Rotate in 3D'}</span>
                  </GlassButton>
                </div>

                {spotlight3D ? (
                  <div className="rounded-xl overflow-hidden border border-light-outline-variant bg-midnight-navy">
                    <LazyThreeViewer
                      kind={spotlightProd.threeModelKind ?? 'rudraksha'}
                      accentColor="#D8B45B"
                      heightClass="h-64 md:h-80"
                      fallback={
                        <SmartImage
                          imageKey={spotlightProd.imageKey}
                          alt={spotlightProd.name}
                          className="w-full h-64 md:h-80 rounded-xl object-cover"
                        />
                      }
                    />
                  </div>
                ) : (
                  <SmartImage
                    imageKey={spotlightProd.imageKey}
                    alt={spotlightProd.name}
                    className="w-full h-64 md:h-80 rounded-xl object-cover"
                  />
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-title text-title-lg text-light-on-surface">{spotlightProd.name}</h3>
                    <span className="font-mono text-mono-md text-light-primary tabular-nums font-semibold">
                      {formatINR(spotlightProd.price)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <GlassButton
                      variant="primary"
                      size="sm"
                      onClick={() => navigate('product', { productId: spotlightProd.id })}
                    >
                      Inspect Item
                    </GlassButton>
                    <GlassButton
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate('shop', { featuredGroup: featuredGroupTab, categoryFilter: 'All' })}
                    >
                      Collection →
                    </GlassButton>
                  </div>
                </div>
              </div>
            )}

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(groupProducts.length > 0 ? groupProducts : publishedProducts.slice(0, 2)).map((item) => (
                <article
                  key={item.id}
                  className="glass-card rounded-2xl p-4 flex flex-col justify-between gap-3 hover:-translate-y-0.5 transition-transform"
                >
                  <div className="flex items-center gap-3">
                    <SmartImage imageKey={item.imageKey} alt={item.name} className="w-16 h-16 rounded-xl object-cover shrink-0" />
                    <div className="min-w-0">
                      <span className="font-label text-[11px] text-light-primary uppercase">{item.brand ?? 'Studio'}</span>
                      <h4 className="font-title text-title-md text-light-on-surface truncate">{item.name}</h4>
                      <span className="font-mono text-sm text-light-on-surface-variant tabular-nums font-medium">
                        {formatINR(item.price)}
                      </span>
                    </div>
                  </div>
                  <GlassButton
                    variant="secondary"
                    size="sm"
                    fullWidth
                    onClick={() => navigate('product', { productId: item.id })}
                  >
                    Explore Variant &amp; Specs
                  </GlassButton>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* R07 Vaidik Vidhya Consultation Section */}
      <section className="max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-12 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="font-label text-label-sm text-light-primary uppercase">Vaidik Vidhya Practitioners</span>
            <h2 className="font-headline text-headline-lg text-light-on-surface mt-1">1-to-1 Consultations</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <GlassButton variant="secondary" size="sm" onClick={() => navigate('solar-system')}>
              3D Solar System Explorer →
            </GlassButton>
            <GlassButton variant="ghost" size="sm" onClick={() => navigate('navagraha')}>
              Navagraha Hub →
            </GlassButton>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {consultationServices
            .filter((s) => s.visible)
            .map((svc) => (
              <article
                key={svc.id}
                className="glass-card rounded-2xl p-6 flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-transform"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-sm text-light-primary uppercase tabular-nums">
                      {svc.durationMinutes} Mins
                    </span>
                    <span className="font-mono text-title-md text-light-on-surface tabular-nums font-semibold">
                      {formatINR(svc.price)}
                    </span>
                  </div>
                  <h3 className="font-title text-title-lg text-light-on-surface">{svc.id}</h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">{svc.description}</p>
                </div>
                <GlassButton
                  variant="primary"
                  size="md"
                  fullWidth
                  onClick={() => navigate('astrology', { consultationService: svc.id })}
                >
                  Book Consultation
                </GlassButton>
              </article>
            ))}
        </div>
      </section>

      {/* R08 Genuine Customer Reviews */}
      {approvedReviews.length > 0 && (
        <section className="max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 pb-12 flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="font-label text-label-sm text-light-primary uppercase">Real Customer Feedback</span>
              <h2 className="font-headline text-headline-lg text-light-on-surface mt-1">Customer Reviews</h2>
            </div>
            {avgRating && (
              <span className="rounded-xl glass-subtle px-4 py-2 font-mono text-mono-md tabular-nums text-light-primary font-semibold">
                {avgRating} ★ Average ({approvedReviews.length} approved reviews)
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {approvedReviews.slice(0, 3).map((rev) => (
              <article key={rev.id} className="glass-card rounded-2xl p-6 flex flex-col justify-between gap-3">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-mono-md text-antique-gold tabular-nums font-semibold">{rev.rating}</span>
                    {rev.verifiedPurchase && (
                      <span className="rounded-lg bg-success/10 text-success px-2.5 py-0.5 font-label text-[11px] font-semibold">
                        Verified Purchase
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant">“{rev.comment}”</p>
                </div>
                <div className="flex items-center justify-between text-xs font-mono text-light-on-surface-variant pt-3 border-t border-light-outline-variant/60">
                  <span className="font-title text-title-md text-light-on-surface">{rev.customerName}</span>
                  <span>{rev.date}</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* R09 Why Choose Us — Strictly honest admin-editable trust section */}
      <section className="glass-subtle border-y border-white/70 py-12">
        <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 flex flex-col gap-6">
          <div>
            <span className="font-label text-label-sm text-light-primary uppercase">Studio Commitments</span>
            <h2 className="font-headline text-headline-lg text-light-on-surface mt-1">Why Choose Astro Logical™</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {whyChooseUs
              .filter((w) => w.visible)
              .map((w) => (
                <div key={w.id} className="glass-card rounded-2xl p-5 flex items-start gap-4">
                  <span className="w-11 h-11 rounded-xl bg-light-primary-container/90 text-light-primary border border-white flex items-center justify-center shrink-0 shadow-sm">
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {w.icon}
                    </span>
                  </span>
                  <div className="flex flex-col gap-1">
                    <h3 className="font-title text-title-md text-light-on-surface">{w.title}</h3>
                    <p className="font-body text-body-md text-light-on-surface-variant">{w.description}</p>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </section>

      {/* R11 Homepage Newsletter + Knowledge Portal Links */}
      <section className="max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleNewsSubmit}
          className="lg:col-span-7 glass-card-elevated rounded-2xl p-6 md:p-8 flex flex-col gap-4"
        >
          <span className="font-label text-label-sm text-light-primary uppercase">Stay Connected</span>
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Join the ASTROVIDYA Dispatch List
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Choose what updates you receive: new lab-verified collections, festive offers, and Vedic guides.
          </p>
          <div className="flex flex-wrap gap-2.5 text-xs font-label text-light-on-surface">
            {['New products', 'Offers', 'New collections', 'Astrology & numerology updates'].map((topic) => (
              <label
                key={topic}
                className="inline-flex items-center gap-1.5 glass-subtle px-3 py-1.5 rounded-xl cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={topics.includes(topic)}
                  onChange={() =>
                    setTopics((prev) => (prev.includes(topic) ? prev.filter((x) => x !== topic) : [...prev, topic]))
                  }
                  className="rounded border-light-outline text-light-primary"
                />
                <span>{topic}</span>
              </label>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="flex-1 min-w-0">
              <GlassInput
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                required
              />
            </div>
            <GlassButton type="submit" variant="primary" size="md">
              Subscribe
            </GlassButton>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-body text-light-on-surface-variant cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="rounded border-light-outline text-light-primary"
            />
            <span>Consent to receive emails (unsubscribe link included in every email).</span>
          </label>
          {newsFeedback && (
            <p className={`font-mono text-mono-md ${newsFeedback.ok ? 'text-success' : 'text-error'}`}>{newsFeedback.msg}</p>
          )}
        </form>

        <div className="lg:col-span-5 glass-card rounded-2xl p-6 md:p-8 flex flex-col justify-between gap-4">
          <div>
            <span className="font-label text-label-sm text-light-primary uppercase">Knowledge &amp; Custom Orders</span>
            <h2 className="font-headline text-headline-md text-light-on-surface mt-1">Explore Tools &amp; Custom Sourcing</h2>
            <p className="font-body text-body-md text-light-on-surface-variant mt-2">
              Calculate your Mulank root number, inspect the 3D Solar System, or submit a made-to-order specification.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <GlassButton variant="secondary" size="sm" rounded="xl" onClick={() => navigate('navagraha')} className="justify-between">
              <span>Navagraha Hub</span>
              <span>→</span>
            </GlassButton>
            <GlassButton variant="secondary" size="sm" rounded="xl" onClick={() => navigate('solar-system')} className="justify-between">
              <span>3D Solar System</span>
              <span>→</span>
            </GlassButton>
            <GlassButton variant="secondary" size="sm" rounded="xl" onClick={() => navigate('numerology')} className="justify-between">
              <span>Mulank Calculator</span>
              <span>→</span>
            </GlassButton>
            <GlassButton variant="outline" size="sm" rounded="xl" onClick={() => navigate('product-on-demand')} className="justify-between">
              <span>Product on Demand</span>
              <span>→</span>
            </GlassButton>
          </div>
        </div>
      </section>
    </StorefrontLayout>
  );
};
