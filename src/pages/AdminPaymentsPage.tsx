import React, { useMemo, useState } from 'react';
import { AdminLayout } from '../components/AdminLayout';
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
        <button
          type="button"
          onClick={() => navigate('admin-orders')}
          className="rounded-full border border-light-outline-variant bg-light-surface px-4 py-2 font-label text-label-sm hover:bg-light-surface-container-low whitespace-nowrap"
        >
          Open Order Fulfillment &rarr;
        </button>
      }
    >
      {/* Financial Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="rounded-xl bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">Captured Online Volume</span>
          <span className="font-display text-headline-lg text-success tabular-nums">{formatINR(summary.captured)}</span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant">Verified prepaid callbacks</span>
        </div>
        <div className="rounded-xl bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">Pending COD Collection</span>
          <span className="font-display text-headline-lg text-light-on-surface tabular-nums">
            {formatINR(summary.codPending)}
          </span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant">Awaiting courier remittance</span>
        </div>
        <div className="rounded-xl bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">Failed / Held Attempts</span>
          <span className="font-display text-headline-lg text-error tabular-nums">{formatINR(summary.failed)}</span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant">Idempotent retry eligible</span>
        </div>
        <div className="rounded-xl bg-light-surface border border-light-outline-variant p-5 flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">Refunds Processed</span>
          <span className="font-display text-headline-lg text-light-primary tabular-nums">
            {formatINR(summary.refunded)}
          </span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant">{refunds.length} refund records</span>
        </div>
      </section>

      {notice && (
        <div className="rounded-xl bg-light-primary-container border border-light-primary/30 px-4 py-3 font-mono text-mono-sm text-light-on-primary-container">
          {notice}
        </div>
      )}

      {/* Reconciliation Audit & Refund Terminal */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 rounded-xl bg-light-surface border border-light-outline-variant overflow-hidden">
          <div className="px-5 py-4 border-b border-light-outline-variant flex items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface">
                Gateway vs Order Reconciliation Audit
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Verifies each order payment state against the latest PayU/gateway callback entry.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low font-label text-label-sm text-light-on-surface-variant">
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">Order State</th>
                  <th className="py-3 px-4">Gateway Log</th>
                  <th className="py-3 px-4">Audit</th>
                  <th className="py-3 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="font-body text-body-md divide-y divide-light-outline-variant">
                {reconciliationRows.map(({ order, latestTxn, synced }) => (
                  <tr key={order.id} className="hover:bg-light-surface-container-low/50">
                    <td className="py-3 px-4 font-mono text-mono-sm">
                      <div>{order.id}</div>
                      <div className="text-light-on-surface-variant tabular-nums">{formatINR(order.amount)}</div>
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
                        <button
                          type="button"
                          onClick={() => {
                            retryOrderPayment(order.id, order.paymentMethod);
                            setNotice(`Marked retry capture verified for ${order.id}.`);
                          }}
                          className="font-label text-label-sm text-light-primary hover:underline"
                        >
                          Verify Capture
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrderId(order.id);
                            setRefundAmount(String(order.amount));
                          }}
                          className="font-label text-label-sm text-light-on-surface-variant hover:text-light-primary"
                        >
                          Select Refund
                        </button>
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
          className="xl:col-span-5 rounded-xl bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4"
        >
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface">Full / Partial Refund Terminal</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Initiates refund to the original payment source and posts an automated customer notification log.
            </p>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Select Order</span>
            <select
              value={selectedOrder?.id ?? ''}
              onChange={(e) => {
                setSelectedOrderId(e.target.value);
                const found = orders.find((o) => o.id === e.target.value);
                if (found) setRefundAmount(String(found.amount));
              }}
              className="rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-mono-sm"
            >
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.id} — {o.customerName} ({formatINR(o.amount)} · {o.paymentStatus})
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Refund Type</span>
              <select
                value={refundType}
                onChange={(e) => setRefundType(e.target.value as 'Full' | 'Partial')}
                className="rounded-md border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md"
              >
                <option value="Full">Full Refund</option>
                <option value="Partial">Partial Refund</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Refund Amount (INR)</span>
              <input
                type="number"
                min={1}
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                placeholder={selectedOrder ? String(selectedOrder.amount) : '0'}
                className="rounded-md border border-light-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </label>
          </div>
          <button
            type="submit"
            className="rounded-full bg-light-primary text-light-on-primary py-2.5 font-label text-label-lg hover:bg-light-secondary"
          >
            Process Refund &amp; Notify Customer
          </button>

          {refunds.length > 0 && (
            <div className="border-t border-light-outline-variant pt-4 flex flex-col gap-2">
              <h3 className="font-label text-label-sm text-light-on-surface-variant">Recent Refund Ledger</h3>
              {refunds.slice(0, 4).map((r) => (
                <div key={r.id} className="rounded-lg bg-light-surface-container-low p-3 flex justify-between items-center gap-2 text-body-md">
                  <div className="min-w-0">
                    <span className="font-mono text-mono-sm text-light-primary">{r.id} · {r.orderId}</span>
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
      <section className="rounded-xl bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
        <div>
          <h2 className="font-title text-title-lg text-light-on-surface">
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
                <article key={ord.id} className="rounded-xl border border-light-outline-variant bg-light-surface-container-low p-4 flex flex-col gap-3">
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-mono text-mono-sm text-light-primary">
                      {ord.id} · {req.type}
                    </span>
                    <span className="font-label text-label-sm">{req.adminStatus}</span>
                  </div>
                  <p className="font-title text-title-md">{ord.customerName} — {ord.productName}</p>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Reason: “{req.reason}” {req.photoNote ? `(${req.photoNote})` : ''}
                  </p>
                  <input
                    type="text"
                    value={revAwb}
                    onChange={(e) => setReverseAwbs({ ...reverseAwbs, [ord.id]: e.target.value })}
                    placeholder="Reverse Pickup AWB (e.g. SR-REV-99210)"
                    className="rounded-md border border-light-outline-variant bg-light-surface px-3 py-1.5 font-mono text-mono-sm"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        'Approved · Reverse Pickup Scheduled',
                        'Approved · Refunded',
                        'Rejected',
                      ] as ReturnReplacementRequest['adminStatus'][]
                    ).map((dec) => (
                      <button
                        key={dec}
                        type="button"
                        onClick={() => {
                          resolveReturnRequest(ord.id, dec, revAwb || `SR-REV-${Date.now().toString().slice(-5)}`);
                          setNotice(`Updated return ${ord.id} -> ${dec}`);
                        }}
                        className="rounded-full border border-light-outline-variant bg-light-surface px-3 py-1 font-label text-label-sm hover:border-light-primary"
                      >
                        {dec}
                      </button>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Full Payment Gateway Log */}
      <section className="rounded-xl bg-light-surface border border-light-outline-variant overflow-hidden">
        <div className="px-6 py-4 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Captured', 'Failed', 'COD Pending', 'Refunded'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setTxnFilter(st)}
                className={
                  txnFilter === st
                    ? 'rounded-full bg-light-primary text-light-on-primary px-3.5 py-1 font-label text-label-sm'
                    : 'rounded-full border border-light-outline-variant px-3.5 py-1 font-label text-label-sm text-light-on-surface-variant'
                }
              >
                {st}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, gateway ref, customer..."
            className="w-full sm:w-64 rounded-full border border-light-outline-variant px-4 py-2 font-body text-body-md"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low font-label text-label-sm text-light-on-surface-variant">
                <th className="py-3 px-5">Gateway Ref</th>
                <th className="py-3 px-5">Order ID</th>
                <th className="py-3 px-5">Customer</th>
                <th className="py-3 px-5">Method</th>
                <th className="py-3 px-5">Amount</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="font-body text-body-md divide-y divide-light-outline-variant">
              {filteredTxns.map((txn) => (
                <tr key={txn.id}>
                  <td className="py-3 px-5 font-mono text-mono-sm text-light-primary">{txn.gatewayRef}</td>
                  <td className="py-3 px-5 font-mono text-mono-sm">{txn.orderId}</td>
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
                  <td className="py-3 px-5 font-mono text-mono-sm text-light-on-surface-variant">{txn.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminLayout>
  );
};
