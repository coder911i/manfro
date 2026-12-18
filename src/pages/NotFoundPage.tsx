import React from 'react';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { useStore } from '../context/StoreContext';

export const NotFoundPage: React.FC = () => {
  const { navigate, categories } = useStore();

  return (
    <StorefrontLayout>
      <section className="max-w-4xl mx-auto px-4 md:px-10 py-16 text-center flex flex-col items-center gap-6">
        <span className="font-mono text-mono-md text-light-primary uppercase tracking-widest">
          404 · Page Not Found
        </span>
        <h1 className="font-headline text-display-md text-light-on-surface">
          We Could Not Locate That Page
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant max-w-xl">
          The link may have moved or contains a typo. Return to the storefront or jump directly to one of our certified collections below.
        </p>

        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="rounded-lg bg-light-primary text-light-on-primary px-6 py-3 font-label text-label-lg"
          >
            Go to Homepage
          </button>
          <button
            type="button"
            onClick={() => navigate('shop')}
            className="rounded-lg border border-light-outline-variant px-6 py-3 font-label text-label-lg text-light-on-surface"
          >
            Explore All Categories
          </button>
          <button
            type="button"
            onClick={() => navigate('astrology')}
            className="rounded-lg border border-light-outline-variant px-6 py-3 font-label text-label-lg text-light-on-surface"
          >
            Book Consultation
          </button>
        </div>

        <div className="w-full pt-6 border-t border-light-outline-variant">
          <h2 className="font-label text-label-md uppercase tracking-wider text-light-on-surface-variant mb-4">
            Studio Collections
          </h2>
          <div className="flex flex-wrap justify-center gap-2">
            {categories
              .filter((c) => c.visible)
              .map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate('shop', { categoryFilter: cat.id, subcategoryFilter: '' })}
                  className="rounded-lg bg-light-surface border border-light-outline-variant px-4 py-2 font-label text-label-md text-light-on-surface hover:border-light-primary"
                >
                  {cat.label}
                </button>
              ))}
          </div>
        </div>
      </section>
    </StorefrontLayout>
  );
};
