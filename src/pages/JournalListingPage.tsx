import React, { useState } from 'react';
import { SmartImage } from '../components/SmartImage';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { useStore } from '../context/StoreContext';

export const JournalListingPage: React.FC = () => {
  const { articles, navigate } = useStore();
  const [catFilter, setCatFilter] = useState<'all' | 'rudraksha' | 'gemstones' | 'rituals'>('all');

  const liveArticles = articles.filter((a) => a.status === 'Live');
  const filtered = catFilter === 'all' ? liveArticles : liveArticles.filter((a) => a.category === catFilter);
  const featured = filtered.find((a) => a.featured) ?? filtered[0];
  const gridArticles = filtered.filter((a) => a.id !== featured?.id);

  const filters: { id: 'all' | 'rudraksha' | 'gemstones' | 'rituals'; label: string }[] = [
    { id: 'all', label: 'All Articles' },
    { id: 'rudraksha', label: 'Rudraksha' },
    { id: 'gemstones', label: 'Gemstones' },
    { id: 'rituals', label: 'Rituals' },
  ];

  return (
    <StorefrontLayout>
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col gap-8 sm:gap-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
              Editorial &amp; Research
            </span>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface mt-1">
              The Vedic Journal
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant mt-2 max-w-2xl">
              Evidence-based guides on Rudraksha verification, Ratna certification, and traditional rituals by Maniesh RK
              Sharma.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {filters.map((f) => {
              const active = catFilter === f.id;
              return (
                <GlassButton
                  key={f.id}
                  type="button"
                  size="sm"
                  variant={active ? 'primary' : 'secondary'}
                  onClick={() => setCatFilter(f.id)}
                >
                  {f.label}
                </GlassButton>
              );
            })}
          </div>
        </div>

        {/* Featured Article */}
        {featured && (
          <article className="glass-card-elevated rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-6 overflow-hidden">
              <SmartImage
                imageKey={featured.imageKey}
                alt={featured.title}
                className="w-full h-64 sm:h-72 lg:h-full object-cover"
              />
            </div>
            <div className="lg:col-span-6 p-5 sm:p-8 md:p-10 flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-3">
                <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
                  Featured Guide · {featured.readTime}
                </span>
                <h2 className="font-display text-display-md-mobile md:text-headline-lg text-light-on-surface">
                  {featured.title}
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">{featured.excerpt}</p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-light-outline-variant/70">
                <span className="font-mono text-mono-md text-light-on-surface-variant">By {featured.author}</span>
                <GlassButton
                  type="button"
                  variant="primary"
                  onClick={() => navigate('article', { articleSlug: featured.slug })}
                >
                  Read Article
                </GlassButton>
              </div>
            </div>
          </article>
        )}

        {/* Article Grid */}
        {gridArticles.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {gridArticles.map((article) => (
              <article
                key={article.id}
                className="glass-card rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
              >
                <SmartImage
                  imageKey={article.imageKey}
                  alt={article.title}
                  className="w-full h-48 object-cover"
                />
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="flex flex-col gap-2">
                    <span className="font-label text-label-sm text-light-primary uppercase">
                      {article.categoryLabel} · {article.readTime}
                    </span>
                    <h3 className="font-title text-title-lg text-light-on-surface">{article.title}</h3>
                    <p className="font-body text-body-md text-light-on-surface-variant">{article.excerpt}</p>
                  </div>
                  <GlassButton
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => navigate('article', { articleSlug: article.slug })}
                    className="self-start"
                  >
                    Read Full Guide
                  </GlassButton>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </StorefrontLayout>
  );
};
