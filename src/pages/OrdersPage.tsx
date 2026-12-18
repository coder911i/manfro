import React, { useState } from 'react';
import { SmartImage } from '../components/SmartImage';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassInput, GlassSelect, GlassTextarea } from '../components/ui/GlassInput';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seedData';
import { ReturnReplacementRequest } from '../types/store';

export const OrdersPage: React.FC = () => {
  const {
    orders,
    refunds,
    settings,
    cancelOrder,
    updateOrderAddress,
    rescheduleOrderDelivery,
    requestReturnOrReplacement,
    navigate,
  } = useStore();

  const [viewMode, setViewMode] = useState<'list' | 'request' | 'empty'>(orders.length === 0 ? 'empty' : 'list');
  const [selectedOrderId, setSelectedOrderId] = useState<string>(orders[0]?.id ?? '');
  const [invoiceOrderId, setInvoiceOrderId] = useState<string | null>(null);
  const [editAddrOrderId, setEditAddrOrderId] = useState<string | null>(null);
  const [newAddressText, setNewAddressText] = useState('');
  const [newPincode, setNewPincode] = useState('');
  const [rescheduleOrderId, setRescheduleOrderId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('2026-12-26');

  const [reqType, setReqType] = useState<ReturnReplacementRequest['type']>('Return');
  const [reqReason, setReqReason] = useState('Bead / size mismatch or seal damaged in transit');
  const [reqPhotoNote, setReqPhotoNote] = useState('');
  const [actionDoneMsg, setActionDoneMsg] = useState<string | null>(null);

  const activeOrder = orders.find((o) => o.id === selectedOrderId) ?? orders[0];
  const invoiceOrder = orders.find((o) => o.id === invoiceOrderId) ?? null;

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    if (reqType === 'Cancellation') {
      cancelOrder(activeOrder.id, reqReason);
      setActionDoneMsg(`Order ${activeOrder.id} cancelled; SKU stock restored and refund initiated.`);
    } else {
      requestReturnOrReplacement(activeOrder.id, {
        type: reqType,
        reason: reqReason,
        photoNote: reqPhotoNote.trim() || undefined,
      });
      setActionDoneMsg(`${reqType} request logged for ${activeOrder.id} under 7-day policy window.`);
    }
  };

  return (
    <StorefrontLayout>
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-8 md:py-10 flex flex-col gap-8">
        <div className="glass-card rounded-2xl p-5 sm:p-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">Fulfilment &amp; Tracking</span>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface mt-1">
              My Orders, Invoices &amp; Returns
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <GlassButton
              size="sm"
              variant={viewMode === 'list' ? 'primary' : 'secondary'}
              onClick={() => {
                setViewMode(orders.length === 0 ? 'empty' : 'list');
                setActionDoneMsg(null);
              }}
              className="tabular-nums"
            >
              Orders &amp; 7-Stage Tracking ({orders.length})
            </GlassButton>
            {orders.length > 0 && (
              <GlassButton
                size="sm"
                variant={viewMode === 'request' ? 'primary' : 'secondary'}
                onClick={() => {
                  setViewMode('request');
                  setActionDoneMsg(null);
                }}
              >
                Return / Replacement / Cancel
              </GlassButton>
            )}
          </div>
        </div>

        {/* View 1: Orders with 7-Stage Lifecycle Timeline & GST Invoice */}
        {viewMode === 'list' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
            <div className="lg:col-span-8 flex flex-col gap-5">
              {orders.map((order) => (
                <article
                  key={order.id}
                  className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant/60 pb-3">
                    <div>
                      <span className="font-mono text-mono-md text-light-primary tabular-nums font-semibold">
                        Order {order.id} · {order.placedDate}
                      </span>
                      <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        Courier: {order.courierName} · AWB: {order.awb} · PIN {order.pincode}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="glass-subtle rounded-full px-3 py-1 font-mono text-mono-sm">
                        {order.paymentMethod} · {order.paymentStatus}
                      </span>
                      <span
                        className={`rounded-full px-3 py-1 font-label text-label-sm border ${
                          order.status === 'Cancelled'
                            ? 'bg-error/10 border-error/25 text-error'
                            : 'bg-light-primary-container/90 border-light-primary/25 text-light-on-primary-container'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                  </div>

                  {/* Line Items preserving exact SKU, variant, qty, price */}
                  <div className="flex flex-col gap-2.5">
                    {order.items.map((line) => (
                      <div key={line.sku} className="flex items-center gap-3.5 sm:gap-4">
                        <SmartImage
                          imageKey={line.imageKey}
                          alt={line.name}
                          className="w-16 h-16 rounded-xl object-cover shrink-0 border border-white/70"
                        />
                        <div className="flex-1 min-w-0">
                          <h2 className="font-title text-title-md text-light-on-surface">
                            {line.name} — {line.variantLabel}
                          </h2>
                          <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                            SKU: {line.sku} · Qty: {line.quantity} × {formatINR(line.unitPrice)}
                            {line.customNotes ? ` · ${line.customNotes}` : ''}
                          </p>
                        </div>
                        <span className="font-mono tabular-nums text-light-on-surface font-semibold shrink-0">
                          {formatINR(line.unitPrice * line.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {order.fulfillmentNotes && (
                    <p className="glass-subtle rounded-xl px-3.5 py-2 font-mono text-mono-sm text-light-on-surface-variant">
                      Fulfilment Notes: {order.fulfillmentNotes}
                    </p>
                  )}

                  {/* 7-Stage Shiprocket Timeline */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 pt-2 border-t border-light-outline-variant/60">
                    {order.timeline.map((step) => (
                      <div
                        key={step.stage}
                        className={`rounded-xl px-2.5 py-2 border text-center ${
                          step.done
                            ? 'border-light-primary/50 bg-light-primary-container/75 text-light-on-surface shadow-xs'
                            : 'glass-subtle opacity-60 text-light-on-surface-variant'
                        }`}
                      >
                        <div className="font-label text-label-sm leading-tight">{step.stage}</div>
                        <div className="font-mono text-mono-sm text-light-primary mt-0.5 truncate tabular-nums">{step.time}</div>
                      </div>
                    ))}
                  </div>

                  {order.returnRequest && (
                    <div className="rounded-xl border border-light-primary/30 bg-light-primary-container/40 p-3 font-body text-body-md">
                      <strong>{order.returnRequest.type}:</strong> {order.returnRequest.reason} — Status:{' '}
                      <span className="font-mono text-light-primary">{order.returnRequest.adminStatus}</span>
                    </div>
                  )}

                  {order.rescheduledDate && (
                    <p className="rounded-xl bg-light-primary-container/50 px-3 py-1.5 font-mono text-mono-sm text-light-primary tabular-nums">
                      Delivery Rescheduled Request: {order.rescheduledDate}
                    </p>
                  )}

                  {editAddrOrderId === order.id && (
                    <div className="glass-subtle rounded-xl border border-light-primary/40 p-4 flex flex-col gap-3">
                      <span className="font-label text-label-sm">Update Address Before Dispatch ({order.id})</span>
                      <GlassInput
                        type="text"
                        value={newAddressText}
                        onChange={(e) => setNewAddressText(e.target.value)}
                        placeholder="Full delivery address"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <GlassInput
                          type="text"
                          maxLength={6}
                          value={newPincode}
                          onChange={(e) => setNewPincode(e.target.value.replace(/\D/g, ''))}
                          placeholder="6-digit PIN"
                          containerClassName="w-36"
                          className="font-mono tabular-nums"
                        />
                        <GlassButton
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            if (newAddressText.trim() && newPincode.length === 6) {
                              updateOrderAddress(order.id, newAddressText.trim(), newPincode, `PIN ${newPincode}`);
                              setEditAddrOrderId(null);
                            }
                          }}
                        >
                          Save Address
                        </GlassButton>
                        <GlassButton variant="secondary" size="sm" onClick={() => setEditAddrOrderId(null)}>
                          Cancel
                        </GlassButton>
                      </div>
                    </div>
                  )}

                  {rescheduleOrderId === order.id && (
                    <div className="glass-subtle rounded-xl border border-light-primary/40 p-3.5 flex flex-wrap items-center gap-2.5">
                      <span className="font-label text-label-sm">Preferred Delivery Date:</span>
                      <GlassInput
                        type="date"
                        value={rescheduleDate}
                        onChange={(e) => setRescheduleDate(e.target.value)}
                        className="font-mono text-mono-sm"
                      />
                      <GlassButton
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          rescheduleOrderDelivery(order.id, rescheduleDate);
                          setRescheduleOrderId(null);
                        }}
                      >
                        Confirm Date
                      </GlassButton>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap gap-2">
                      <GlassButton variant="outline" size="sm" onClick={() => setInvoiceOrderId(order.id)}>
                        GST Tax Invoice (PDF)
                      </GlassButton>
                      {order.paymentStatus === 'Failed' && (
                        <GlassButton
                          variant="primary"
                          size="sm"
                          onClick={() => navigate('payment-status', { orderId: order.id })}
                        >
                          Retry Payment
                        </GlassButton>
                      )}
                      {['Order Placed', 'Order Confirmed', 'Processing'].includes(order.status) && (
                        <>
                          <GlassButton
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setEditAddrOrderId(order.id);
                              setNewAddressText(order.shippingAddressText);
                              setNewPincode(order.pincode);
                            }}
                          >
                            Edit Address
                          </GlassButton>
                          <GlassButton
                            variant="secondary"
                            size="sm"
                            onClick={() => setRescheduleOrderId(order.id)}
                          >
                            Reschedule
                          </GlassButton>
                        </>
                      )}
                      {order.status !== 'Cancelled' && (
                        <GlassButton
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setSelectedOrderId(order.id);
                            setReqType(order.status === 'Delivered' ? 'Return' : 'Cancellation');
                            setViewMode('request');
                          }}
                        >
                          {order.status === 'Delivered' ? 'Return / Replace (7 Days)' : 'Cancel Order'}
                        </GlassButton>
                      )}
                    </div>
                    <div className="font-title text-title-md tabular-nums">
                      Total: {formatINR(order.amount)}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <aside className="lg:col-span-4 glass-card-elevated rounded-2xl p-6 flex flex-col gap-3 self-start">
              <h2 className="font-headline text-headline-md text-light-on-surface">Refund Status &amp; Timeline</h2>
              {refunds.length === 0 ? (
                <p className="font-body text-body-md text-light-on-surface-variant">No refunds initiated.</p>
              ) : (
                refunds.map((refund) => (
                  <div
                    key={refund.id}
                    className="glass-subtle rounded-xl p-4 flex flex-col gap-1"
                  >
                    <div className="flex justify-between font-mono text-mono-sm text-light-primary tabular-nums">
                      <span>{refund.id} ({refund.type})</span>
                      <span>{formatINR(refund.amount)}</span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface">{refund.item}</p>
                    <span className="font-label text-label-sm text-success">{refund.status}</span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      Timeline: {refund.expectedTimeline}
                    </span>
                  </div>
                ))
              )}
            </aside>
          </section>
        )}

        {/* View 2: Return / Replacement / Cancellation Form */}
        {viewMode === 'request' && activeOrder && (
          <section className="max-w-xl mx-auto w-full glass-card-elevated rounded-2xl p-6 md:p-8 flex flex-col gap-5">
            {actionDoneMsg ? (
              <div className="text-center flex flex-col items-center gap-4">
                <span className="w-12 h-12 rounded-full bg-success/15 text-success flex items-center justify-center">
                  <span className="material-symbols-outlined">check_circle</span>
                </span>
                <h2 className="font-headline text-headline-md text-light-on-surface">Request Recorded</h2>
                <p className="font-body text-body-md text-light-on-surface-variant">{actionDoneMsg}</p>
                <GlassButton variant="primary" size="md" onClick={() => setViewMode('list')}>
                  Back to My Orders
                </GlassButton>
              </div>
            ) : (
              <form onSubmit={handleSubmitRequest} className="flex flex-col gap-4">
                <div>
                  <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">7-Day Policy Window</span>
                  <h2 className="font-headline text-headline-md text-light-on-surface mt-0.5">
                    Return, Replacement or Cancellation — {activeOrder.id}
                  </h2>
                </div>

                <GlassSelect
                  label="Select Order"
                  value={selectedOrderId}
                  onChange={(e) => setSelectedOrderId(e.target.value)}
                >
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.id} — {o.productName} ({o.status})
                    </option>
                  ))}
                </GlassSelect>

                <div className="flex flex-wrap gap-2">
                  {(['Return', 'Replacement', 'Cancellation'] as ReturnReplacementRequest['type'][]).map((t) => (
                    <GlassButton
                      key={t}
                      size="sm"
                      variant={reqType === t ? 'primary' : 'secondary'}
                      onClick={() => setReqType(t)}
                    >
                      {t}
                    </GlassButton>
                  ))}
                </div>

                <GlassTextarea
                  label="Reason *"
                  rows={3}
                  required
                  value={reqReason}
                  onChange={(e) => setReqReason(e.target.value)}
                />

                {reqType !== 'Cancellation' && (
                  <GlassInput
                    label="Unboxing Photo Note / Reference (Optional)"
                    type="text"
                    value={reqPhotoNote}
                    onChange={(e) => setReqPhotoNote(e.target.value)}
                    placeholder="e.g. seal-intact-photo.jpg"
                  />
                )}

                <div className="flex flex-wrap gap-3 pt-2">
                  <GlassButton type="submit" variant="danger" size="md">
                    Submit {reqType}
                  </GlassButton>
                  <GlassButton variant="secondary" size="md" onClick={() => setViewMode('list')}>
                    Back
                  </GlassButton>
                </div>
              </form>
            )}
          </section>
        )}

        {/* View 3: Empty */}
        {viewMode === 'empty' && (
          <section className="glass-card rounded-2xl p-10 sm:p-12 flex flex-col items-center text-center gap-4">
            <h2 className="font-headline text-headline-md text-light-on-surface">No Orders Placed Yet</h2>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
              Once you order certified Rudraksh, gemstone, or Vastu pieces, Shiprocket live tracking and GST invoices appear here.
            </p>
            <GlassButton variant="primary" size="lg" onClick={() => navigate('shop')}>
              Start Shopping
            </GlassButton>
          </section>
        )}

        {/* Printable GST Tax Invoice Modal */}
        {invoiceOrder && (
          <div className="fixed inset-0 z-50 bg-space-black/60 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div className="w-full max-w-2xl glass-modal rounded-2xl p-6 md:p-8 flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between border-b border-light-outline-variant/60 pb-4">
                <div>
                  <span className="font-label text-label-sm text-light-primary uppercase">Tax Invoice &amp; Lab Record</span>
                  <h2 className="font-headline text-headline-md text-light-on-surface mt-1">{settings.businessLegalName}</h2>
                  <p className="font-mono text-mono-sm text-light-on-surface-variant">
                    GSTIN: {settings.gstin} · {settings.dispatchAddress}
                  </p>
                </div>
                <GlassButton
                  variant="secondary"
                  size="icon"
                  onClick={() => setInvoiceOrderId(null)}
                  aria-label="Close Receipt"
                >
                  <span className="material-symbols-outlined text-title-md">close</span>
                </GlassButton>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-md">
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">Order &amp; Date</span>
                  <p className="font-mono text-mono-md tabular-nums">{invoiceOrder.id} · {invoiceOrder.placedDate}</p>
                  <p className="font-mono text-mono-sm text-light-primary">AWB: {invoiceOrder.awb}</p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">Billed &amp; Shipped To</span>
                  <p className="font-title text-title-md">{invoiceOrder.customerName}</p>
                  <p className="text-light-on-surface-variant">{invoiceOrder.shippingAddressText}</p>
                </div>
              </div>
              <div className="overflow-x-auto -mx-2 px-2">
                <table className="min-w-[480px] w-full text-left border-collapse border-y border-light-outline-variant/60 text-body-md">
                  <thead>
                    <tr className="border-b border-light-outline-variant/60 font-label text-label-sm text-light-on-surface-variant">
                      <th className="py-2">Product / SKU</th>
                      <th className="py-2 text-right">Qty</th>
                      <th className="py-2 text-right">Rate</th>
                      <th className="py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoiceOrder.items.map((l) => (
                      <tr key={l.sku} className="border-b border-light-outline-variant/40">
                        <td className="py-2.5">
                          <div className="font-title text-title-md">{l.name} ({l.variantLabel})</div>
                          <div className="font-mono text-mono-sm text-light-on-surface-variant">
                            SKU: {l.sku} {l.customNotes ? `· ${l.customNotes}` : ''}
                          </div>
                        </td>
                        <td className="py-2.5 text-right font-mono tabular-nums">{l.quantity}</td>
                        <td className="py-2.5 text-right font-mono tabular-nums">{formatINR(l.unitPrice)}</td>
                        <td className="py-2.5 text-right font-mono tabular-nums">{formatINR(l.unitPrice * l.quantity)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="glass-subtle rounded-xl p-4 flex flex-col gap-1.5 text-body-md">
                {invoiceOrder.cgstAmount > 0 ? (
                  <div className="flex justify-between">
                    <span>CGST (1.5%) + SGST (1.5%)</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(invoiceOrder.cgstAmount)} + {formatINR(invoiceOrder.sgstAmount)}
                    </span>
                  </div>
                ) : (
                  <div className="flex justify-between">
                    <span>IGST ({settings.defaultGstPercent}%)</span>
                    <span className="font-mono tabular-nums">{formatINR(invoiceOrder.igstAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Document / Cert</span>
                  <span className="font-mono text-success">{invoiceOrder.labCert}</span>
                </div>
                <div className="flex justify-between font-title text-title-md border-t border-light-outline-variant/60 pt-2 mt-1">
                  <span>Total (GST Included)</span>
                  <span className="font-mono tabular-nums">{formatINR(invoiceOrder.amount)}</span>
                </div>
              </div>
              <div className="flex flex-wrap justify-end gap-3">
                <GlassButton variant="outline" size="md" onClick={() => window.print()}>
                  Print / Download PDF
                </GlassButton>
                <GlassButton variant="primary" size="md" onClick={() => setInvoiceOrderId(null)}>
                  Close
                </GlassButton>
              </div>
            </div>
          </div>
        )}
      </main>
    </StorefrontLayout>
  );
};
