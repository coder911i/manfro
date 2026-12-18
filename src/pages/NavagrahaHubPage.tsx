import React, { useState } from 'react';
import { SmartImage } from '../components/SmartImage';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { useStore } from '../context/StoreContext';
import { NAVAGRAHA_DATA } from '../data/seedData';

export const NavagrahaHubPage: React.FC = () => {
  const { navigate } = useStore();
  const [selectedKey, setSelectedKey] = useState<string>('surya');

  const active = NAVAGRAHA_DATA.find((g) => g.key === selectedKey) ?? NAVAGRAHA_DATA[0];

  return (
    <StorefrontLayout>
      {/* Cosmic Midnight-Navy & Liquid Glass Dark Interactive Navagraha Stage */}
      <section className="relative bg-midnight-navy text-dark-on-surface py-10 md:py-14 border-b border-dark-outline-variant overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-aqua/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-1/4 w-96 h-96 rounded-full bg-solar-gold/10 blur-3xl"
        />
        <div className="relative z-10 max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 flex flex-col gap-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="font-label text-label-sm text-solar-gold uppercase tracking-wider">
                Lahiri Ayanamsa · Jyotish Shastra
              </span>
              <h1 className="font-display text-display-md-mobile md:text-display-md text-dark-on-surface mt-1">
                The Nine Navagraha
              </h1>
              <p className="font-body text-body-md text-dark-on-surface-variant mt-2 max-w-2xl">
                Explore each celestial graha, its Beej mantra, ruling day, and recommended authentic Vedic Ratna or
                Rudraksha.
              </p>
            </div>
            <GlassButton variant="gold" size="md" onClick={() => navigate('solar-system')} className="self-start">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                3d_rotation
              </span>
              Launch 3D Solar System
            </GlassButton>
          </div>

          {/* 9 Graha Selector Tabs */}
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5" role="tablist" aria-label="Select a Navagraha">
            {NAVAGRAHA_DATA.map((graha) => {
              const isSelected = graha.key === selectedKey;
              return (
                <button
                  key={graha.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedKey(graha.key)}
                  className={`rounded-xl border px-3 py-3 text-center flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-solar-gold bg-solar-gold/15 shadow-[0_0_24px_-6px_rgba(245,196,81,0.5)]'
                      : 'border-white/15 bg-white/5 hover:border-solar-gold/60 hover:bg-white/10'
                  }`}
                >
                  <span className={`w-3.5 h-3.5 rounded-full ${graha.dotColorClass}`} />
                  <span
                    className={`font-label text-label-sm ${isSelected ? 'text-solar-gold' : 'text-dark-on-surface'}`}
                  >
                    {graha.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Graha Detail Card */}
          <div className="glass-panel-dark rounded-2xl p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-solar-gold/15 border border-solar-gold/30 text-solar-gold px-3 py-1 font-label text-label-sm">
                  {active.tag}
                </span>
                <span className="font-mono text-mono-md text-dark-on-surface-variant">{active.metal}</span>
              </div>
              <h2 className="font-display text-display-md-mobile md:text-display-md text-dark-on-surface">
                {active.title}
              </h2>
              <p className="font-body text-body-lg text-dark-on-surface-variant">{active.desc}</p>
              <div className="rounded-xl bg-white/5 border border-white/15 p-4">
                <span className="font-label text-label-sm text-solar-gold uppercase tracking-wider">Vedic Beej Mantra</span>
                <p className="font-mono text-mono-md text-dark-on-surface mt-1">{active.mantra}</p>
              </div>
            </div>

            <div className="lg:col-span-5 glass-card-elevated rounded-2xl text-light-on-surface p-5 flex items-center gap-4">
              <SmartImage
                imageKey={active.imageKey}
                alt={active.prodName}
                className="w-24 h-24 rounded-xl object-cover shrink-0 border border-white/80"
              />
              <div className="flex flex-col gap-1.5 min-w-0">
                <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">Aligned Product</span>
                <h3 className="font-title text-title-md text-light-on-surface">{active.prodName}</h3>
                <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                  {active.prodPrice}
                </span>
                <GlassButton
                  variant="primary"
                  size="xs"
                  onClick={() => navigate('product', { productId: active.prodId })}
                  className="mt-1 self-start"
                >
                  View Product
                  <span className="material-symbols-outlined text-label-sm" aria-hidden="true">
                    arrow_forward
                  </span>
                </GlassButton>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Light Liquid Glass Complementary Remedies Grid */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-10 md:py-12 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">Curated By Graha</span>
            <h2 className="font-headline text-headline-lg text-light-on-surface mt-1">
              Essential Planetary Artifacts
            </h2>
          </div>
          <GlassButton variant="secondary" size="sm" onClick={() => navigate('shop')} className="self-start sm:self-auto">
            Browse Full Catalog
          </GlassButton>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="glass-card rounded-2xl overflow-hidden flex flex-col">
            <SmartImage
              imageKey="yellowSapphire"
              alt="Ceylon Yellow Sapphire for Guru"
              className="w-full h-52 object-cover"
            />
            <div className="p-5 flex flex-col gap-2 flex-1">
              <span className="font-label text-label-sm text-light-primary">Guru (Jupiter)</span>
              <h3 className="font-title text-title-lg text-light-on-surface">Ceylon Yellow Sapphire</h3>
              <p className="font-body text-body-md text-light-on-surface-variant flex-1">
                Enhances wisdom, dharma, and auspicious fortune.
              </p>
              <GlassButton
                variant="outline"
                size="sm"
                onClick={() => navigate('product', { productId: 'prod-pukhraj' })}
                className="mt-2 self-start"
              >
                Explore Pukhraj
              </GlassButton>
            </div>
          </article>

          <article className="glass-card rounded-2xl overflow-hidden flex flex-col">
            <SmartImage
              imageKey="blueSapphire"
              alt="Natural Blue Sapphire for Shani"
              className="w-full h-52 object-cover"
            />
            <div className="p-5 flex flex-col gap-2 flex-1">
              <span className="font-label text-label-sm text-light-primary">Shani (Saturn)</span>
              <h3 className="font-title text-title-lg text-light-on-surface">Natural Blue Sapphire</h3>
              <p className="font-body text-body-md text-light-on-surface-variant flex-1">
                Supports discipline, clarity, and karmic balance.
              </p>
              <GlassButton
                variant="outline"
                size="sm"
                onClick={() => navigate('product', { productId: 'prod-neelam' })}
                className="mt-2 self-start"
              >
                Explore Neelam
              </GlassButton>
            </div>
          </article>

          <article className="glass-card rounded-2xl overflow-hidden flex flex-col">
            <SmartImage
              imageKey="shriYantra"
              alt="Copper Shri Yantra for Shukra"
              className="w-full h-52 object-cover"
            />
            <div className="p-5 flex flex-col gap-2 flex-1">
              <span className="font-label text-label-sm text-light-primary">Shukra (Venus)</span>
              <h3 className="font-title text-title-lg text-light-on-surface">Panchdhatu Shri Yantra</h3>
              <p className="font-body text-body-md text-light-on-surface-variant flex-1">
                Sacred geometry for harmony and abundance.
              </p>
              <GlassButton
                variant="outline"
                size="sm"
                onClick={() => navigate('product', { productId: 'prod-yantra' })}
                className="mt-2 self-start"
              >
                Explore Yantra
              </GlassButton>
            </div>
          </article>
        </div>
      </main>
    </StorefrontLayout>
  );
};
