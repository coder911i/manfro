import React, { useRef, useState } from 'react';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassInput, GlassSelect } from '../components/ui/GlassInput';
import { useStore } from '../context/StoreContext';

export const AdminLoginPage: React.FC = () => {
  const { navigate, loginAdmin } = useStore();
  const [step, setStep] = useState<'creds' | '2fa'>('creds');
  const [role, setRole] = useState<'Owner' | 'Support Staff'>('Owner');
  const [email, setEmail] = useState('maniesh@astrologicalsolutions.in');
  const [password, setPassword] = useState('••••••••••••');
  const [digits, setDigits] = useState<string[]>(['4', '8', '2', '9', '1', '7']);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const isLocked = failedAttempts >= 5;

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) {
      setError('Rate-limit protection triggered after 5 failed attempts. Refresh to reset demo lock.');
      return;
    }
    if (!email.trim() || !password.trim()) {
      setFailedAttempts((f) => f + 1);
      setError('Enter your studio email and password.');
      return;
    }
    setError(null);
    setStep('2fa');
  };

  const handleDigitChange = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    if (clean && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (digits.some((d) => d.length !== 1)) {
      setFailedAttempts((f) => f + 1);
      setError('Please enter all 6 authenticator digits.');
      return;
    }
    setError(null);
    loginAdmin(role);
    navigate('admin-dashboard');
  };

  return (
    <div className="min-h-screen text-light-on-surface flex items-center justify-center px-3 sm:px-6 py-8">
      <div className="w-full max-w-4xl glass-card-elevated rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 bg-midnight-navy text-dark-on-surface p-6 sm:p-8 flex flex-col justify-between gap-8 relative overflow-hidden">
          <div
            className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-aqua/15 blur-3xl"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={() => navigate('home')}
            className="relative flex items-center gap-2.5 self-start text-left"
          >
            <span className="w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-solar-gold">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                wb_sunny
              </span>
            </span>
            <span className="font-headline text-title-lg text-dark-on-surface">Astro Logical™</span>
          </button>

          <div className="relative flex flex-col gap-3">
            <span className="font-label text-label-sm text-solar-gold uppercase tracking-wider">
              Enterprise Operations
            </span>
            <h1 className="font-display text-display-md-mobile text-dark-on-surface">Studio Control Centre</h1>
            <p className="font-body text-body-md text-dark-on-surface-variant">
              Run products, variants, orders, Shiprocket dispatch, Vaidik Vidhya consultations, coupons, SEO, and
              reports independently without developer assistance.
            </p>
          </div>

          <div className="relative glass-panel-dark rounded-xl p-4 flex items-center gap-3">
            <span className="material-symbols-outlined text-title-md text-solar-gold" aria-hidden="true">
              verified_user
            </span>
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-dark-on-surface">Muzaffarnagar HQ</span>
              <span className="font-mono text-mono-sm text-dark-on-surface-variant">RBAC + 2FA + Brute-Force Guard</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 p-5 sm:p-8 md:p-10 flex flex-col justify-center gap-6">
          {step === 'creds' ? (
            <form onSubmit={handleContinue} className="flex flex-col gap-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
                    Admin Access
                  </span>
                  <h2 className="font-headline text-headline-md text-light-on-surface mt-1">Sign in to Dashboard</h2>
                </div>
                <GlassButton type="button" size="xs" variant="ghost" onClick={() => navigate('home')}>
                  Back to Storefront
                </GlassButton>
              </div>

              <GlassSelect
                label="Select Access Role"
                value={role}
                onChange={(e) => {
                  const r = e.target.value as 'Owner' | 'Support Staff';
                  setRole(r);
                  setEmail(
                    r === 'Owner' ? 'maniesh@astrologicalsolutions.in' : 'operations@astrologicalsolutions.in'
                  );
                }}
              >
                <option value="Owner">Business Owner (Full Access · All 17 Modules)</option>
                <option value="Support Staff">Support / Operations Staff (No Settings / Backups)</option>
              </GlassSelect>

              <GlassInput
                label="Studio Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <GlassInput
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {error && <p className="font-body text-body-md text-error">{error}</p>}
              <GlassButton type="submit" size="lg" fullWidth variant="primary">
                Continue to 2FA Verification
              </GlassButton>
            </form>
          ) : (
            <form onSubmit={handleVerify} className="flex flex-col gap-5">
              <div>
                <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
                  Two-Factor Security
                </span>
                <h2 className="font-headline text-headline-md text-light-on-surface mt-1">
                  Enter 6-Digit Authenticator Code
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                  Verifying <span className="font-mono">{email}</span> as <strong>{role}</strong>
                </p>
              </div>
              <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
                {digits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    aria-label={`Digit ${idx + 1}`}
                    className="glass-input text-center py-3 font-mono text-title-lg tabular-nums min-h-[48px]"
                  />
                ))}
              </div>
              {error && <p className="font-body text-body-md text-error">{error}</p>}
              <GlassButton type="submit" size="lg" fullWidth variant="primary">
                Verify &amp; Open Control Centre
              </GlassButton>
              <GlassButton
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setStep('creds');
                  setError(null);
                }}
              >
                Back to Credentials
              </GlassButton>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
