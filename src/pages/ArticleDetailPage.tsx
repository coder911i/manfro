import React from 'react';
import { SmartImage } from '../components/SmartImage';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seedData';

export const ArticleDetailPage: React.FC = () => {
  const { articles, selectedArticleSlug, products, navigate } = useStore();
  const article = articles.find((a) => a.slug === selectedArticleSlug) ?? articles[0];
  const relatedProduct = products.find((p) => p.id === article.relatedProductId) ?? products[0];

  return (
    <StorefrontLayout>
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        {/* Article Body */}
        <article className="lg:col-span-8 flex flex-col gap-6 min-w-0">
          <GlassButton
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => navigate('journal')}
            className="self-start px-3"
          >
            <span className="material-symbols-outlined text-label-sm" aria-hidden="true">
              arrow_back
            </span>
            Back to Vedic Journal
          </GlassButton>

          <header className="flex flex-col gap-3">
            <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
              {article.categoryLabel} · {article.readTime}
            </span>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface">
              {article.title}
            </h1>
            <div className="flex flex-wrap items-center gap-3 font-mono text-mono-md text-light-on-surface-variant">
              <span>By {article.author}</span>
              <span>·</span>
              <span>ISO 9001 Lab Standard</span>
            </div>
          </header>

          <div className="glass-card rounded-2xl p-1.5 sm:p-2">
            <SmartImage
              imageKey={article.imageKey}
              alt={article.title}
              className="w-full h-64 sm:h-72 md:h-96 rounded-xl object-cover"
            />
          </div>

          <div className="glass-card rounded-2xl p-5 sm:p-7 flex flex-col gap-5 font-body text-body-lg text-light-on-surface">
            <p className="text-light-on-surface-variant">{article.excerpt}</p>

            {article.sections.map((sec) => (
              <div key={sec.heading} className="flex flex-col gap-2">
                <h2 className="font-headline text-headline-md text-light-on-surface pt-2">{sec.heading}</h2>
                <p className="text-light-on-surface-variant">{sec.body}</p>
              </div>
            ))}

            <div className="glass-subtle rounded-xl p-5 sm:p-6 flex flex-col gap-2 my-1">
              <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
                Lab Assurance
              </span>
              <p className="font-body text-body-md text-light-on-surface">{article.callout}</p>
            </div>
          </div>
        </article>

        {/* Sidebar: Related Product */}
        <aside className="lg:col-span-4 flex flex-col gap-6">
          <div className="lg:sticky lg:top-28 glass-card-elevated rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
            <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
              Featured in This Guide
            </span>
            <SmartImage
              imageKey={relatedProduct.imageKey}
              alt={relatedProduct.name}
              className="w-full h-48 rounded-xl object-cover"
            />
            <h2 className="font-title text-title-lg text-light-on-surface">{relatedProduct.name}</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">{relatedProduct.description}</p>
            <span className="font-mono text-title-md text-light-on-surface tabular-nums font-semibold">
              {formatINR(relatedProduct.price)}
            </span>
            <GlassButton
              type="button"
              fullWidth
              variant="primary"
              onClick={() => navigate('product', { productId: relatedProduct.id })}
            >
              View Product &amp; Lab Report
            </GlassButton>
          </div>
        </aside>
      </main>
    </StorefrontLayout>
  );
};
