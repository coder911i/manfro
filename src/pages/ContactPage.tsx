import React, { useState } from 'react';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassInput, GlassTextarea } from '../components/ui/GlassInput';
import { useStore } from '../context/StoreContext';
import { SupportTicket } from '../types/store';

export const ContactPage: React.FC = () => {
  const { settings, profile, submitSupportTicket, submitContactForm, customerReplySupportTicket, tickets } = useStore();
  const [name, setName] = useState(profile.fullName);
  const [email, setEmail] = useState(profile.email);
  const [orderId, setOrderId] = useState('');
  const [message, setMessage] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [submittedTicket, setSubmittedTicket] = useState<SupportTicket | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    const msg = message.trim() || 'Lab certification / order dispatch inquiry';
    submitContactForm({
      name: name.trim(),
      email: email.trim(),
      phone: profile.phone,
      subject: orderId.trim() ? `Order Inquiry (${orderId.trim()})` : 'General Storefront Inquiry',
      message: msg,
    });
    const ticket = submitSupportTicket({
      name: name.trim(),
      email: email.trim(),
      orderId: orderId.trim() || undefined,
      message: msg,
    });
    setSubmittedTicket(ticket);
    setMessage('');
  };

  return (
    <StorefrontLayout>
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        <div className="lg:col-span-5 flex flex-col gap-6 min-w-0">
          <div>
            <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">Help Centre</span>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface mt-1">
              Contact Our Studio
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant mt-2">
              Questions about lab certification, order dispatch, or product care? Our team responds within 24 hours.
            </p>
          </div>
          <div className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-3">
            <h2 className="font-title text-title-md text-light-on-surface">Astro Logical™ Solutions</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">{settings.supportEmail}</p>
            <p className="font-body text-body-md text-light-on-surface-variant">{settings.dispatchAddress}</p>
            <p className="font-mono text-mono-sm text-light-primary tabular-nums">{settings.supportPhone}</p>
          </div>

          {tickets.length > 0 && (
            <div className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-3">
              <h2 className="font-title text-title-md text-light-on-surface">My Support Tickets</h2>
              {tickets.map((t) => (
                <div key={t.id} className="glass-subtle rounded-xl p-3.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-mono-md text-light-primary tabular-nums">{t.id}</span>
                    <span className="rounded-full bg-success/15 text-success px-2.5 py-0.5 font-label text-xs">
                      {t.status}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant">{t.message}</p>
                  {t.replies.map((r, i) => (
                    <div
                      key={i}
                      className="rounded-lg bg-white/80 px-3 py-2 text-xs border border-light-outline-variant/60"
                    >
                      <strong>{r.sender}:</strong> {r.message}
                    </div>
                  ))}
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <GlassInput
                      type="text"
                      value={replyDrafts[t.id] ?? ''}
                      onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                      placeholder="Reply to thread..."
                      aria-label={`Reply to ticket ${t.id}`}
                      containerClassName="flex-1"
                    />
                    <GlassButton
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        const txt = (replyDrafts[t.id] ?? '').trim();
                        if (!txt) return;
                        customerReplySupportTicket(t.id, txt);
                        setReplyDrafts((prev) => ({ ...prev, [t.id]: '' }));
                      }}
                    >
                      Reply
                    </GlassButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 glass-card-elevated rounded-2xl p-5 sm:p-8 flex flex-col gap-4 self-start">
          {!submittedTicket ? (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <h2 className="font-headline text-headline-md text-light-on-surface">Send a Support Request</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <GlassInput
                  label="Your Name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <GlassInput
                  label="Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <GlassInput
                label="Order ID (Optional)"
                type="text"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="#ALS-8942"
                className="font-mono"
              />
              <GlassTextarea
                label="Message"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can we assist you?"
              />
              <GlassButton type="submit" size="lg" variant="primary" className="self-start">
                Submit Request
              </GlassButton>
            </form>
          ) : (
            <div className="glass-subtle rounded-xl p-6 flex flex-col gap-3">
              <span className="font-mono text-mono-md text-light-primary tabular-nums">
                Ticket {submittedTicket.id} Received
              </span>
              <h3 className="font-headline text-headline-md text-light-on-surface">Thank You for Reaching Out</h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                We have sent a confirmation to {submittedTicket.email} and will reply within 1 business day.
              </p>
              <GlassButton
                type="button"
                variant="primary"
                onClick={() => setSubmittedTicket(null)}
                className="self-start mt-2"
              >
                Submit Another Request
              </GlassButton>
            </div>
          )}
        </div>
      </main>
    </StorefrontLayout>
  );
};
