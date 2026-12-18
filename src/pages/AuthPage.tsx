import React, { useState } from 'react';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassInput } from '../components/ui/GlassInput';
import { useStore } from '../context/StoreContext';

export const AuthPage: React.FC = () => {
  const { profile, signInWithGoogle, signInWithOtp, signOutCustomer, navigate } = useStore();
  const [authTab, setAuthTab] = useState<'otp' | 'google'>('otp');
  const [fullName, setFullName] = useState(profile.fullName || '');
  const [phone, setPhone] = useState(profile.phone || '+91 ');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState('');

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setError('');
    setOtpSent(true);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.trim().length < 4) {
      setError('Enter the 6-digit OTP code (demo code: 123456).');
      return;
    }
    setError('');
    signInWithOtp(phone, fullName);
    navigate('profile');
  };

  return (
    <StorefrontLayout>
      <section className="max-w-3xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-10 md:py-12 flex flex-col gap-6">
        <div className="flex flex-col gap-2 text-center">
          <span className="font-label text-label-md uppercase tracking-widest text-light-primary">
            Password-Free Access · India DPDP Compliant
          </span>
          <h1 className="font-headline text-display-md-mobile md:text-display-md text-light-on-surface">
            Sign In or Verify via Mobile OTP
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Account creation is never mandatory to shop. Sign in for saved addresses, consultation history, or 5% off on your first Google sign-in order.
          </p>
        </div>

        {profile.isSignedIn ? (
          <div className="glass-card-elevated rounded-2xl p-6 sm:p-8 flex flex-col gap-4 items-center text-center">
            <span className="w-12 h-12 rounded-full bg-light-primary-container text-light-primary flex items-center justify-center">
              <span className="material-symbols-outlined">verified_user</span>
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Signed in as {profile.fullName}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Method: {profile.authProvider} · {profile.phone || profile.email}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <GlassButton variant="primary" size="md" onClick={() => navigate('profile')}>
                Open My Account
              </GlassButton>
              <GlassButton variant="secondary" size="md" onClick={() => navigate('orders')}>
                View My Orders
              </GlassButton>
              <GlassButton variant="danger" size="md" onClick={signOutCustomer}>
                Sign Out
              </GlassButton>
            </div>
          </div>
        ) : (
          <div className="glass-card-elevated rounded-2xl overflow-hidden">
            <div className="grid grid-cols-2 border-b border-light-outline-variant/60">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('otp');
                  setError('');
                }}
                className={`py-3.5 px-2 font-label text-label-md sm:text-label-lg transition-colors cursor-pointer ${
                  authTab === 'otp'
                    ? 'bg-light-primary-container/90 text-light-on-primary-container'
                    : 'bg-white/40 text-light-on-surface-variant hover:bg-white/70'
                }`}
              >
                Mobile OTP Sign-In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('google');
                  setError('');
                }}
                className={`py-3.5 px-2 font-label text-label-md sm:text-label-lg transition-colors cursor-pointer ${
                  authTab === 'google'
                    ? 'bg-light-primary-container/90 text-light-on-primary-container'
                    : 'bg-white/40 text-light-on-surface-variant hover:bg-white/70'
                }`}
              >
                Google OAuth (5% First Offer)
              </button>
            </div>

            <div className="p-6 md:p-8 flex flex-col gap-5">
              {authTab === 'otp' ? (
                <form onSubmit={otpSent ? handleVerifyOtp : handleSendOtp} className="flex flex-col gap-4">
                  <GlassInput
                    label="Full Name (Optional)"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                  />
                  <GlassInput
                    label="Mobile Number"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98100 44210"
                    className="font-mono"
                    required
                  />

                  {otpSent && (
                    <GlassInput
                      label="Enter 6-Digit SMS OTP (Preview: any 6 digits e.g. 123456)"
                      type="text"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="font-mono tracking-widest"
                      required
                    />
                  )}

                  {error && (
                    <p role="alert" className="font-label text-label-md text-error bg-error/10 border border-error/25 rounded-xl px-3.5 py-2.5">
                      {error}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <GlassButton type="submit" variant="primary" size="lg">
                      {otpSent ? 'Verify OTP & Continue' : 'Send Verification OTP'}
                    </GlassButton>
                    {otpSent && (
                      <GlassButton variant="secondary" size="lg" onClick={() => setOtpSent(false)}>
                        Change Number
                      </GlassButton>
                    )}
                  </div>
                </form>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="glass-subtle rounded-xl p-4 flex flex-col gap-1">
                    <span className="font-title text-title-md text-light-on-surface">
                      First Sign-In Benefit · 5% Instant Discount
                    </span>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      Sign in once with Google OAuth to unlock an automatic 5% first-order discount at checkout and merge any guest cart or wishlist items.
                    </p>
                  </div>
                  <GlassButton
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={() => {
                      signInWithGoogle();
                      navigate('cart');
                    }}
                  >
                    <span className="material-symbols-outlined">login</span>
                    Continue with Google OAuth
                  </GlassButton>
                </div>
              )}

              <div className="border-t border-light-outline-variant/60 pt-4 flex flex-wrap items-center justify-between gap-3">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Prefer ordering without signing in? Guest checkout uses mobile OTP at payment.
                </span>
                <button
                  type="button"
                  onClick={() => navigate('cart')}
                  className="font-label text-label-md text-light-primary underline cursor-pointer"
                >
                  Continue as Guest to Cart →
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </StorefrontLayout>
  );
};
