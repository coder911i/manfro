import React, { useState } from 'react';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassInput, GlassSelect } from '../components/ui/GlassInput';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seedData';
import { Address } from '../types/store';

export const ProfilePage: React.FC = () => {
  const {
    profile,
    orders,
    wishlist,
    tickets,
    customerReplySupportTicket,
    updateProfile,
    signInWithGoogle,
    signInWithOtp,
    signOutCustomer,
    logoutAllDevices,
    addresses,
    addAddress,
    updateAddress,
    deleteAddress,
    consultations,
    consultationSlots,
    rescheduleConsultation,
    cancelConsultation,
    submitConsultationFeedback,
    podRequests,
    navigate,
  } = useStore();

  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone);
  const [email, setEmail] = useState(profile.email);
  const [emailUpdates, setEmailUpdates] = useState(profile.emailUpdates);
  const [profileSaved, setProfileSaved] = useState(false);

  const [otpInput, setOtpInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [authMsg, setAuthMsg] = useState<string | null>(null);

  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [addingAddress, setAddingAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrStateCode, setAddrStateCode] = useState('DL');
  const [addrPincode, setAddrPincode] = useState('');
  const [addrDefault, setAddrDefault] = useState(false);

  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [newConsultDate, setNewConsultDate] = useState('2026-12-28');
  const [newConsultSlot, setNewConsultSlot] = useState(consultationSlots[0]?.timeLabel ?? '10:30 AM – 11:15 AM');

  const [feedbackBookingId, setFeedbackBookingId] = useState<string | null>(null);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [ticketReplyDrafts, setTicketReplyDrafts] = useState<Record<string, string>>({});

  const handleSaveProfile = () => {
    updateProfile({ ...profile, fullName, phone, email, emailUpdates });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 3000);
  };

  const openAddModal = () => {
    setEditingAddress(null);
    setAddrLabel('');
    setAddrStreet('');
    setAddrCity('');
    setAddrState('');
    setAddrStateCode('DL');
    setAddrPincode('');
    setAddrDefault(false);
    setAddingAddress(true);
  };

  const openEditModal = (addr: Address) => {
    setAddingAddress(false);
    setEditingAddress(addr);
    setAddrLabel(addr.label);
    setAddrStreet(addr.street);
    setAddrCity(addr.city);
    setAddrState(addr.state);
    setAddrStateCode(addr.stateCode || 'DL');
    setAddrPincode(addr.pincode);
    setAddrDefault(addr.isDefault);
  };

  const saveAddressForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrLabel.trim() || !addrStreet.trim()) return;
    if (editingAddress) {
      updateAddress({
        ...editingAddress,
        label: addrLabel.trim(),
        street: addrStreet.trim(),
        city: addrCity.trim() || 'New Delhi',
        state: addrState.trim() || 'Delhi',
        stateCode: addrStateCode.trim().toUpperCase() || 'DL',
        pincode: addrPincode.trim() || '110001',
        isDefault: addrDefault,
      });
      setEditingAddress(null);
    } else {
      addAddress({
        label: addrLabel.trim(),
        street: addrStreet.trim(),
        city: addrCity.trim() || 'New Delhi',
        state: addrState.trim() || 'Delhi',
        stateCode: addrStateCode.trim().toUpperCase() || 'DL',
        pincode: addrPincode.trim() || '110001',
        isDefault: addrDefault,
      });
      setAddingAddress(false);
    }
  };

  return (
    <StorefrontLayout>
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-8 md:py-10 flex flex-col gap-8">
        {/* Account Banner + Quick Navigation to Account Modules */}
        <section className="glass-card-elevated rounded-2xl p-5 sm:p-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
              {profile.isSignedIn ? `Signed In via ${profile.authProvider}` : 'Guest Session'}
            </span>
            <h1 className="font-display text-display-md-mobile text-light-on-surface mt-0.5">
              My Account &amp; Dashboard
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Password-free Google OAuth (5% first sign-in offer) or mobile OTP login, consultation history, and session security.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <GlassButton variant="secondary" size="sm" onClick={() => navigate('orders')}>
              My Orders &amp; Invoices
            </GlassButton>
            <GlassButton variant="secondary" size="sm" onClick={() => navigate('wishlist')}>
              My Wishlist
            </GlassButton>
            <GlassButton variant="secondary" size="sm" onClick={() => navigate('product-on-demand')}>
              Product on Demand
            </GlassButton>
          </div>
        </section>

        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Active Orders', val: orders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled').length, route: 'orders' as const },
            { label: 'Consultations', val: consultations.length, route: 'astrology' as const },
            { label: 'Open Tickets', val: tickets.filter((t) => t.ticketStatus !== 'closed').length, route: 'contact' as const },
            { label: 'Saved Wishlist', val: wishlist.length, route: 'wishlist' as const },
          ].map((stat) => (
            <button
              key={stat.label}
              type="button"
              onClick={() => navigate(stat.route)}
              className="glass-card rounded-2xl p-4 sm:p-5 text-left hover:border-light-primary/60 transition-all cursor-pointer"
            >
              <span className="font-label text-label-sm text-light-on-surface-variant">{stat.label}</span>
              <div className="font-headline text-headline-md text-light-on-surface mt-1 tabular-nums">{stat.val}</div>
            </button>
          ))}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left 7 Cols: Auth, Personal Info, Consultation History & Login Security */}
          <section className="lg:col-span-7 flex flex-col gap-6">
            {/* Password-Free Sign In Controls */}
            <div className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Password-Free Authentication
                </h2>
                {profile.googleFirstDiscountEligible && (
                  <span className="rounded-full bg-success/15 border border-success/25 text-success px-3 py-1 font-label text-label-sm">
                    5% Google First Sign-In Discount Eligible
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <GlassButton
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    signInWithGoogle();
                    setAuthMsg('Signed in with Google OAuth. 5% first-order discount unlocked in checkout.');
                  }}
                >
                  Continue with Google OAuth
                </GlassButton>
                <GlassButton
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setOtpSent(true);
                    setAuthMsg('OTP dispatched to mobile. Enter code 1234 to verify.');
                  }}
                >
                  Verify Mobile OTP
                </GlassButton>
                {profile.isSignedIn && (
                  <GlassButton variant="secondary" size="sm" onClick={signOutCustomer}>
                    Sign Out
                  </GlassButton>
                )}
              </div>
              {otpSent && (
                <div className="flex flex-wrap items-center gap-2">
                  <GlassInput
                    type="text"
                    maxLength={4}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    placeholder="OTP (1234)"
                    containerClassName="w-36"
                    className="font-mono"
                  />
                  <GlassButton
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      if (otpInput === '1234') {
                        signInWithOtp(phone, fullName);
                        setOtpSent(false);
                        setAuthMsg('Mobile OTP verified successfully.');
                      } else {
                        setAuthMsg('Use demo OTP code 1234.');
                      }
                    }}
                  >
                    Confirm OTP
                  </GlassButton>
                </div>
              )}
              {authMsg && <p className="font-mono text-mono-sm text-light-primary">{authMsg}</p>}
            </div>

            {/* Personal Info */}
            <div className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
              <h2 className="font-headline text-headline-md text-light-on-surface">Personal Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <GlassInput
                  label="Full Name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
                <GlassInput
                  label="Phone Number"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="font-mono"
                />
                <GlassInput
                  label="Email Address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  containerClassName="sm:col-span-2"
                />
              </div>
              <label className="flex items-center gap-2 font-body text-body-md text-light-on-surface-variant cursor-pointer">
                <input
                  type="checkbox"
                  checked={emailUpdates}
                  onChange={(e) => setEmailUpdates(e.target.checked)}
                  className="w-4 h-4 rounded border-light-outline text-light-primary"
                />
                <span>Receive order dispatch &amp; Panchang updates</span>
              </label>
              <div className="flex flex-wrap items-center gap-4">
                <GlassButton variant="primary" size="md" onClick={handleSaveProfile}>
                  Save Profile
                </GlassButton>
                {profileSaved && <span className="font-mono text-mono-md text-success">Profile saved.</span>}
              </div>
            </div>

            {/* Consultation History & Self-Service Reschedule / Feedback */}
            <div className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-headline text-headline-md text-light-on-surface tabular-nums">
                  Consultation History ({consultations.length})
                </h2>
                <GlassButton variant="primary" size="xs" onClick={() => navigate('astrology')}>
                  + Book Consultation
                </GlassButton>
              </div>

              {consultations.map((b) => (
                <article key={b.id} className="glass-subtle rounded-xl p-4 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-mono-sm text-light-primary">
                      {b.id} · {b.service} ({b.mode})
                    </span>
                    <span className="rounded-full bg-white/80 px-2.5 py-0.5 font-label text-label-sm border border-light-outline-variant/70">
                      {b.status}
                    </span>
                  </div>
                  <p className="font-title text-title-md">
                    {b.consultantName} — {b.date} · {b.slotLabel}
                  </p>
                  <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    Fee: {formatINR(b.fee)} ({b.paymentStatus})
                  </p>

                  {rescheduleId === b.id && (
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <GlassInput
                        type="date"
                        value={newConsultDate}
                        onChange={(e) => setNewConsultDate(e.target.value)}
                        className="font-mono text-mono-sm"
                      />
                      <GlassSelect
                        value={newConsultSlot}
                        onChange={(e) => setNewConsultSlot(e.target.value)}
                      >
                        {consultationSlots.map((sl) => (
                          <option key={sl.id} value={sl.timeLabel}>{sl.timeLabel}</option>
                        ))}
                      </GlassSelect>
                      <GlassButton
                        variant="primary"
                        size="xs"
                        onClick={() => {
                          rescheduleConsultation(b.id, newConsultDate, newConsultSlot);
                          setRescheduleId(null);
                        }}
                      >
                        Confirm
                      </GlassButton>
                    </div>
                  )}

                  {feedbackBookingId === b.id && (
                    <div className="flex flex-col gap-2 pt-2">
                      <div className="flex items-center gap-2">
                        <span className="font-label text-label-sm">Rating:</span>
                        {[1, 2, 3, 4, 5].map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => setFeedbackRating(r)}
                            className={`text-lg cursor-pointer ${feedbackRating >= r ? 'text-light-primary' : 'text-light-outline'}`}
                          >
                            ★
                          </button>
                        ))}
                      </div>
                      <GlassInput
                        type="text"
                        value={feedbackComment}
                        onChange={(e) => setFeedbackComment(e.target.value)}
                        placeholder="Share post-session feedback..."
                      />
                      <GlassButton
                        variant="primary"
                        size="xs"
                        onClick={() => {
                          submitConsultationFeedback(b.id, feedbackRating, feedbackComment);
                          setFeedbackBookingId(null);
                          setFeedbackComment('');
                        }}
                        className="self-start"
                      >
                        Submit Feedback
                      </GlassButton>
                    </div>
                  )}

                  {b.feedbackComment && (
                    <p className="font-body text-body-md text-success tabular-nums">
                      Feedback ({b.feedbackRating}★): “{b.feedbackComment}”
                    </p>
                  )}

                  {b.status !== 'Cancelled' && (
                    <div className="flex flex-wrap gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setRescheduleId(rescheduleId === b.id ? null : b.id)}
                        className="font-label text-label-sm text-light-primary hover:underline cursor-pointer"
                      >
                        Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => setFeedbackBookingId(feedbackBookingId === b.id ? null : b.id)}
                        className="font-label text-label-sm text-light-primary hover:underline cursor-pointer"
                      >
                        Leave Feedback
                      </button>
                      <button
                        type="button"
                        onClick={() => cancelConsultation(b.id)}
                        className="font-label text-label-sm text-error hover:underline cursor-pointer"
                      >
                        Cancel Booking
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>

            {/* Login Security & Multi-Device Logout */}
            <div className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Login Security &amp; Active Sessions
                </h2>
                <GlassButton variant="danger" size="xs" onClick={logoutAllDevices}>
                  Logout from All Devices
                </GlassButton>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Password-free Google OAuth &amp; OTP login with suspicious sign-in protection.
              </p>
              <div className="flex flex-col gap-2">
                {profile.sessions.map((s) => (
                  <div
                    key={s.id}
                    className="glass-subtle rounded-xl px-4 py-2.5 flex items-center justify-between text-body-md"
                  >
                    <div>
                      <span className="font-title text-title-md">{s.device}</span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant block">
                        {s.location} · {s.lastActive}
                      </span>
                    </div>
                    {s.current && (
                      <span className="rounded-full bg-success/15 border border-success/25 text-success px-2.5 py-0.5 font-label text-label-sm">
                        Current
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Right 5 Cols: Saved Addresses & PoD Requests */}
          <aside className="lg:col-span-5 flex flex-col gap-6">
            <section className="glass-card-elevated rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-headline text-headline-md text-light-on-surface">Saved Addresses</h2>
                <GlassButton variant="primary" size="xs" onClick={openAddModal}>
                  + Add Address
                </GlassButton>
              </div>

              {addresses.map((addr) => (
                <article
                  key={addr.id}
                  className="glass-subtle rounded-xl p-4 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-title text-title-md text-light-on-surface">
                      {addr.label} {addr.isDefault ? '(Default)' : ''}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openEditModal(addr)}
                        className="font-label text-label-sm text-light-primary hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      {addresses.length > 1 && (
                        <button
                          type="button"
                          onClick={() => deleteAddress(addr.id)}
                          className="font-label text-label-sm text-error hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {addr.street}, {addr.city}, {addr.state} ({addr.stateCode}) - {addr.pincode}
                  </p>
                </article>
              ))}

              {(addingAddress || editingAddress) && (
                <form
                  onSubmit={saveAddressForm}
                  className="glass-subtle rounded-xl border border-light-primary/50 p-4 flex flex-col gap-3 mt-2"
                >
                  <h3 className="font-title text-title-md text-light-on-surface">
                    {editingAddress ? 'Edit Address' : 'New Delivery Address'}
                  </h3>
                  <GlassInput
                    type="text"
                    placeholder="Label (e.g. Home, Studio)"
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    required
                  />
                  <GlassInput
                    type="text"
                    placeholder="Street Address"
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    required
                  />
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <GlassInput
                      type="text"
                      placeholder="City"
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                    />
                    <GlassInput
                      type="text"
                      placeholder="State"
                      value={addrState}
                      onChange={(e) => setAddrState(e.target.value)}
                    />
                    <GlassInput
                      type="text"
                      placeholder="Code (UP/DL)"
                      value={addrStateCode}
                      onChange={(e) => setAddrStateCode(e.target.value)}
                      className="font-mono text-mono-sm uppercase"
                    />
                    <GlassInput
                      type="text"
                      placeholder="PIN"
                      value={addrPincode}
                      onChange={(e) => setAddrPincode(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </div>
                  <label className="flex items-center gap-2 font-body text-body-md cursor-pointer">
                    <input
                      type="checkbox"
                      checked={addrDefault}
                      onChange={(e) => setAddrDefault(e.target.checked)}
                      className="w-4 h-4 rounded border-light-outline text-light-primary"
                    />
                    <span>Set as default address</span>
                  </label>
                  <div className="flex gap-2 pt-1">
                    <GlassButton type="submit" variant="primary" size="sm">
                      Save Address
                    </GlassButton>
                    <GlassButton
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setAddingAddress(false);
                        setEditingAddress(null);
                      }}
                    >
                      Cancel
                    </GlassButton>
                  </div>
                </form>
              )}
            </section>

            <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-md text-light-on-surface tabular-nums">
                  Custom PoD Requests ({podRequests.length})
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('product-on-demand')}
                  className="font-label text-label-sm text-light-primary hover:underline cursor-pointer"
                >
                  Open PoD Desk &rarr;
                </button>
              </div>
              {podRequests.map((req) => (
                <div key={req.id} className="glass-subtle rounded-xl p-3 flex justify-between items-center gap-2">
                  <div>
                    <div className="font-title text-title-md">{req.productTitle}</div>
                    <div className="font-mono text-mono-sm text-light-on-surface-variant">{req.id} · {req.status}</div>
                  </div>
                  {req.quotedPrice && (
                    <span className="font-mono text-mono-sm text-light-primary tabular-nums">{formatINR(req.quotedPrice)}</span>
                  )}
                </div>
              ))}
            </section>

            <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-md text-light-on-surface tabular-nums">
                  My Support Tickets ({tickets.length})
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('contact')}
                  className="font-label text-label-sm text-light-primary hover:underline cursor-pointer"
                >
                  + Raise Ticket
                </button>
              </div>
              {tickets.length === 0 ? (
                <p className="font-body text-body-md text-light-on-surface-variant">No open support tickets.</p>
              ) : (
                tickets.map((t) => (
                  <div key={t.id} className="glass-subtle rounded-xl p-3.5 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-mono-sm text-light-primary">
                        {t.id} {t.orderId ? `· ${t.orderId}` : ''}
                      </span>
                      <span className="rounded-full bg-white/80 px-2.5 py-0.5 font-label text-[11px] border border-light-outline-variant/60">
                        {t.status}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface">{t.message}</p>
                    {t.replies.map((rep, idx) => (
                      <div key={idx} className="rounded-lg bg-white/80 px-2.5 py-1.5 text-xs border border-light-outline-variant/60">
                        <strong>{rep.sender}:</strong> {rep.message}
                      </div>
                    ))}
                    <div className="flex gap-2 pt-1">
                      <GlassInput
                        type="text"
                        value={ticketReplyDrafts[t.id] ?? ''}
                        onChange={(e) => setTicketReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                        placeholder="Add reply to studio support..."
                        containerClassName="flex-1"
                        className="text-xs !min-h-[36px]"
                      />
                      <GlassButton
                        variant="primary"
                        size="xs"
                        onClick={() => {
                          const msg = (ticketReplyDrafts[t.id] ?? '').trim();
                          if (!msg) return;
                          customerReplySupportTicket(t.id, msg);
                          setTicketReplyDrafts((prev) => ({ ...prev, [t.id]: '' }));
                        }}
                      >
                        Send
                      </GlassButton>
                    </div>
                  </div>
                ))
              )}
            </section>
          </aside>
        </div>
      </main>
    </StorefrontLayout>
  );
};
