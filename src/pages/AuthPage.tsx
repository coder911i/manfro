import React, { useState } from 'react';
import { StorefrontLayout } from '../components/StorefrontLayout';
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
      <section className="max-w-3xl mx-auto px-4 md:px-10 py-12 flex flex-col gap-6">
        <div className="flex flex-col gap-2 text-center">
          <span className="font-label text-label-md uppercase tracking-widest text-light-primary">
            Password-Free Access · India DPDP Compliant
          </span>
          <h1 className="font-headline text-display-md text-light-on-surface">
            Sign In or Verify via Mobile OTP
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Account creation is never mandatory to shop. Sign in for saved addresses, consultation history, or 5% off on your first Google sign-in order.
          </p>
        </div>

        {profile.isSignedIn ? (
          <div className="rounded-xl bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4 items-center text-center">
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
              <button
                type="button"
                onClick={() => navigate('profile')}
                className="rounded-lg bg-light-primary text-light-on-primary px-5 py-2.5 font-label text-label-lg"
              >
                Open My Account
              </button>
              <button
                type="button"
                onClick={() => navigate('orders')}
                className="rounded-lg border border-light-outline-variant px-5 py-2.5 font-label text-label-lg text-light-on-surface"
              >
                View My Orders
              </button>
              <button
                type="button"
                onClick={signOutCustomer}
                className="rounded-lg border border-error/40 text-error px-5 py-2.5 font-label text-label-lg"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl bg-light-surface border border-light-outline-variant overflow-hidden">
            <div className="grid grid-cols-2 border-b border-light-outline-variant">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('otp');
                  setError('');
                }}
                className={`py-3.5 font-label text-label-lg transition-colors ${
                  authTab === 'otp'
                    ? 'bg-light-primary-container text-light-on-primary-container'
                    : 'bg-light-surface text-light-on-surface-variant hover:bg-light-surface-container-low'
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
                className={`py-3.5 font-label text-label-lg transition-colors ${
                  authTab === 'google'
                    ? 'bg-light-primary-container text-light-on-primary-container'
                    : 'bg-light-surface text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                Google OAuth (5% First Offer)
              </button>
            </div>

            <div className="p-6 md:p-8 flex flex-col gap-5">
              {authTab === 'otp' ? (
                <form onSubmit={otpSent ? handleVerifyOtp : handleSendOtp} className="flex flex-col gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-light-on-surface">Full Name (Optional)</span>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Aarav Sharma"
                      className="rounded-lg border border-light-outline-variant px-3.5 py-2.5 font-body text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-light-on-surface">Mobile Number</span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98100 44210"
                      className="rounded-lg border border-light-outline-variant px-3.5 py-2.5 font-body text-body-md"
                      required
                    />
                  </label>

                  {otpSent && (
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md text-light-on-surface">
                        Enter 6-Digit SMS OTP (Preview: any 6 digits e.g. 123456)
                      </span>
                      <input
                        type="text"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                        placeholder="123456"
                        className="rounded-lg border border-light-primary px-3.5 py-2.5 font-mono text-mono-md tracking-widest"
                        required
                      />
                    </label>
                  )}

                  {error && (
                    <p role="alert" className="font-label text-label-md text-error bg-error/10 rounded-lg px-3 py-2">
                      {error}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="submit"
                      className="rounded-lg bg-light-primary text-light-on-primary px-6 py-3 font-label text-label-lg"
                    >
                      {otpSent ? 'Verify OTP & Continue' : 'Send Verification OTP'}
                    </button>
                    {otpSent && (
                      <button
                        type="button"
                        onClick={() => setOtpSent(false)}
                        className="rounded-lg border border-light-outline-variant px-4 py-3 font-label text-label-md text-light-on-surface-variant"
                      >
                        Change Number
                      </button>
                    )}
                  </div>
                </form>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-1">
                    <span className="font-title text-title-md text-light-on-surface">
                      First Sign-In Benefit · 5% Instant Discount
                    </span>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      Sign in once with Google OAuth to unlock an automatic 5% first-order discount at checkout and merge any guest cart or wishlist items.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      signInWithGoogle();
                      navigate('cart');
                    }}
                    className="rounded-lg bg-light-primary text-light-on-primary px-6 py-3 font-label text-label-lg flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined">login</span>
                    Continue with Google OAuth
                  </button>
                </div>
              )}

              <div className="border-t border-light-outline-variant pt-4 flex flex-wrap items-center justify-between gap-3">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Prefer ordering without signing in? Guest checkout uses mobile OTP at payment.
                </span>
                <button
                  type="button"
                  onClick={() => navigate('cart')}
                  className="font-label text-label-md text-light-primary underline"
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
