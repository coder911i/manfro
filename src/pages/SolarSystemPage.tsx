import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  SOLAR_SYSTEM_BODIES,
  type SolarBodyId,
} from '../components/SolarSystem3D';
import { SmartImage } from '../components/SmartImage';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { useStore } from '../context/StoreContext';
import { NAVAGRAHA_DATA } from '../data/seedData';

const SolarSystem3D = lazy(() => import('../components/SolarSystem3D'));

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

class SolarErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export const SolarSystemPage: React.FC = () => {
  const { navigate } = useStore();
  const [selectedBodyId, setSelectedBodyId] = useState<SolarBodyId>('sun');
  const [selectedGrahaKey, setSelectedGrahaKey] = useState<string>('surya');
  const [paused, setPaused] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [showOrbits, setShowOrbits] = useState(true);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  const [use2DOrrery, setUse2DOrrery] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return reduced || !hasWebGL();
  });

  // Fallback 2D orbital timer only runs when 2D Orrery mode is active
  const [svgTick, setSvgTick] = useState(0);
  useEffect(() => {
    if (!use2DOrrery || paused) return;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      setSvgTick(((now - start) / 1000) * speedMultiplier);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused, speedMultiplier, use2DOrrery]);

  const activeBody =
    SOLAR_SYSTEM_BODIES.find((b) => b.id === selectedBodyId) ?? SOLAR_SYSTEM_BODIES[0];
  const activeGraha =
    NAVAGRAHA_DATA.find((g) => g.key === selectedGrahaKey) ?? NAVAGRAHA_DATA[0];

  const handleSelectAstronomicalBody = (id: SolarBodyId) => {
    setSelectedBodyId(id);
    const body = SOLAR_SYSTEM_BODIES.find((b) => b.id === id);
    if (body) setSelectedGrahaKey(body.grahaKey);
  };

  const handleSelectNavagraha = (grahaKey: string) => {
    setSelectedGrahaKey(grahaKey);
    const linkedBody = SOLAR_SYSTEM_BODIES.find((b) => b.grahaKey === grahaKey);
    if (linkedBody) setSelectedBodyId(linkedBody.id);
  };

  const Fallback2DOrrery = (
    <div className="w-full min-h-[380px] sm:min-h-[480px] lg:min-h-[560px] bg-space-black flex items-center justify-center p-4">
      <svg viewBox="-270 -270 540 540" className="w-full max-w-[490px] aspect-square">
        <defs>
          <radialGradient id="suryaGlowFallback" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFD66B" stopOpacity="1" />
            <stop offset="60%" stopColor="#D8B45B" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#080D20" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="0" cy="0" r="36" fill="url(#suryaGlowFallback)" />
        {showOrbits &&
          NAVAGRAHA_DATA.slice(1).map((g, idx) => (
            <circle
              key={g.key}
              cx="0"
              cy="0"
              r={g.orbitRadius}
              fill="none"
              stroke={selectedGrahaKey === g.key ? '#FFD66B' : '#283237'}
              strokeWidth={selectedGrahaKey === g.key ? 1.5 : 1}
              strokeDasharray={idx > 5 ? '4 4' : undefined}
            />
          ))}
        {NAVAGRAHA_DATA.map((g, idx) => {
          const angle = idx === 0 ? 0 : (svgTick / g.orbitSpeed) * Math.PI * 2 + idx * 0.9;
          const x = idx === 0 ? 0 : Math.cos(angle) * g.orbitRadius;
          const y = idx === 0 ? 0 : Math.sin(angle) * g.orbitRadius;
          const isSel = selectedGrahaKey === g.key;
          const r = idx === 0 ? 18 : 9;
          return (
            <g
              key={g.key}
              transform={`translate(${x}, ${y})`}
              onClick={() => handleSelectNavagraha(g.key)}
              className="cursor-pointer"
            >
              {isSel && <circle r={r + 6} fill="none" stroke="#FFD66B" strokeWidth="1.5" />}
              <circle r={r} fill={g.planetHex} />
              <text
                y={r + 13}
                textAnchor="middle"
                fill={isSel ? '#FFD66B' : '#BDC8CF'}
                fontSize="10"
                fontFamily="Raleway, sans-serif"
                fontWeight="600"
              >
                {g.name}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );

  return (
    <StorefrontLayout>
      <main className="flex-1 bg-space-black text-dark-on-surface py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1320px] mx-auto flex flex-col gap-6">
          {/* Header Row */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => navigate('navagraha')}
                className="inline-flex items-center gap-1.5 font-label text-label-sm text-solar-gold hover:underline self-start"
              >
                <span className="material-symbols-outlined text-label-sm" aria-hidden="true">
                  arrow_back
                </span>
                Back to Navagraha Hub
              </button>
              <h1 className="font-display text-display-md-mobile md:text-display-md text-dark-on-surface">
                Interactive 3D Solar System &amp; Jyotish Cosmos
              </h1>
              <p className="font-body text-body-md text-dark-on-surface-variant max-w-2xl">
                Drag to orbit, pinch or scroll to zoom, and tap any celestial body to fly smoothly into its orbit and review both astronomical telemetry and classical Vedic Navagraha remedies.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <GlassButton
                variant="dark-glass"
                size="sm"
                onClick={() => setUse2DOrrery((v) => !v)}
              >
                {use2DOrrery ? 'Switch to 3D Scene' : 'Switch to 2D Orrery'}
              </GlassButton>
              <GlassButton
                variant="gold"
                size="sm"
                onClick={() => navigate('astrology')}
              >
                Book Chart Reading
              </GlassButton>
            </div>
          </div>

          {/* Interactive 3D Viewport + Clean Non-Blur Solid-Dark HUD Dock */}
          <section className="relative rounded-2xl overflow-hidden border border-white/15 bg-space-black shadow-[0_28px_60px_rgba(0,0,0,0.65)]">
            {use2DOrrery ? (
              Fallback2DOrrery
            ) : (
              <SolarErrorBoundary fallback={Fallback2DOrrery}>
                <Suspense fallback={Fallback2DOrrery}>
                  <SolarSystem3D
                    selectedId={selectedBodyId}
                    onSelectBody={handleSelectAstronomicalBody}
                    paused={paused}
                    speedMultiplier={speedMultiplier}
                    showOrbits={showOrbits}
                    resetSignal={resetSignal}
                    onWebGLUnavailable={() => setUse2DOrrery(true)}
                  />
                </Suspense>
              </SolarErrorBoundary>
            )}

            {/* Top-left compact badge inside canvas frame (solid dark rgba, zero backdrop-blur) */}
            <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-0.5 rounded-xl bg-[rgba(8,13,32,0.88)] border border-white/15 px-3.5 py-2">
              <span className="font-label text-[11px] text-solar-gold">
                {activeBody.category}
              </span>
              <span className="font-display text-title-md text-white">{activeBody.name}</span>
            </div>

            {/* Bottom Unified Collapsible Dock (solid dark rgba, zero backdrop-blur over WebGL) */}
            <div className="absolute bottom-3 left-3 right-3 flex flex-col items-center pointer-events-none">
              <button
                type="button"
                onClick={() => setControlsCollapsed((c) => !c)}
                className="pointer-events-auto mb-1.5 rounded-t-xl rounded-b-md bg-[rgba(8,13,32,0.92)] border border-white/20 px-3.5 py-1 font-label text-[11px] text-solar-gold hover:text-white"
              >
                {controlsCollapsed ? '▴ Show Controls' : '▾ Hide Controls'}
              </button>

              {!controlsCollapsed && (
                <div className="pointer-events-auto w-full max-w-[920px] rounded-2xl bg-[rgba(8,13,32,0.90)] border border-white/18 p-2.5 sm:p-3 flex flex-col gap-2.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {SOLAR_SYSTEM_BODIES.map((body) => {
                      const active = body.id === selectedBodyId;
                      return (
                        <button
                          key={body.id}
                          type="button"
                          onClick={() => handleSelectAstronomicalBody(body.id)}
                          className={`px-3 py-1.5 rounded-lg font-label text-xs whitespace-nowrap shrink-0 transition-colors ${
                            active
                              ? 'bg-solar-gold text-space-black font-semibold'
                              : 'bg-white/10 text-white hover:bg-white/20'
                          }`}
                        >
                          {body.name}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/10">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPaused((p) => !p)}
                        className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-label text-xs text-white"
                      >
                        {paused ? 'Resume' : 'Pause'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowOrbits((o) => !o)}
                        className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-label text-xs text-white"
                      >
                        {showOrbits ? 'Hide Orbits' : 'Show Orbits'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setResetSignal((n) => n + 1)}
                        className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-label text-xs text-white"
                      >
                        Overview Camera
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] text-dark-on-surface-variant mr-1">
                        Speed:
                      </span>
                      {[0.5, 1, 2, 4].map((sp) => (
                        <button
                          key={sp}
                          type="button"
                          onClick={() => setSpeedMultiplier(sp)}
                          className={`px-2.5 py-1 rounded-md font-mono text-xs tabular-nums ${
                            speedMultiplier === sp
                              ? 'bg-aqua text-space-black font-semibold'
                              : 'bg-white/10 text-dark-on-surface hover:bg-white/20'
                          }`}
                        >
                          {sp}x
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Dual Telemetry + Vedic Navagraha Correspondence Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Astronomical Telemetry Card */}
            <div className="lg:col-span-5 glass-panel-dark rounded-2xl p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-aqua uppercase">
                  Astronomical Telemetry
                </span>
                <span className="font-mono text-xs text-dark-on-surface-variant">
                  {activeBody.category}
                </span>
              </div>
              <h2 className="font-display text-headline-md text-white">
                {activeBody.name}
              </h2>

              <div className="grid grid-cols-2 gap-3 tabular-nums">
                {[
                  { label: 'Mean Distance', val: activeBody.distanceAu },
                  { label: 'Orbital Period', val: activeBody.orbitalPeriod },
                  { label: 'Mean Radius', val: activeBody.equatorialRadiusKm },
                  { label: 'Axial Tilt', val: activeBody.axialTiltDeg },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-xl bg-white/5 border border-white/10 p-3 flex flex-col gap-0.5"
                  >
                    <span className="font-label text-[11px] text-dark-on-surface-variant">
                      {metric.label}
                    </span>
                    <span className="font-mono text-sm text-white font-semibold">
                      {metric.val}
                    </span>
                  </div>
                ))}
              </div>

              {(activeBody.id === 'uranus' || activeBody.id === 'neptune') && (
                <p className="font-body text-xs text-dark-on-surface-variant leading-relaxed">
                  Scientific outer ice giant. Classical Vedic Navagraha pairs the subtle lunar nodes Rahu &amp; Ketu separately from outer telescope-era planets.
                </p>
              )}
            </div>

            {/* Classical Vedic Navagraha Selection & Aligned Remedy */}
            <div className="lg:col-span-7 glass-panel-dark rounded-2xl p-6 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label text-label-sm text-solar-gold uppercase">
                  Classical Navagraha &amp; Remedy Alignment
                </span>
                <span className="font-mono text-xs text-dark-on-surface-variant">
                  Presiding Metal: {activeGraha.metal}
                </span>
              </div>

              {/* 9 Graha selector buttons including Surya, Chandra, Rahu & Ketu */}
              <div className="flex flex-wrap gap-1.5">
                {NAVAGRAHA_DATA.map((g) => {
                  const sel = g.key === selectedGrahaKey;
                  return (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => handleSelectNavagraha(g.key)}
                      className={`px-3 py-1.5 rounded-xl font-label text-xs transition-colors border ${
                        sel
                          ? 'bg-solar-gold text-space-black border-solar-gold font-semibold'
                          : 'bg-white/5 text-dark-on-surface border-white/15 hover:bg-white/15'
                      }`}
                    >
                      {g.name}
                    </button>
                  );
                })}
              </div>

              <div>
                <h2 className="font-display text-headline-md text-white">{activeGraha.title}</h2>
                <p className="font-body text-body-md text-dark-on-surface-variant mt-1">
                  {activeGraha.desc}
                </p>
              </div>

              <div className="rounded-xl bg-white/5 border border-white/10 p-4">
                <span className="font-label text-label-sm text-solar-gold">Beej Mantra</span>
                <p className="font-mono text-mono-md text-white mt-1">{activeGraha.mantra}</p>
              </div>

              <div className="glass-card rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 text-light-on-surface">
                <SmartImage
                  imageKey={activeGraha.imageKey}
                  alt={activeGraha.prodName}
                  className="w-20 h-20 rounded-xl object-cover shrink-0"
                />
                <div className="flex flex-col gap-1 min-w-0 flex-1">
                  <span className="font-label text-label-sm text-light-primary">
                    Associated Artifact
                  </span>
                  <h3 className="font-title text-title-md text-light-on-surface">
                    {activeGraha.prodName}
                  </h3>
                  <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                    {activeGraha.prodPrice}
                  </span>
                </div>
                <GlassButton
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('product', { productId: activeGraha.prodId })}
                  className="self-start sm:self-center"
                >
                  Inspect Artifact
                </GlassButton>
              </div>
            </div>
          </section>
        </div>
      </main>
    </StorefrontLayout>
  );
};
