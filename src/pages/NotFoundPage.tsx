import React from 'react';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { useStore } from '../context/StoreContext';

export const NotFoundPage: React.FC = () => {
  const { navigate, categories } = useStore();

  return (
    <StorefrontLayout>
      <section className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="glass-card-elevated rounded-2xl p-6 sm:p-10 text-center flex flex-col items-center gap-6">
          <span className="font-mono text-mono-md text-light-primary uppercase tracking-widest tabular-nums">
            404 · Page Not Found
          </span>
          <h1 className="font-headline text-display-md-mobile sm:text-display-md text-light-on-surface">
            We Could Not Locate That Page
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant max-w-xl">
            The link may have moved or contains a typo. Return to the storefront or jump directly to one of our certified
            collections below.
          </p>

          <div className="flex flex-wrap justify-center gap-3">
            <GlassButton type="button" size="lg" variant="primary" onClick={() => navigate('home')}>
              Go to Homepage
            </GlassButton>
            <GlassButton type="button" size="lg" variant="secondary" onClick={() => navigate('shop')}>
              Explore All Categories
            </GlassButton>
            <GlassButton type="button" size="lg" variant="outline" onClick={() => navigate('astrology')}>
              Book Consultation
            </GlassButton>
          </div>

          <div className="w-full pt-6 border-t border-light-outline-variant/70">
            <h2 className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant mb-4">
              Studio Collections
            </h2>
            <div className="flex flex-wrap justify-center gap-2">
              {categories
                .filter((c) => c.visible)
                .map((cat) => (
                  <GlassButton
                    key={cat.id}
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => navigate('shop', { categoryFilter: cat.id, subcategoryFilter: '' })}
                  >
                    {cat.label}
                  </GlassButton>
                ))}
            </div>
          </div>
        </div>
      </section>
    </StorefrontLayout>
  );
};
