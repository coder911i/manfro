import React, { useMemo, useState } from 'react';
import { AdminLayout } from '../components/AdminLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassInput, GlassSelect } from '../components/ui/GlassInput';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seedData';
import { PaymentLogEntry, ReturnReplacementRequest } from '../types/store';

export const AdminPaymentsPage: React.FC = () => {
  const {
    orders,
    paymentLog,
    refunds,
    processRefund,
    resolveReturnRequest,
    retryOrderPayment,
    sendOrderNotificationLog,
    navigate,
  } = useStore();

  const [txnFilter, setTxnFilter] = useState<'All' | PaymentLogEntry['status']>('All');
  const [search, setSearch] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState(orders[0]?.id ?? '');
  const [refundAmount, setRefundAmount] = useState('');
  const [refundType, setRefundType] = useState<'Full' | 'Partial'>('Full');
  const [reverseAwbs, setReverseAwbs] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const summary = useMemo(() => {
    const captured = paymentLog.filter((t) => t.status === 'Captured').reduce((s, t) => s + t.amount, 0);
    const codPending = paymentLog.filter((t) => t.status === 'COD Pending').reduce((s, t) => s + t.amount, 0);
    const failed = paymentLog.filter((t) => t.status === 'Failed').reduce((s, t) => s + t.amount, 0);
    const refunded = refunds.reduce((s, r) => s + r.amount, 0);
    return { captured, codPending, failed, refunded };
  }, [paymentLog, refunds]);

  const filteredTxns = paymentLog.filter((t) => {
    const matchStatus = txnFilter === 'All' ? true : t.status === txnFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      t.orderId.toLowerCase().includes(q) ||
      t.gatewayRef.toLowerCase().includes(q) ||
      t.customerName.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  // Order vs Gateway Reconciliation Audit
  const reconciliationRows = useMemo(() => {
    return orders.map((o) => {
      const txns = paymentLog.filter((t) => t.orderId === o.id);
      const latestTxn = txns[0];
      const expectedGateway =
        o.paymentStatus === 'Paid'
          ? 'Captured'
          : o.paymentStatus === 'Pending COD'
          ? 'COD Pending'
          : o.paymentStatus === 'Refunded' || o.paymentStatus === 'Partially Refunded'
          ? 'Refunded'
          : 'Failed';
      const synced = latestTxn ? latestTxn.status === expectedGateway : false;
      return { order: o, latestTxn, synced };
    });
  }, [orders, paymentLog]);

  const returnQueueOrders = orders.filter((o) => Boolean(o.returnRequest));

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) ?? orders[0];

  const handleIssueRefund = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    const amt = Number(refundAmount) || selectedOrder.amount;
    const computedType = amt < selectedOrder.amount ? 'Partial' : refundType;
    processRefund(selectedOrder.id, amt, computedType);
    sendOrderNotificationLog(selectedOrder.id, 'Email', `${computedType} Refund Initiated (${formatINR(amt)})`);
    setNotice(`${computedType} refund of ${formatINR(amt)} recorded for ${selectedOrder.id} and logged.`);
    setRefundAmount('');
  };

  return (
    <AdminLayout
      title="Payments, Gateway Reconciliation & Returns"
      subtitle="Transaction audit trail, PayU / Razorpay callback reconciliation, full & partial refunds, and reverse pickup AWB queue"
      headerActions={
        <GlassButton type="button" size="sm" variant="secondary" onClick={() => navigate('admin-orders')}>
          Open Order Fulfillment &rarr;
        </GlassButton>
      }
    >
      {/* Financial Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        <div className="glass-card-elevated rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">Captured Online Volume</span>
          <span className="font-display text-headline-lg text-success tabular-nums">{formatINR(summary.captured)}</span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant">Verified prepaid callbacks</span>
        </div>
        <div className="glass-card-elevated rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">Pending COD Collection</span>
          <span className="font-display text-headline-lg text-light-on-surface tabular-nums">
            {formatINR(summary.codPending)}
          </span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant">Awaiting courier remittance</span>
        </div>
        <div className="glass-card-elevated rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">Failed / Held Attempts</span>
          <span className="font-display text-headline-lg text-error tabular-nums">{formatINR(summary.failed)}</span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant">Idempotent retry eligible</span>
        </div>
        <div className="glass-card-elevated rounded-2xl p-5 flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">Refunds Processed</span>
          <span className="font-display text-headline-lg text-light-primary tabular-nums">
            {formatINR(summary.refunded)}
          </span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            {refunds.length} refund records
          </span>
        </div>
      </section>

      {notice && (
        <div className="glass-subtle rounded-2xl border border-light-primary/35 px-4 py-3 font-mono text-mono-sm text-light-on-primary-container">
          {notice}
        </div>
      )}

      {/* Reconciliation Audit & Refund Terminal */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 glass-card rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-light-outline-variant/60">
            <h2 className="font-title text-title-lg text-light-on-surface">
              Gateway vs Order Reconciliation Audit
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Verifies each order payment state against the latest PayU/gateway callback entry.
            </p>
          </div>

          {/* Mobile Reconciliation Cards */}
          <div className="md:hidden p-4 flex flex-col gap-3">
            {reconciliationRows.map(({ order, latestTxn, synced }) => (
              <div key={order.id} className="glass-subtle rounded-xl p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-mono-sm font-semibold text-light-on-surface tabular-nums">
                    {order.id}
                  </span>
                  <span className={`font-label text-xs ${synced ? 'text-success' : 'text-error'}`}>
                    {synced ? 'Reconciled' : 'Action Needed'}
                  </span>
                </div>
                <p className="font-mono text-xs text-light-on-surface-variant">
                  {order.paymentMethod} · {order.paymentStatus}
                </p>
                <p className="font-mono text-xs text-light-on-surface-variant">
                  {latestTxn ? `${latestTxn.gatewayRef} (${latestTxn.status})` : 'No Gateway Callback'}
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant/60">
                  <span className="font-mono text-mono-sm font-semibold tabular-nums">
                    {formatINR(order.amount)}
                  </span>
                  {order.paymentStatus === 'Failed' ? (
                    <GlassButton
                      type="button"
                      size="xs"
                      variant="primary"
                      onClick={() => {
                        retryOrderPayment(order.id, order.paymentMethod);
                        setNotice(`Marked retry capture verified for ${order.id}.`);
                      }}
                    >
                      Verify Capture
                    </GlassButton>
                  ) : (
                    <GlassButton
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => {
                        setSelectedOrderId(order.id);
                        setRefundAmount(String(order.amount));
                      }}
                    >
                      Select Refund
                    </GlassButton>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Reconciliation Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant/70 bg-white/50 font-label text-label-sm text-light-on-surface-variant">
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">Order State</th>
                  <th className="py-3 px-4">Gateway Log</th>
                  <th className="py-3 px-4">Audit</th>
                  <th className="py-3 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="font-body text-body-md divide-y divide-light-outline-variant/60">
                {reconciliationRows.map(({ order, latestTxn, synced }) => (
                  <tr key={order.id} className="hover:bg-white/50 transition-colors">
                    <td className="py-3 px-4 font-mono text-mono-sm tabular-nums">
                      <div>{order.id}</div>
                      <div className="text-light-on-surface-variant">{formatINR(order.amount)}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-mono-sm">
                      {order.paymentMethod} · {order.paymentStatus}
                    </td>
                    <td className="py-3 px-4 font-mono text-mono-sm">
                      {latestTxn ? `${latestTxn.gatewayRef} (${latestTxn.status})` : 'No Gateway Callback'}
                    </td>
                    <td className="py-3 px-4 font-label text-label-sm">
                      <span className={synced ? 'text-success' : 'text-error'}>
                        {synced ? 'Reconciled' : 'Action Needed'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {order.paymentStatus === 'Failed' ? (
                        <GlassButton
                          type="button"
                          size="xs"
                          variant="primary"
                          onClick={() => {
                            retryOrderPayment(order.id, order.paymentMethod);
                            setNotice(`Marked retry capture verified for ${order.id}.`);
                          }}
                        >
                          Verify Capture
                        </GlassButton>
                      ) : (
                        <GlassButton
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => {
                            setSelectedOrderId(order.id);
                            setRefundAmount(String(order.amount));
                          }}
                        >
                          Select Refund
                        </GlassButton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Refund Terminal */}
        <form
          onSubmit={handleIssueRefund}
          className="xl:col-span-5 glass-card-elevated rounded-2xl p-5 sm:p-6 flex flex-col gap-4"
        >
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface">Full / Partial Refund Terminal</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Initiates refund to the original payment source and posts an automated customer notification log.
            </p>
          </div>
          <GlassSelect
            label="Select Order"
            value={selectedOrder?.id ?? ''}
            onChange={(e) => {
              setSelectedOrderId(e.target.value);
              const found = orders.find((o) => o.id === e.target.value);
              if (found) setRefundAmount(String(found.amount));
            }}
            className="font-mono text-mono-sm"
          >
            {orders.map((o) => (
              <option key={o.id} value={o.id}>
                {o.id} — {o.customerName} ({formatINR(o.amount)} · {o.paymentStatus})
              </option>
            ))}
          </GlassSelect>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <GlassSelect
              label="Refund Type"
              value={refundType}
              onChange={(e) => setRefundType(e.target.value as 'Full' | 'Partial')}
            >
              <option value="Full">Full Refund</option>
              <option value="Partial">Partial Refund</option>
            </GlassSelect>
            <GlassInput
              label="Refund Amount (INR)"
              type="number"
              min={1}
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
              placeholder={selectedOrder ? String(selectedOrder.amount) : '0'}
              className="font-mono text-mono-sm tabular-nums"
            />
          </div>
          <GlassButton type="submit" fullWidth variant="primary">
            Process Refund &amp; Notify Customer
          </GlassButton>

          {refunds.length > 0 && (
            <div className="border-t border-light-outline-variant/60 pt-4 flex flex-col gap-2">
              <h3 className="font-label text-label-sm text-light-on-surface-variant">Recent Refund Ledger</h3>
              {refunds.slice(0, 4).map((r) => (
                <div key={r.id} className="glass-subtle rounded-xl p-3 flex justify-between items-center gap-2 text-body-md">
                  <div className="min-w-0">
                    <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                      {r.id} · {r.orderId}
                    </span>
                    <p className="truncate text-light-on-surface-variant">{r.status}</p>
                  </div>
                  <span className="font-mono tabular-nums font-medium shrink-0">{formatINR(r.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>

      {/* Return & Replacement Queue with Reverse Pickup AWB */}
      <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
        <div>
          <h2 className="font-title text-title-lg text-light-on-surface tabular-nums">
            Returns, Replacements &amp; Reverse Pickup Queue ({returnQueueOrders.length})
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Inspect customer reasons and issue Shiprocket reverse pickup AWB before authorizing refund.
          </p>
        </div>

        {returnQueueOrders.length === 0 ? (
          <p className="font-body text-body-md text-light-on-surface-variant">
            No active return or replacement requests in queue.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {returnQueueOrders.map((ord) => {
              const req = ord.returnRequest!;
              const revAwb = reverseAwbs[ord.id] ?? req.reverseAwb ?? '';
              return (
                <article key={ord.id} className="glass-subtle rounded-2xl p-4 flex flex-col gap-3">
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                      {ord.id} · {req.type}
                    </span>
                    <span className="font-label text-label-sm">{req.adminStatus}</span>
                  </div>
                  <p className="font-title text-title-md">
                    {ord.customerName} — {ord.productName}
                  </p>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Reason: “{req.reason}” {req.photoNote ? `(${req.photoNote})` : ''}
                  </p>
                  <GlassInput
                    type="text"
                    value={revAwb}
                    onChange={(e) => setReverseAwbs({ ...reverseAwbs, [ord.id]: e.target.value })}
                    placeholder="Reverse Pickup AWB (e.g. SR-REV-99210)"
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
                        onClick={() => {
                          resolveReturnRequest(ord.id, dec, revAwb || `SR-REV-${Date.now().toString().slice(-5)}`);
                          setNotice(`Updated return ${ord.id} -> ${dec}`);
                        }}
                      >
                        {dec}
                      </GlassButton>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Full Payment Gateway Log */}
      <section className="glass-card rounded-2xl overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-light-outline-variant/60 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Captured', 'Failed', 'COD Pending', 'Refunded'] as const).map((st) => (
              <GlassButton
                key={st}
                type="button"
                size="xs"
                variant={txnFilter === st ? 'primary' : 'secondary'}
                onClick={() => setTxnFilter(st)}
              >
                {st}
              </GlassButton>
            ))}
          </div>
          <div className="w-full lg:w-68">
            <GlassInput
              type="search"
              leadingIcon="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID, gateway ref, customer..."
              className="rounded-full"
            />
          </div>
        </div>

        {/* Mobile Log Cards */}
        <div className="md:hidden p-4 flex flex-col gap-3">
          {filteredTxns.map((txn) => (
            <div key={txn.id} className="glass-subtle rounded-xl p-4 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-mono-sm text-light-primary">{txn.gatewayRef}</span>
                <span
                  className={`font-label text-xs ${
                    txn.status === 'Failed'
                      ? 'text-error'
                      : txn.status === 'Captured'
                      ? 'text-success'
                      : 'text-light-on-surface-variant'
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

        {/* Desktop Log Table */}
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
              {filteredTxns.map((txn) => (
                <tr key={txn.id} className="hover:bg-white/50 transition-colors">
                  <td className="py-3 px-5 font-mono text-mono-sm text-light-primary">{txn.gatewayRef}</td>
                  <td className="py-3 px-5 font-mono text-mono-sm tabular-nums">{txn.orderId}</td>
                  <td className="py-3 px-5">{txn.customerName}</td>
                  <td className="py-3 px-5">{txn.method}</td>
                  <td className="py-3 px-5 font-mono tabular-nums">{formatINR(txn.amount)}</td>
                  <td className="py-3 px-5 font-label text-label-sm">
                    <span
                      className={
                        txn.status === 'Failed'
                          ? 'text-error'
                          : txn.status === 'Captured'
                          ? 'text-success'
                          : 'text-light-on-surface-variant'
                      }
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
    </AdminLayout>
  );
};
