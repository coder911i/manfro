import React, { useState } from 'react';
import { AdminLayout } from '../components/AdminLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassInput, GlassSelect, GlassTextarea } from '../components/ui/GlassInput';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seedData';
import { Order, OrderStatus, ReturnReplacementRequest, ShippingRule } from '../types/store';

const PIPELINE_STATUSES: OrderStatus[] = [
  'Order Placed',
  'Order Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Return Requested',
  'Cancelled',
];

export const AdminOrdersPage: React.FC = () => {
  const {
    orders,
    paymentLog,
    shippingRules,
    settings,
    updateOrderStatus,
    bulkUpdateOrderStatus,
    sendOrderNotificationLog,
    processRefund,
    resolveReturnRequest,
    updateShippingRules,
    navigate,
  } = useStore();

  const [tab, setTab] = useState<'orders' | 'payments' | 'shipping'>('orders');
  const [filter, setFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string>(orders[0]?.id ?? '');
  const [selectedBulkIds, setSelectedBulkIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<OrderStatus>('Packed');

  const [awbDraft, setAwbDraft] = useState('');
  const [notesDraft, setNotesDraft] = useState('');
  const [reverseAwbDraft, setReverseAwbDraft] = useState('');
  const [notifChannel, setNotifChannel] = useState<'Email' | 'WhatsApp' | 'SMS'>('WhatsApp');
  const [notifSubject, setNotifSubject] = useState('Order Shipped & Tracking Link');
  const [refundAmountDraft, setRefundAmountDraft] = useState('');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [printLabelOrder, setPrintLabelOrder] = useState<Order | null>(null);

  const [rulesDraft, setRulesDraft] = useState<ShippingRule>(shippingRules);
  const [rulesSaved, setRulesSaved] = useState(false);

  const filtered = orders.filter((o) => (filter === 'All' ? true : o.status === filter));
  const inspected = orders.find((o) => o.id === selectedId) ?? orders[0];

  const handleSelectOrder = (order: Order) => {
    setSelectedId(order.id);
    setAwbDraft(order.awb);
    setNotesDraft(order.fulfillmentNotes || '');
    setRefundAmountDraft(String(order.amount));
    setStatusNotice(null);
  };

  const toggleBulkId = (id: string) => {
    setSelectedBulkIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <AdminLayout
      title="Orders, Fulfillment, Payments & Shipping"
      subtitle="7-stage Shiprocket lifecycle, bulk status actions, GST labels, refunds & shipping rules"
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <GlassButton type="button" size="sm" variant="secondary" onClick={() => navigate('admin-payments')}>
            Reconciliation &amp; Refunds &rarr;
          </GlassButton>
          <span className="rounded-full bg-light-primary-container text-light-on-primary-container px-4 py-1.5 font-mono text-mono-sm tabular-nums whitespace-nowrap">
            {orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.status)).length} Active Orders
          </span>
        </div>
      }
    >
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-light-outline-variant/70 pb-3">
        {[
          { id: 'orders' as const, label: `Order Management (${orders.length})` },
          { id: 'payments' as const, label: `Payment Log & Refunds (${paymentLog.length})` },
          { id: 'shipping' as const, label: 'Shiprocket Rates & COD Rules' },
        ].map((t) => (
          <GlassButton
            key={t.id}
            type="button"
            size="sm"
            variant={tab === t.id ? 'primary' : 'secondary'}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </GlassButton>
        ))}
      </div>

      {/* Tab 1: Orders + Bulk + Inspector */}
      {tab === 'orders' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <section className="xl:col-span-8 glass-card rounded-2xl overflow-hidden">
            <div className="px-4 sm:px-5 py-4 border-b border-light-outline-variant/60 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {['All', 'Order Placed', 'Order Confirmed', 'Processing', 'Packed', 'Shipped', 'Return Requested'].map(
                  (f) => (
                    <GlassButton
                      key={f}
                      type="button"
                      size="xs"
                      variant={filter === f ? 'primary' : 'secondary'}
                      onClick={() => setFilter(f)}
                    >
                      {f}
                    </GlassButton>
                  )
                )}
              </div>

              {selectedBulkIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-light-primary-container px-3 py-1.5">
                  <span className="font-mono text-mono-sm text-light-on-primary-container tabular-nums">
                    {selectedBulkIds.length} selected:
                  </span>
                  <select
                    value={bulkStatus}
                    onChange={(e) => setBulkStatus(e.target.value as OrderStatus)}
                    className="rounded-lg border border-light-outline-variant bg-white px-2.5 py-1 font-label text-label-sm"
                  >
                    {PIPELINE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <GlassButton
                    type="button"
                    size="xs"
                    variant="primary"
                    onClick={() => {
                      bulkUpdateOrderStatus(selectedBulkIds, bulkStatus);
                      setSelectedBulkIds([]);
                    }}
                  >
                    Apply Bulk
                  </GlassButton>
                </div>
              )}
            </div>

            {/* Mobile Order Cards */}
            <div className="md:hidden p-4 flex flex-col gap-3">
              {filtered.map((order) => (
                <div
                  key={order.id}
                  className={`rounded-xl p-4 flex flex-col gap-2.5 border ${
                    inspected?.id === order.id
                      ? 'bg-light-primary-container/50 border-light-primary/50'
                      : 'glass-subtle border-light-outline-variant/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedBulkIds.includes(order.id)}
                        onChange={() => toggleBulkId(order.id)}
                        aria-label={`Select ${order.id}`}
                        className="w-4 h-4 accent-light-primary"
                      />
                      <span className="font-mono text-mono-sm font-semibold text-light-primary tabular-nums">
                        {order.id}
                      </span>
                    </label>
                    <span className="rounded-full bg-white/80 border border-light-outline-variant/60 px-2.5 py-0.5 font-label text-xs">
                      {order.status}
                    </span>
                  </div>
                  <div>
                    <p className="font-title text-title-md text-light-on-surface">{order.customerName}</p>
                    <p className="font-mono text-xs text-light-on-surface-variant tabular-nums">
                      {order.placedDate} · PIN {order.pincode} · {order.paymentMethod}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-light-outline-variant/60 pt-2">
                    <span className="font-mono text-mono-md font-semibold tabular-nums">
                      {formatINR(order.amount)}
                    </span>
                    <GlassButton type="button" size="xs" variant="outline" onClick={() => handleSelectOrder(order)}>
                      Manage
                    </GlassButton>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant/70 bg-white/50 font-label text-label-sm text-light-on-surface-variant">
                    <th className="py-3 px-4">Sel</th>
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Customer / PIN</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Action</th>
                  </tr>
                </thead>
                <tbody className="font-body text-body-md divide-y divide-light-outline-variant/60">
                  {filtered.map((order) => (
                    <tr
                      key={order.id}
                      className={
                        inspected?.id === order.id ? 'bg-light-primary-container/35' : 'hover:bg-white/50 transition-colors'
                      }
                    >
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={selectedBulkIds.includes(order.id)}
                          onChange={() => toggleBulkId(order.id)}
                          aria-label={`Select ${order.id}`}
                          className="w-4 h-4 accent-light-primary"
                        />
                      </td>
                      <td className="py-3 px-4 font-mono text-mono-sm tabular-nums">
                        <div>{order.id}</div>
                        <div className="text-light-on-surface-variant">{order.placedDate}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-title text-title-md">{order.customerName}</div>
                        <div className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          PIN {order.pincode} · {order.paymentMethod}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="glass-subtle rounded-full px-2.5 py-0.5 font-label text-label-sm whitespace-nowrap">
                          {order.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-mono-sm tabular-nums">{formatINR(order.amount)}</td>
                      <td className="py-3 px-4">
                        <GlassButton type="button" size="xs" variant="outline" onClick={() => handleSelectOrder(order)}>
                          Manage
                        </GlassButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Inspector */}
          {inspected && (
            <aside className="xl:col-span-4 glass-card-elevated rounded-2xl p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2 border-b border-light-outline-variant/60 pb-3">
                <div>
                  <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
                    Fulfillment Inspector
                  </span>
                  <h2 className="font-headline text-headline-md tabular-nums">{inspected.id}</h2>
                </div>
                <GlassButton type="button" size="xs" variant="outline" onClick={() => setPrintLabelOrder(inspected)}>
                  Print Label / GST
                </GlassButton>
              </div>

              <div className="glass-subtle rounded-xl p-3.5 flex flex-col gap-1.5 text-body-md">
                <div className="font-title text-title-md">
                  {inspected.customerName} ({inspected.customerPhone})
                </div>
                <div className="text-light-on-surface-variant">{inspected.shippingAddressText}</div>
                <div className="font-mono text-mono-sm text-light-primary pt-1">
                  {inspected.items.map((i) => `${i.sku} (${i.variantLabel} × ${i.quantity})`).join(', ')}
                </div>
              </div>

              <GlassSelect
                label="Lifecycle Stage"
                value={inspected.status}
                onChange={(e) => {
                  updateOrderStatus(inspected.id, e.target.value as OrderStatus, awbDraft, notesDraft);
                  setStatusNotice(`Stage updated to ${e.target.value}.`);
                }}
              >
                {PIPELINE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </GlassSelect>

              <GlassInput
                label="Shiprocket AWB Number"
                type="text"
                value={awbDraft}
                onChange={(e) => setAwbDraft(e.target.value)}
                placeholder="e.g. BD-774839201"
                className="font-mono text-mono-sm"
              />

              <GlassTextarea
                label="Fulfillment / Custom Bracelet Size Notes"
                rows={2}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Carry custom wrist inches or PoD notes into packing..."
              />

              <div className="flex flex-wrap gap-2">
                <GlassButton
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    updateOrderStatus(
                      inspected.id,
                      inspected.status === 'Order Placed' ? 'Order Confirmed' : inspected.status,
                      awbDraft,
                      notesDraft
                    );
                    setStatusNotice('AWB & fulfillment notes saved.');
                  }}
                  className="flex-1"
                >
                  Save Dispatch Details
                </GlassButton>
                <GlassButton
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const assignedAwb =
                      awbDraft.startsWith('BD-') || awbDraft.startsWith('SR-')
                        ? awbDraft
                        : `SR-${Math.floor(774830000 + Math.random() * 90000)}`;
                    setAwbDraft(assignedAwb);
                    updateOrderStatus(inspected.id, 'Shipped', assignedAwb, notesDraft);
                    sendOrderNotificationLog(inspected.id, 'WhatsApp', `Shiprocket AWB ${assignedAwb} Dispatched`);
                    setStatusNotice(`Shiprocket pickup scheduled (${assignedAwb}) & WhatsApp alert logged.`);
                  }}
                >
                  Schedule Shiprocket Pickup
                </GlassButton>
              </div>

              {/* Order Notification / Email Logs */}
              <div className="border-t border-light-outline-variant/60 pt-3 flex flex-col gap-2">
                <span className="font-label text-label-sm">Customer Notification Logs</span>
                <div className="flex flex-col sm:flex-row gap-2">
                  <GlassSelect
                    value={notifChannel}
                    onChange={(e) => setNotifChannel(e.target.value as 'Email' | 'WhatsApp' | 'SMS')}
                    containerClassName="sm:w-32"
                  >
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Email">Email</option>
                    <option value="SMS">SMS (DLT)</option>
                  </GlassSelect>
                  <GlassInput
                    type="text"
                    value={notifSubject}
                    onChange={(e) => setNotifSubject(e.target.value)}
                    placeholder="Notification subject"
                    containerClassName="flex-1"
                  />
                  <GlassButton
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      if (!notifSubject.trim()) return;
                      sendOrderNotificationLog(inspected.id, notifChannel, notifSubject.trim());
                      setStatusNotice(`${notifChannel} notification logged for ${inspected.id}.`);
                    }}
                  >
                    Send Alert
                  </GlassButton>
                </div>
                {(inspected.emailLogs ?? []).length > 0 && (
                  <div className="flex flex-col gap-1 max-h-28 overflow-y-auto">
                    {inspected.emailLogs!.map((log) => (
                      <div
                        key={log.id}
                        className="glass-subtle rounded-lg px-2.5 py-1.5 font-mono text-mono-sm text-light-on-surface-variant flex justify-between gap-2"
                      >
                        <span className="truncate">
                          [{log.channel}] {log.subject}
                        </span>
                        <span className="shrink-0 text-success tabular-nums">{log.timestamp}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {inspected.returnRequest && (
                <div className="rounded-xl border border-error/40 bg-error/5 p-3.5 flex flex-col gap-2">
                  <span className="font-label text-label-sm text-error">
                    Customer {inspected.returnRequest.type}: {inspected.returnRequest.adminStatus}
                  </span>
                  <p className="font-body text-body-md">{inspected.returnRequest.reason}</p>
                  <GlassInput
                    type="text"
                    value={reverseAwbDraft}
                    onChange={(e) => setReverseAwbDraft(e.target.value)}
                    placeholder="Reverse Pickup AWB (optional)"
                    className="font-mono text-mono-sm"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        'Approved · Reverse Pickup Scheduled',
                        'Approved · Refunded',
                        'Rejected',
                      ] as ReturnReplacementRequest['adminStatus'][]
                    ).map((dec) => (
                      <GlassButton
                        key={dec}
                        type="button"
                        size="xs"
                        variant="secondary"
                        onClick={() => resolveReturnRequest(inspected.id, dec, reverseAwbDraft || undefined)}
                      >
                        {dec}
                      </GlassButton>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t border-light-outline-variant/60 pt-3 flex flex-col gap-2">
                <span className="font-label text-label-sm">Issue Full / Partial Refund</span>
                <div className="flex flex-col sm:flex-row gap-2">
                  <GlassInput
                    type="number"
                    value={refundAmountDraft}
                    onChange={(e) => setRefundAmountDraft(e.target.value)}
                    placeholder="Amount INR"
                    className="font-mono text-mono-sm tabular-nums"
                    containerClassName="flex-1"
                  />
                  <GlassButton
                    type="button"
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      const amt = Number(refundAmountDraft) || inspected.amount;
                      processRefund(inspected.id, amt, amt >= inspected.amount ? 'Full' : 'Partial');
                      setStatusNotice(`Refund of ${formatINR(amt)} recorded in Payment Log.`);
                    }}
                  >
                    Process Refund
                  </GlassButton>
                </div>
              </div>

              {statusNotice && <p className="font-mono text-mono-sm text-success">{statusNotice}</p>}
            </aside>
          )}
        </div>
      )}

      {/* Tab 2: Payment Gateway Log */}
      {tab === 'payments' && (
        <section className="glass-card rounded-2xl overflow-hidden">
          <div className="md:hidden p-4 flex flex-col gap-3">
            {paymentLog.map((txn) => (
              <div key={txn.id} className="glass-subtle rounded-xl p-4 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-mono-sm text-light-primary">{txn.gatewayRef}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-label text-xs ${
                      txn.status === 'Failed'
                        ? 'bg-error/10 text-error'
                        : txn.status === 'Captured'
                        ? 'bg-success/15 text-success'
                        : 'bg-light-primary-container text-light-on-primary-container'
                    }`}
                  >
                    {txn.status}
                  </span>
                </div>
                <p className="font-title text-title-md">
                  {txn.customerName} · {txn.orderId}
                </p>
                <div className="flex items-center justify-between font-mono text-mono-sm pt-1">
                  <span className="text-light-on-surface-variant">
                    {txn.method} · {txn.timestamp}
                  </span>
                  <span className="font-semibold tabular-nums">{formatINR(txn.amount)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant/70 bg-white/50 font-label text-label-sm text-light-on-surface-variant">
                  <th className="py-3 px-5">Gateway Ref</th>
                  <th className="py-3 px-5">Order ID</th>
                  <th className="py-3 px-5">Customer</th>
                  <th className="py-3 px-5">Method</th>
                  <th className="py-3 px-5">Amount</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="font-body text-body-md divide-y divide-light-outline-variant/60">
                {paymentLog.map((txn) => (
                  <tr key={txn.id} className="hover:bg-white/50 transition-colors">
                    <td className="py-3 px-5 font-mono text-mono-sm text-light-primary">{txn.gatewayRef}</td>
                    <td className="py-3 px-5 font-mono text-mono-sm tabular-nums">{txn.orderId}</td>
                    <td className="py-3 px-5">{txn.customerName}</td>
                    <td className="py-3 px-5">{txn.method}</td>
                    <td className="py-3 px-5 font-mono tabular-nums">{formatINR(txn.amount)}</td>
                    <td className="py-3 px-5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                          txn.status === 'Failed'
                            ? 'bg-error/10 text-error'
                            : txn.status === 'Captured'
                            ? 'bg-success/15 text-success'
                            : 'bg-light-primary-container text-light-on-primary-container'
                        }`}
                      >
                        {txn.status}
                      </span>
                    </td>
                    <td className="py-3 px-5 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {txn.timestamp}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Tab 3: Shipping Rules & Fallback Rates */}
      {tab === 'shipping' && (
        <section className="max-w-2xl glass-card-elevated rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
          <h2 className="font-title text-title-lg text-light-on-surface">
            Shiprocket Fallback Rates &amp; COD Guardrails
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <GlassInput
              label="Free Insured Shipping Threshold (INR)"
              type="number"
              value={rulesDraft.freeShippingThreshold}
              onChange={(e) => setRulesDraft({ ...rulesDraft, freeShippingThreshold: Number(e.target.value) || 0 })}
              className="font-mono tabular-nums"
            />
            <GlassInput
              label="North India Zone Rate (INR)"
              type="number"
              value={rulesDraft.northZoneRate}
              onChange={(e) => setRulesDraft({ ...rulesDraft, northZoneRate: Number(e.target.value) || 0 })}
              className="font-mono tabular-nums"
            />
            <GlassInput
              label="Rest of India Rate (INR)"
              type="number"
              value={rulesDraft.restOfIndiaRate}
              onChange={(e) => setRulesDraft({ ...rulesDraft, restOfIndiaRate: Number(e.target.value) || 0 })}
              className="font-mono tabular-nums"
            />
            <GlassInput
              label="Remote Zone Rate (INR)"
              type="number"
              value={rulesDraft.remoteZoneRate}
              onChange={(e) => setRulesDraft({ ...rulesDraft, remoteZoneRate: Number(e.target.value) || 0 })}
              className="font-mono tabular-nums"
            />
            <GlassInput
              label="Cash on Delivery Handling Charge (INR)"
              type="number"
              value={rulesDraft.codCharge}
              onChange={(e) => setRulesDraft({ ...rulesDraft, codCharge: Number(e.target.value) || 0 })}
              className="font-mono tabular-nums"
            />
            <GlassInput
              label="COD Max Order Value Limit (INR)"
              type="number"
              value={rulesDraft.codMaxOrderValue}
              onChange={(e) => setRulesDraft({ ...rulesDraft, codMaxOrderValue: Number(e.target.value) || 0 })}
              className="font-mono tabular-nums"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <GlassButton
              type="button"
              variant="primary"
              onClick={() => {
                updateShippingRules(rulesDraft);
                setRulesSaved(true);
                setTimeout(() => setRulesSaved(false), 3000);
              }}
            >
              Save Shipping Rules
            </GlassButton>
            {rulesSaved && (
              <span className="font-mono text-mono-sm text-success">Shipping rules synced to Cart &amp; PDP.</span>
            )}
          </div>
        </section>
      )}

      {/* Printable Shipping Label & GST Invoice Slip */}
      {printLabelOrder && (
        <div
          className="fixed inset-0 z-50 bg-space-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg glass-modal rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex justify-between items-start border-b border-light-outline-variant/60 pb-3">
              <div>
                <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
                  Shiprocket Dispatch Label
                </span>
                <h2 className="font-headline text-headline-md tabular-nums">{printLabelOrder.id}</h2>
              </div>
              <GlassButton type="button" size="xs" variant="ghost" onClick={() => setPrintLabelOrder(null)}>
                Close
              </GlassButton>
            </div>
            <div className="glass-subtle rounded-xl border border-dashed border-light-outline p-4 flex flex-col gap-2 font-body text-body-md">
              <p>
                <strong>Ship From:</strong> {settings.businessLegalName} (GSTIN: {settings.gstin}) ·{' '}
                {settings.dispatchAddress}
              </p>
              <p>
                <strong>Deliver To:</strong> {printLabelOrder.customerName} ({printLabelOrder.customerPhone})
              </p>
              <p>{printLabelOrder.shippingAddressText}</p>
              <p className="font-mono text-mono-sm">
                AWB: {printLabelOrder.awb} · Courier: {printLabelOrder.courierName}
              </p>
              <p className="font-mono text-mono-sm">
                Contents: {printLabelOrder.items.map((i) => `${i.name} [${i.variantLabel}] × ${i.quantity}`).join('; ')}
              </p>
              {printLabelOrder.fulfillmentNotes && (
                <p className="font-mono text-mono-sm text-light-primary">
                  Packer Note: {printLabelOrder.fulfillmentNotes}
                </p>
              )}
              <p className="font-mono text-mono-sm tabular-nums">
                Payment: {printLabelOrder.paymentMethod} ({printLabelOrder.paymentStatus}) · Total{' '}
                {formatINR(printLabelOrder.amount)}
              </p>
            </div>
            <GlassButton type="button" variant="primary" onClick={() => window.print()}>
              Print Label / Slip
            </GlassButton>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
