import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { PageRoute, ProductCategory } from '../types/store';
import { GlassButton } from './ui/GlassButton';
import { GlassInput } from './ui/GlassInput';

interface StorefrontLayoutProps {
  children: React.ReactNode;
  hideFooter?: boolean;
}

export const StorefrontLayout: React.FC<StorefrontLayoutProps> = ({ children, hideFooter = false }) => {
  const {
    route,
    navigate,
    cart,
    wishlist,
    products,
    categories,
    announcements,
    searchQuery,
    setSearchQuery,
    profile,
    whatsappConfig,
    subscribeNewsletter,
    lastMiniCartToast,
    dismissMiniCartToast,
  } = useStore();

  const [shopMenuOpen, setShopMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [waOpen, setWaOpen] = useState(false);
  const [waTopic, setWaTopic] = useState<'Product Guidance' | 'Order Status' | 'Payment & Refunds' | 'Consultation'>('Product Guidance');
  const [waNote, setWaNote] = useState('');

  // Footer Newsletter state
  const [footerEmail, setFooterEmail] = useState('');
  const [footerConsent, setFooterConsent] = useState(true);
  const [footerTopics, setFooterTopics] = useState<string[]>(['New products', 'Offers']);
  const [footerFeedback, setFooterFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const accountRef = useRef<HTMLDivElement>(null);
  const shopMenuRef = useRef<HTMLDivElement>(null);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const visibleCategories = categories.filter((c) => c.visible).sort((a, b) => a.order - b.order);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
      if (shopMenuRef.current && !shopMenuRef.current.contains(e.target as Node)) {
        setShopMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const searchResults = searchQuery.trim()
    ? products
        .filter((p) => p.publishStatus === 'published')
        .filter(
          (p) =>
            p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.graha.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))
        )
    : products.filter((p) => p.publishStatus === 'published').slice(0, 4);

  const goShopCategory = (cat: 'All' | ProductCategory, sub = '') => {
    setShopMenuOpen(false);
    setMobileMenuOpen(false);
    navigate('shop', { categoryFilter: cat, subcategoryFilter: sub, featuredGroup: '' });
  };

  const handleFooterNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!footerConsent) {
      setFooterFeedback({ ok: false, msg: 'Please tick the consent box to subscribe.' });
      return;
    }
    const res = subscribeNewsletter(footerEmail, footerTopics);
    setFooterFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) setFooterEmail('');
  };

  const toggleTopic = (topic: string) => {
    setFooterTopics((prev) => (prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]));
  };

  const waPresetReplies: Record<typeof waTopic, string> = {
    'Product Guidance': 'Share your preferred Mukhi, bead diameter (mm), or gemstone carat for studio lab guidance.',
    'Order Status': 'Share your #ALS order number to receive live Shiprocket AWB & QC tracking status.',
    'Payment & Refunds': 'Need help with a UPI retry, GST invoice copy, or 7-day sealed return? Message our billing desk.',
    Consultation: 'Book 1-to-1 Astrology, Numerology, Mobile Numerology, or Vastu with Acharya Maniesh RK Sharma.',
  };

  const waLinkHref = `https://wa.me/${whatsappConfig.phoneNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    `${whatsappConfig.defaultMessage} [${waTopic}]${waNote.trim() ? `: ${waNote.trim()}` : ''}`
  )}`;

  const navLinkClass = (active: boolean) =>
    `font-label text-label-sm whitespace-nowrap shrink-0 transition-all duration-150 px-3 py-1.5 rounded-full ${
      active
        ? 'bg-light-primary-container/90 text-light-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]'
        : 'text-light-on-surface-variant hover:text-light-primary hover:bg-white/60'
    }`;

  const activeAnnouncement = announcements.find((a) => a.active);

  return (
    <div className="min-h-screen flex flex-col text-light-on-surface pb-24 lg:pb-0">
      {activeAnnouncement && (
        <div className="bg-midnight-navy text-dark-on-surface text-center px-3 sm:px-6 py-2 font-label text-xs flex flex-wrap items-center justify-center gap-2 border-b border-white/10">
          <span>{activeAnnouncement.text}</span>
          {activeAnnouncement.linkLabel && activeAnnouncement.linkRoute && (
            <button
              type="button"
              onClick={() => navigate(activeAnnouncement.linkRoute!)}
              className="text-solar-gold underline hover:text-aqua font-semibold cursor-pointer"
            >
              {activeAnnouncement.linkLabel}
            </button>
          )}
        </div>
      )}

      {/* Sticky Liquid Glass Header */}
      <header className="sticky top-0 z-30 glass-header">
        <div className="max-w-[1320px] mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2 shrink-0 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-full pr-1 cursor-pointer min-w-0"
          >
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-aqua/25 to-light-primary-container border border-white/80 shadow-sm flex items-center justify-center text-light-primary shrink-0">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                wb_sunny
              </span>
            </span>
            <span className="font-headline text-title-md sm:text-title-lg text-light-on-surface whitespace-nowrap shrink-0">
              Astro Logical™
            </span>
          </button>

          {/* PRD Primary Nav: Home, Shop, Astrology, Numerology, Vastu, About Us, Contact Us, My Account, Cart */}
          <nav className="hidden xl:flex items-center gap-1.5" aria-label="Primary Navigation">
            <button type="button" onClick={() => navigate('home')} className={navLinkClass(route === 'home')}>
              Home
            </button>

            <div className="relative" ref={shopMenuRef}>
              <button
                type="button"
                onClick={() => setShopMenuOpen((v) => !v)}
                aria-expanded={shopMenuOpen}
                className={`${navLinkClass(['shop', 'product'].includes(route))} inline-flex items-center gap-0.5 cursor-pointer`}
              >
                <span>Shop</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  expand_more
                </span>
              </button>

              {shopMenuOpen && (
                <div className="absolute left-0 mt-3 w-[760px] max-w-[92vw] rounded-2xl glass-card-elevated p-5 z-50 max-h-[75vh] overflow-y-auto">
                  <div className="flex items-center justify-between border-b border-light-outline-variant/60 pb-3 mb-4">
                    <div>
                      <span className="font-label text-label-sm text-light-primary uppercase">
                        All {visibleCategories.length} Certified Collections
                      </span>
                      <p className="font-body text-xs text-light-on-surface-variant">
                        Browse lab-tested Rudraksh, Shivling, Shankh, Gemstones, Vastu &amp; bespoke items
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <GlassButton
                        variant="ghost"
                        size="xs"
                        onClick={() => {
                          setShopMenuOpen(false);
                          navigate('product-on-demand');
                        }}
                      >
                        Product on Demand →
                      </GlassButton>
                      <GlassButton variant="primary" size="xs" onClick={() => goShopCategory('All')}>
                        View All
                      </GlassButton>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    {visibleCategories.map((cat) => (
                      <div key={cat.id} className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => goShopCategory(cat.id)}
                          className="text-left font-title text-title-md text-light-on-surface hover:text-light-primary cursor-pointer"
                        >
                          {cat.label}
                        </button>
                        <ul className="flex flex-col gap-0.5">
                          {cat.subcategories.map((sub) => (
                            <li key={sub}>
                              <button
                                type="button"
                                onClick={() => goShopCategory(cat.id, sub)}
                                className="text-left font-body text-xs text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                              >
                                {sub}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('astrology', { consultationService: 'Astrology' })}
              className={navLinkClass(route === 'astrology' || route === 'navagraha' || route === 'solar-system')}
            >
              Astrology
            </button>

            <button
              type="button"
              onClick={() => navigate('numerology', { consultationService: 'Numerology' })}
              className={navLinkClass(route === 'numerology')}
            >
              Numerology
            </button>

            <button
              type="button"
              onClick={() => navigate('vastu', { consultationService: 'Vastu' })}
              className={navLinkClass(route === 'vastu')}
            >
              Vastu
            </button>

            <button type="button" onClick={() => navigate('about')} className={navLinkClass(route === 'about')}>
              About Us
            </button>

            <button type="button" onClick={() => navigate('contact')} className={navLinkClass(route === 'contact')}>
              Contact Us
            </button>

            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                aria-expanded={accountOpen}
                className={`${navLinkClass(['profile', 'orders', 'wishlist', 'product-on-demand'].includes(route))} inline-flex items-center gap-1 cursor-pointer`}
              >
                <span>My Account</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  expand_more
                </span>
              </button>

              {accountOpen && (
                <div className="absolute right-0 mt-3 w-72 rounded-2xl glass-card-elevated py-2 z-50">
                  <div className="px-4 py-2.5 border-b border-light-outline-variant/60 flex items-center justify-between gap-2">
                    <p className="font-label text-label-sm text-light-on-surface truncate">
                      {profile.isSignedIn ? `${profile.fullName} (${profile.authProvider})` : 'Guest Session'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        navigate('auth');
                      }}
                      className="font-label text-label-sm text-light-primary hover:underline shrink-0 cursor-pointer"
                    >
                      {profile.isSignedIn ? 'Switch' : 'Sign In / OTP'}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      navigate('profile');
                    }}
                    className="w-full px-4 py-2.5 text-left font-body text-body-md text-light-on-surface hover:bg-light-primary-container/70 flex items-center gap-2.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                      badge
                    </span>
                    Profile, Consultations &amp; Security
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      navigate('orders');
                    }}
                    className="w-full px-4 py-2.5 text-left font-body text-body-md text-light-on-surface hover:bg-light-primary-container/70 flex items-center gap-2.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                      receipt_long
                    </span>
                    My Orders, Invoices &amp; Returns
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      navigate('wishlist');
                    }}
                    className="w-full px-4 py-2.5 text-left font-body text-body-md text-light-on-surface hover:bg-light-primary-container/70 flex items-center gap-2.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                      favorite_border
                    </span>
                    My Wishlist ({wishlist.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      navigate('product-on-demand');
                    }}
                    className="w-full px-4 py-2.5 text-left font-body text-body-md text-light-on-surface hover:bg-light-primary-container/70 flex items-center gap-2.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                      handyman
                    </span>
                    Product on Demand
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      navigate('faq');
                    }}
                    className="w-full px-4 py-2.5 text-left font-body text-body-md text-light-on-surface hover:bg-light-primary-container/70 flex items-center gap-2.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                      help_outline
                    </span>
                    FAQ &amp; Policies
                  </button>
                  <div className="border-t border-light-outline-variant/60 mt-1 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        navigate('admin-login');
                      }}
                      className="w-full px-4 py-2.5 text-left font-label text-label-sm text-light-primary hover:bg-light-primary-container/70 flex items-center gap-2.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        admin_panel_settings
                      </span>
                      Studio Admin Portal
                    </button>
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Compact Symmetric Utility Cluster */}
          <div className="flex items-center gap-2 shrink-0">
            <GlassButton
              variant="secondary"
              size="icon"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search Catalogue"
              className="!min-h-[40px] !min-w-[40px]"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                search
              </span>
            </GlassButton>

            <GlassButton
              variant={route === 'cart' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => navigate('cart')}
              aria-label={`Cart with ${cartCount} items`}
              className="!min-h-[40px] px-3 sm:px-4"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                shopping_bag
              </span>
              <span className="hidden sm:inline">Cart</span>
              <span
                className={`inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full font-mono text-[11px] tabular-nums ${
                  route === 'cart' ? 'bg-white text-light-primary' : 'bg-light-primary text-white'
                }`}
              >
                {cartCount}
              </span>
            </GlassButton>

            <GlassButton
              variant="secondary"
              size="icon"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle Menu"
              className="xl:hidden !min-h-[40px] !min-w-[40px]"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </GlassButton>
          </div>
        </div>

        {/* Mobile / Tablet Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden glass-modal border-t border-white/60 px-4 py-4 flex flex-col gap-1.5 max-h-[80vh] overflow-y-auto rounded-b-2xl">
            {(
              [
                { label: 'Home', route: 'home' },
                { label: 'Shop All Products', route: 'shop' },
                { label: 'Astrology & Navagraha', route: 'astrology' },
                { label: '3D Solar System Explorer', route: 'solar-system' },
                { label: 'Numerology', route: 'numerology' },
                { label: 'Vastu', route: 'vastu' },
                { label: 'About Us', route: 'about' },
                { label: 'Contact Us', route: 'contact' },
                { label: 'My Account & Consultations', route: 'profile' },
                { label: 'My Orders & Invoices', route: 'orders' },
                { label: 'My Wishlist', route: 'wishlist' },
                { label: 'Product on Demand', route: 'product-on-demand' },
              ] as { label: string; route: PageRoute }[]
            ).map((item) => (
              <button
                key={item.route}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate(item.route);
                }}
                className={`text-left px-3.5 min-h-[44px] flex items-center rounded-xl font-label text-label-lg transition-colors ${
                  route === item.route
                    ? 'bg-light-primary text-light-on-primary shadow-sm'
                    : 'text-light-on-surface hover:bg-white/75'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="pt-2.5 mt-1 border-t border-light-outline-variant/60 grid grid-cols-2 gap-2">
              {visibleCategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => goShopCategory(c.id)}
                  className="text-left px-3 min-h-[40px] flex items-center rounded-xl glass-subtle font-label text-label-sm text-light-primary"
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick Search Bar Drawer */}
        {searchOpen && (
          <div className="border-t border-white/60 glass-card-elevated px-3 sm:px-6 lg:px-8 py-4">
            <div className="max-w-[1280px] mx-auto flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="flex-1 min-w-0">
                  <GlassInput
                    type="search"
                    leadingIcon="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search 5 Mukhi, 8mm, Pukhraj, Shri Yantra, Bracelet, or SKU..."
                  />
                </div>
                <div className="flex items-center gap-2">
                  <GlassButton
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate('shop');
                    }}
                  >
                    All Filters
                  </GlassButton>
                  <GlassButton variant="secondary" size="sm" onClick={() => setSearchOpen(false)}>
                    Close
                  </GlassButton>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {searchResults.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate('product', { productId: p.id });
                    }}
                    className="rounded-xl glass-card p-3 text-left hover:border-light-primary transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-light-on-surface truncate">{p.name}</p>
                      <p className="font-label text-label-sm text-light-on-surface-variant truncate">{p.category}</p>
                    </div>
                    <span className="font-mono text-mono-md text-light-primary tabular-nums shrink-0 font-semibold">
                      ₹{p.price.toLocaleString('en-IN')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Mini-cart add confirmation banner */}
      {lastMiniCartToast && (
        <div
          role="status"
          className="glass-subtle border-b border-light-primary/25 px-3 sm:px-6 py-2.5 text-light-on-primary-container"
        >
          <div className="max-w-[1280px] mx-auto flex flex-wrap items-center justify-between gap-3">
            <span className="font-body text-body-md font-medium">{lastMiniCartToast}</span>
            <div className="flex items-center gap-2">
              <GlassButton
                variant="primary"
                size="xs"
                onClick={() => {
                  dismissMiniCartToast();
                  navigate('cart');
                }}
              >
                View Cart &amp; Checkout
              </GlassButton>
              <GlassButton variant="ghost" size="xs" onClick={dismissMiniCartToast}>
                Continue Shopping
              </GlassButton>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col">{children}</div>

      {/* Liquid Glass Mobile Bottom Navigation Dock */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="lg:hidden fixed bottom-2.5 inset-x-3 z-30 glass-dock rounded-2xl h-[58px] px-1 grid grid-cols-5 items-center"
      >
        {(
          [
            { label: 'Home', icon: 'home', target: 'home' as PageRoute, active: route === 'home' },
            { label: 'Shop', icon: 'storefront', target: 'shop' as PageRoute, active: route === 'shop' || route === 'product' },
            { label: '3D Cosmos', icon: 'public', target: 'solar-system' as PageRoute, active: route === 'solar-system' || route === 'navagraha' },
            { label: 'Orders', icon: 'local_shipping', target: 'orders' as PageRoute, active: route === 'orders' },
            { label: 'Bag', icon: 'shopping_bag', target: 'cart' as PageRoute, active: route === 'cart', badge: cartCount },
          ]
        ).map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => navigate(item.target)}
            className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-xl transition-colors ${
              item.active ? 'text-light-primary font-semibold' : 'text-light-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {item.icon}
            </span>
            <span className="font-label text-[10px] leading-none">{item.label}</span>
            {typeof item.badge === 'number' && item.badge > 0 && (
              <span className="absolute top-1 right-2.5 min-w-4 h-4 px-1 rounded-full bg-light-primary text-white font-mono text-[10px] flex items-center justify-center tabular-nums">
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Persistent Floating WhatsApp Support Button & Assistant Drawer (R10) */}
      {whatsappConfig.enabled && (
        <div className="fixed bottom-20 lg:bottom-6 right-3 sm:right-5 z-40 flex flex-col items-end gap-3">
          {waOpen && (
            <div
              role="dialog"
              aria-label="WhatsApp Support Assistant"
              className="w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl glass-modal overflow-hidden flex flex-col"
            >
              <div className="bg-gradient-to-r from-light-primary to-deep-aqua text-white px-4 py-3 flex items-center justify-between gap-2">
                <div>
                  <p className="font-title text-title-md">Astro Logical™ WhatsApp Desk</p>
                  <p className="font-mono text-[11px] opacity-90">{whatsappConfig.supportHours}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setWaOpen(false)}
                  aria-label="Close WhatsApp Assistant"
                  className="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md">close</span>
                </button>
              </div>
              <div className="p-4 flex flex-col gap-3">
                <span className="font-label text-label-sm text-light-on-surface-variant">Select Enquiry Topic</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['Product Guidance', 'Order Status', 'Payment & Refunds', 'Consultation'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setWaTopic(t)}
                      className={`rounded-xl px-2.5 min-h-[38px] font-label text-[11px] text-left transition-all cursor-pointer ${
                        waTopic === t
                          ? 'bg-light-primary text-white shadow-sm'
                          : 'glass-subtle text-light-on-surface hover:bg-white'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <div className="rounded-xl glass-subtle p-3 font-body text-xs text-light-on-surface-variant">
                  {waPresetReplies[waTopic]}
                </div>
                <GlassInput
                  type="text"
                  value={waNote}
                  onChange={(e) => setWaNote(e.target.value)}
                  placeholder="Optional SKU, Order ID, or question..."
                />
                <div className="flex items-center gap-2">
                  <a
                    href={waLinkHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-success text-white min-h-[42px] px-4 font-label text-label-sm hover:opacity-95 whitespace-nowrap shadow-md"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      chat
                    </span>
                    Continue on WhatsApp
                  </a>
                  <GlassButton
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setWaOpen(false);
                      navigate('contact');
                    }}
                  >
                    Ticket
                  </GlassButton>
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setWaOpen((v) => !v)}
            aria-label="WhatsApp Support"
            className="inline-flex items-center gap-2 rounded-full bg-success text-white border border-white/40 px-4 min-h-[46px] shadow-[0_10px_28px_-6px_rgba(30,130,76,0.55)] hover:brightness-105 transition-transform active:scale-95 font-label text-label-sm whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              chat
            </span>
            <span className="hidden sm:inline">WhatsApp Help</span>
          </button>
        </div>
      )}

      {!hideFooter && (
        <footer className="glass-subtle border-t border-white/70 mt-auto">
          <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 border-b border-light-outline-variant/60">
            <div className="lg:col-span-4 flex flex-col gap-3">
              <span className="font-headline text-headline-md text-light-on-surface">Astro Logical™ Solutions</span>
              <p className="font-body text-body-md text-light-on-surface-variant">
                ASTROVIDYA — Authentic Rudraksh, untreated gemstones, Vastu geometry, and Vaidik Vidhya consultations from
                Muzaffarnagar, Uttar Pradesh.
              </p>
              <span className="font-mono text-xs text-light-on-surface-variant">
                Support: {whatsappConfig.supportHours}
              </span>
            </div>

            <div className="lg:col-span-3 grid grid-cols-2 gap-2 font-label text-label-sm text-light-on-surface-variant">
              <button type="button" onClick={() => navigate('shop')} className="text-left hover:text-light-primary py-1 cursor-pointer">
                Shop All
              </button>
              <button type="button" onClick={() => navigate('navagraha')} className="text-left hover:text-light-primary py-1 cursor-pointer">
                Navagraha Hub
              </button>
              <button type="button" onClick={() => navigate('solar-system')} className="text-left hover:text-light-primary py-1 cursor-pointer">
                3D Solar System
              </button>
              <button type="button" onClick={() => navigate('astrology')} className="text-left hover:text-light-primary py-1 cursor-pointer">
                Consultations
              </button>
              <button type="button" onClick={() => navigate('product-on-demand')} className="text-left hover:text-light-primary py-1 cursor-pointer">
                Product on Demand
              </button>
              <button type="button" onClick={() => navigate('journal')} className="text-left hover:text-light-primary py-1 cursor-pointer">
                Vedic Journal
              </button>
              <button type="button" onClick={() => navigate('about')} className="text-left hover:text-light-primary py-1 cursor-pointer">
                About Us
              </button>
              <button type="button" onClick={() => navigate('faq')} className="text-left hover:text-light-primary py-1 cursor-pointer">
                FAQ &amp; Help
              </button>
              <button type="button" onClick={() => navigate('orders')} className="text-left hover:text-light-primary py-1 cursor-pointer">
                Track Order
              </button>
              <button type="button" onClick={() => navigate('admin-login')} className="text-left text-light-primary hover:underline py-1 cursor-pointer">
                Admin Portal
              </button>
            </div>

            {/* R11 Newsletter Subscription in Footer */}
            <form onSubmit={handleFooterNewsletter} className="lg:col-span-5 flex flex-col gap-3">
              <span className="font-title text-title-md text-light-on-surface">Subscribe to Studio Updates</span>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1 min-w-0">
                  <GlassInput
                    type="email"
                    value={footerEmail}
                    onChange={(e) => setFooterEmail(e.target.value)}
                    placeholder="Enter your email address..."
                    required
                  />
                </div>
                <GlassButton type="submit" variant="primary" size="md">
                  Subscribe
                </GlassButton>
              </div>
              <div className="flex flex-wrap gap-3 text-xs font-body text-light-on-surface-variant">
                {['New products', 'Offers', 'New collections', 'Astrology & numerology updates'].map((t) => (
                  <label key={t} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={footerTopics.includes(t)}
                      onChange={() => toggleTopic(t)}
                      className="rounded border-light-outline text-light-primary"
                    />
                    <span>{t}</span>
                  </label>
                ))}
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-body text-light-on-surface-variant cursor-pointer">
                <input
                  type="checkbox"
                  checked={footerConsent}
                  onChange={(e) => setFooterConsent(e.target.checked)}
                  className="rounded border-light-outline text-light-primary"
                />
                <span>I agree to receive email updates (one-click unsubscribe in every email).</span>
              </label>
              {footerFeedback && (
                <p className={`font-mono text-xs ${footerFeedback.ok ? 'text-success' : 'text-error'}`}>{footerFeedback.msg}</p>
              )}
            </form>
          </div>

          <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-5 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="font-body text-xs text-light-on-surface-variant">
              © 2026 Astro Logical™ Solutions. Healthy · Vedic · Lifestyle.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 font-label text-label-sm text-light-on-surface-variant">
              <button type="button" onClick={() => navigate('legal', { legalDoc: 'privacy' })} className="hover:text-light-primary cursor-pointer">
                Privacy Policy
              </button>
              <button type="button" onClick={() => navigate('legal', { legalDoc: 'terms' })} className="hover:text-light-primary cursor-pointer">
                Terms &amp; Conditions
              </button>
              <button type="button" onClick={() => navigate('legal', { legalDoc: 'shipping' })} className="hover:text-light-primary cursor-pointer">
                Shipping Policy
              </button>
              <button type="button" onClick={() => navigate('legal', { legalDoc: 'refund' })} className="hover:text-light-primary cursor-pointer">
                Cancellation &amp; Refund
              </button>
              <button type="button" onClick={() => navigate('legal', { legalDoc: 'business-gst' })} className="hover:text-light-primary cursor-pointer">
                Business &amp; GST Details
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};
