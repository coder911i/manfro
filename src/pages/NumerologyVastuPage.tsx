import React, { useState } from 'react';
import { SmartImage } from '../components/SmartImage';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassInput } from '../components/ui/GlassInput';
import { useStore } from '../context/StoreContext';
import { MULANK_DATA } from '../data/seedData';

export const NumerologyVastuPage: React.FC = () => {
  const { navigate, route } = useStore();
  const [selectedNum, setSelectedNum] = useState<string>('1');
  const [birthDay, setBirthDay] = useState<string>('');
  const [mobileInput, setMobileInput] = useState<string>('9876543210');

  const info = MULANK_DATA[selectedNum] ?? MULANK_DATA['1'];

  const handleCalculateBirthDay = (val: string) => {
    setBirthDay(val);
    if (!val) return;
    const day = Number(val.split('-')[2]);
    if (!day) return;
    let root = day;
    while (root > 9) {
      root = String(root)
        .split('')
        .reduce((a, b) => a + Number(b), 0);
    }
    setSelectedNum(String(root));
  };

  const computeMobileCompound = (numStr: string) => {
    const digits = numStr.replace(/\D/g, '').split('').map(Number);
    if (digits.length === 0) return { compound: 0, root: 0 };
    const compound = digits.reduce((s, d) => s + d, 0);
    let root = compound;
    while (root > 9) {
      root = String(root).split('').reduce((s, d) => s + Number(d), 0);
    }
    return { compound, root };
  };

  const mobileCalc = computeMobileCompound(mobileInput);

  return (
    <StorefrontLayout>
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-8 md:py-10 flex flex-col gap-10 md:gap-12">
        {/* Intro */}
        <section className="glass-card-elevated rounded-2xl p-6 md:p-10 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl flex flex-col gap-3">
            <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
              {route === 'vastu' ? 'Vastu Shastra & Spatial Energy' : 'Sacred Numbers & Spatial Harmony'}
            </span>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface">
              {route === 'vastu' ? 'Vastu Shastra Advisory & Spatial Remedies' : 'Numerology, Mobile Ank & Vastu Guide'}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Discover how Vedic Ank Jyotish (Mulank, Bhagyank &amp; Mobile Number Totals) and Vastu directional alignment
              pair with crystals, Yantras, and sacred artifacts. Book a private Vaidik consultation for personalized guidance.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <GlassButton
              variant="primary"
              size="md"
              onClick={() => navigate('astrology', { consultationService: route === 'vastu' ? 'Vastu' : 'Numerology' })}
            >
              Book {route === 'vastu' ? 'Vastu' : 'Numerology'} Consultation
            </GlassButton>
            <GlassButton
              variant="outline"
              size="md"
              onClick={() => navigate('astrology', { consultationService: 'Mobile Numerology' })}
            >
              Book Mobile Numerology
            </GlassButton>
          </div>
        </section>

        {/* Interactive Mulank + Mobile Numerology Calculator */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="glass-card rounded-2xl p-6 flex flex-col gap-4">
              <h2 className="font-headline text-headline-md text-light-on-surface">Find Your Mulank (Birth Number)</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Select your birth-day root number (1–9) or pick your birth date to view its ruling planet and recommended
                artifact.
              </p>
              <GlassInput
                label="Quick Date Calculator"
                type="date"
                value={birthDay}
                onChange={(e) => handleCalculateBirthDay(e.target.value)}
                className="font-mono"
              />
              <div className="grid grid-cols-3 gap-2.5">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => {
                  const active = selectedNum === n;
                  return (
                    <GlassButton
                      key={n}
                      variant={active ? 'primary' : 'secondary'}
                      rounded="xl"
                      size="md"
                      onClick={() => setSelectedNum(n)}
                      className="font-mono tabular-nums"
                    >
                      {n}
                    </GlassButton>
                  );
                })}
              </div>
            </div>

            <div className="glass-card rounded-2xl p-6 flex flex-col gap-3">
              <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">Mobile Numerology Helper</span>
              <h3 className="font-title text-title-lg text-light-on-surface">Instant Mobile Digit Sum</h3>
              <GlassInput
                type="tel"
                maxLength={10}
                value={mobileInput}
                onChange={(e) => setMobileInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit mobile number"
                className="font-mono tabular-nums"
              />
              <div className="glass-subtle rounded-xl p-3.5 flex items-center justify-between gap-2">
                <span className="font-body text-body-md tabular-nums">
                  Compound: <strong className="font-mono">{mobileCalc.compound}</strong> · Root:{' '}
                  <strong className="font-mono text-light-primary">{mobileCalc.root}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => navigate('astrology', { consultationService: 'Mobile Numerology' })}
                  className="font-label text-label-sm text-light-primary hover:underline cursor-pointer"
                >
                  Full Report &rarr;
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 glass-card-elevated bg-light-primary-container/80 border-light-primary/25 rounded-2xl p-6 md:p-8 flex flex-col gap-4">
            <span className="font-label text-label-sm text-light-on-primary-container uppercase tracking-wider">{info.planet}</span>
            <h3 className="font-headline text-headline-lg text-light-on-primary-container">{info.title}</h3>
            <p className="font-body text-body-md text-light-on-primary-container">{info.desc}</p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <GlassButton
                variant="primary"
                size="md"
                onClick={() => navigate('shop', { searchQuery: info.productQuery })}
              >
                Shop Matching Artifacts
              </GlassButton>
              <GlassButton
                variant="secondary"
                size="md"
                onClick={() => navigate('astrology', { consultationService: 'Numerology' })}
              >
                Book Numerology Reading
              </GlassButton>
            </div>
          </div>
        </section>

        {/* Vastu Directional Zones */}
        <section className="flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">Spatial Energy</span>
              <h2 className="font-headline text-headline-lg text-light-on-surface mt-1">
                Vastu Zones &amp; Recommended Placements
              </h2>
            </div>
            <GlassButton
              variant="outline"
              size="sm"
              onClick={() => navigate('astrology', { consultationService: 'Vastu' })}
            >
              Schedule Home / Office Vastu Audit
            </GlassButton>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <article className="glass-card rounded-2xl p-6 flex flex-col gap-3">
              <span className="font-mono text-mono-md text-light-primary">North-East (Ishan)</span>
              <h3 className="font-title text-title-lg text-light-on-surface">Meditation &amp; Water Element</h3>
              <p className="font-body text-body-md text-light-on-surface-variant flex-1">
                Keep light, serene, and clutter-free. Ideal for Dakshinavarti Shankh and Tulsi altars.
              </p>
              <SmartImage
                imageKey="shankh"
                alt="Dakshinavarti Shankh for North-East Vastu"
                className="w-full h-40 rounded-xl object-cover mt-2"
              />
            </article>

            <article className="glass-card rounded-2xl p-6 flex flex-col gap-3">
              <span className="font-mono text-mono-md text-light-primary">North (Kuber Sthan)</span>
              <h3 className="font-title text-title-lg text-light-on-surface">Prosperity &amp; Career Flow</h3>
              <p className="font-body text-body-md text-light-on-surface-variant flex-1">
                Place a handcrafted Crystal Tree or Panchdhatu Shri Yantra facing East or North.
              </p>
              <SmartImage
                imageKey="crystalTree"
                alt="Crystal Tree for North Vastu"
                className="w-full h-40 rounded-xl object-cover mt-2"
              />
            </article>

            <article className="glass-card rounded-2xl p-6 flex flex-col gap-3">
              <span className="font-mono text-mono-md text-light-primary">Center (Brahmasthan)</span>
              <h3 className="font-title text-title-lg text-light-on-surface">Sacred Core &amp; Harmony</h3>
              <p className="font-body text-body-md text-light-on-surface-variant flex-1">
                Energize the heart of your home with sacred Sri Yantra geometry and soft natural light.
              </p>
              <SmartImage
                imageKey="shriYantra"
                alt="Shri Yantra for Brahmasthan"
                className="w-full h-40 rounded-xl object-cover mt-2"
              />
            </article>
          </div>
        </section>
      </main>
    </StorefrontLayout>
  );
};
