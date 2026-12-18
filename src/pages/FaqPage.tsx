import React, { useState } from 'react';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassInput } from '../components/ui/GlassInput';
import { useStore } from '../context/StoreContext';

export const FaqPage: React.FC = () => {
  const { faqItems, navigate, settings } = useStore();
  const [activeTab, setActiveTab] = useState<'faq' | 'shipping' | 'returns' | 'privacy'>('faq');
  const [openIdx, setOpenIdx] = useState<number>(0);
  const [search, setSearch] = useState('');

  const visibleFaqs = faqItems.filter((item) => item.visible);
  const filteredFaqs = visibleFaqs.filter(
    (item) =>
      item.question.toLowerCase().includes(search.toLowerCase()) ||
      item.answer.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase())
  );

  const tabs: { id: 'faq' | 'shipping' | 'returns' | 'privacy'; label: string }[] = [
    { id: 'faq', label: 'Product & Certification FAQ' },
    { id: 'shipping', label: 'Shipping Policy' },
    { id: 'returns', label: 'Returns & Refunds' },
    { id: 'privacy', label: 'Privacy & Legal' },
  ];

  return (
    <StorefrontLayout>
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col gap-8 sm:gap-10">
        {/* Hero & Search */}
        <section className="glass-card-elevated rounded-2xl p-5 sm:p-8 md:p-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
              Customer Assurance
            </span>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface mt-1">
              Frequently Asked Questions &amp; Policies
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant mt-2">
              Clear, verifiable answers on ISO 9001 lab certificates, Shiprocket insured shipping, 7-day returns, and
              Vedic product care.
            </p>
          </div>
          <div className="w-full md:w-80">
            <GlassInput
              id="faq-search"
              type="search"
              leadingIcon="search"
              aria-label="Search FAQs"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (activeTab !== 'faq') setActiveTab('faq');
              }}
              placeholder="Search questions or categories..."
              className="rounded-full"
            />
          </div>
        </section>

        {/* Policy Tabs */}
        <section aria-label="FAQ and Policy Sections" className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant/70 pb-4" role="tablist">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <GlassButton
                  key={tab.id}
                  type="button"
                  size="sm"
                  role="tab"
                  aria-selected={active}
                  variant={active ? 'primary' : 'secondary'}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </GlassButton>
              );
            })}
          </div>

          {activeTab === 'faq' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
              <div className="lg:col-span-8 flex flex-col gap-3">
                {filteredFaqs.length === 0 ? (
                  <div className="glass-card rounded-2xl p-8 text-center">
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      No FAQ items matched “{search}”.
                    </p>
                  </div>
                ) : (
                  filteredFaqs.map((item, idx) => {
                    const isOpen = openIdx === idx;
                    return (
                      <div key={item.id} className="glass-card rounded-2xl overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                          className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left font-title text-title-md text-light-on-surface hover:bg-white/60 transition-colors min-h-[56px]"
                        >
                          <span>
                            <span className="font-label text-label-sm text-light-primary uppercase block mb-0.5">
                              {item.category}
                            </span>
                            {item.question}
                          </span>
                          <span
                            className={`material-symbols-outlined text-title-md text-light-primary shrink-0 transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          >
                            expand_more
                          </span>
                        </button>
                        {isOpen && (
                          <div className="px-5 sm:px-6 pb-5 font-body text-body-md text-light-on-surface-variant border-t border-light-outline-variant/60 pt-3">
                            {item.answer}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <aside className="lg:col-span-4 glass-card-elevated rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-6 self-start">
                <div>
                  <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
                    Need Direct Help?
                  </span>
                  <h2 className="font-headline text-headline-md text-light-on-surface mt-1">
                    Speak with Our Studio
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant mt-2">
                    Have a question about an order, bracelet sizing, or lab report? Reach our Muzaffarnagar studio directly.
                  </p>
                </div>
                <div className="flex flex-col gap-2.5">
                  <GlassButton type="button" fullWidth variant="primary" onClick={() => navigate('contact')}>
                    Contact Support
                  </GlassButton>
                  <GlassButton
                    type="button"
                    fullWidth
                    variant="outline"
                    onClick={() => navigate('legal', { legalDoc: 'business-gst' })}
                  >
                    Business &amp; GST Info
                  </GlassButton>
                </div>
              </aside>
            </div>
          )}

          {activeTab === 'shipping' && (
            <div className="glass-card rounded-2xl p-5 sm:p-8 flex flex-col gap-4">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Shipping &amp; Insured Delivery Policy
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Orders ship from {settings.dispatchAddress} ({settings.shippingSla}) via Shiprocket integrated couriers.
              </p>
              <GlassButton
                type="button"
                variant="primary"
                onClick={() => navigate('legal', { legalDoc: 'shipping' })}
                className="self-start"
              >
                Read Full Shipping Policy
              </GlassButton>
            </div>
          )}

          {activeTab === 'returns' && (
            <div className="glass-card rounded-2xl p-5 sm:p-8 flex flex-col gap-4">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                7-Day Return &amp; Replacement Policy
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Unworn items with intact tamper-evident seals and original lab certificates (where issued) may be returned
                within 7 days of delivery. Approved refunds are credited within 3–5 business days.
              </p>
              <GlassButton
                type="button"
                variant="primary"
                onClick={() => navigate('legal', { legalDoc: 'refund' })}
                className="self-start"
              >
                Read Full Cancellation &amp; Refund Policy
              </GlassButton>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="glass-card rounded-2xl p-5 sm:p-8 flex flex-col gap-4">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Privacy Policy &amp; Terms of Service
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Customer contact and birth details are protected under our Privacy Policy. Legal inquiries:{' '}
                {settings.supportEmail}.
              </p>
              <GlassButton
                type="button"
                variant="primary"
                onClick={() => navigate('legal', { legalDoc: 'privacy' })}
                className="self-start"
              >
                Open Legal Center
              </GlassButton>
            </div>
          )}
        </section>
      </main>
    </StorefrontLayout>
  );
};
