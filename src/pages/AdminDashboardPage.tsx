import React from 'react';
import { AdminLayout } from '../components/AdminLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seedData';

export const AdminDashboardPage: React.FC = () => {
  const {
    orders,
    products,
    paymentLog,
    consultations,
    podRequests,
    reviews,
    tickets,
    coupons,
    bestSellerMode,
    setBestSellerMode,
    navigate,
  } = useStore();

  const paidOrders = orders.filter((o) => o.status !== 'Cancelled');
  const grossRevenue = paidOrders.reduce((s, o) => s + o.amount, 0);
  const avgOrderValue = Math.round(grossRevenue / Math.max(1, paidOrders.length));
  const awaitingDispatch = orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.status)).length;
  const capturedTxns = paymentLog.filter((p) => p.status === 'Captured').length;
  const paymentSuccessRate = paymentLog.length > 0 ? Math.round((capturedTxns / paymentLog.length) * 100) : 100;

  const lowStockProducts = products.filter((p) => p.stock <= 8 || p.variants.some((v) => v.stock <= 4)).slice(0, 5);
  const pendingReviewsCount = reviews.filter((r) => r.status === 'Pending').length;
  const pendingConsultCount = consultations.filter((c) => c.status === 'Pending Admin Review').length;
  const pendingPodCount = podRequests.filter((p) => p.status === 'Pending Review').length;
  const openTicketsCount = tickets.filter((t) => t.status !== 'Resolved').length;

  const handleDownloadCsv = (type: 'orders' | 'sales-summary') => {
    const rows =
      type === 'orders'
        ? [
            ['Order ID', 'Date', 'Customer', 'PIN', 'Items', 'Amount INR', 'Payment', 'Status'],
            ...orders.map((o) => [
              o.id,
              o.placedDate,
              `"${o.customerName}"`,
              o.pincode,
              `"${o.productName}"`,
              String(o.amount),
              `${o.paymentMethod} (${o.paymentStatus})`,
              o.status,
            ]),
          ]
        : [
            ['Category', 'SKU Count', 'Total Stock'],
            ...['Rudraksh', 'Gemstones', 'Crystals', 'Bracelets', 'Pooja Essentials', 'Sacred Devotional Mist'].map((cat) => {
              const list = products.filter((p) => p.category === cat);
              return [cat, String(list.length), String(list.reduce((s, p) => s + p.stock, 0))];
            }),
          ];

    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `astro-logical-${type}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout
      title="Executive Dashboard & Reports"
      subtitle="Live storefront metrics, pending actions, best-seller mode & CSV exports"
      headerActions={
        <>
          <GlassButton
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => setBestSellerMode(bestSellerMode === 'auto' ? 'manual' : 'auto')}
          >
            Best Sellers: {bestSellerMode === 'auto' ? 'Automatic (Sales)' : 'Manual Curated'}
          </GlassButton>
          <GlassButton
            type="button"
            size="sm"
            variant="outline"
            onClick={() => handleDownloadCsv('orders')}
          >
            Export Orders CSV
          </GlassButton>
          <GlassButton type="button" size="sm" variant="primary" onClick={() => navigate('home')}>
            View Storefront
          </GlassButton>
        </>
      }
    >
      {/* KPI Cards (PRD Section 17 KPIs) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        <div className="glass-card-elevated rounded-2xl p-5 flex flex-col gap-2">
          <span className="font-label text-label-sm text-light-on-surface-variant">Active Order Revenue</span>
          <span className="font-display text-headline-lg text-light-on-surface tabular-nums">
            {formatINR(grossRevenue)}
          </span>
          <span className="font-mono text-mono-sm text-success tabular-nums">
            {paidOrders.length} active orders · AOV {formatINR(avgOrderValue)}
          </span>
        </div>
        <div className="glass-card-elevated rounded-2xl p-5 flex flex-col gap-2">
          <span className="font-label text-label-sm text-light-on-surface-variant">Orders Awaiting Dispatch</span>
          <span className="font-display text-headline-lg text-light-on-surface tabular-nums">{awaitingDispatch}</span>
          <span className="font-mono text-mono-sm text-light-primary">
            Shiprocket 7-stage pipeline active
          </span>
        </div>
        <div className="glass-card-elevated rounded-2xl p-5 flex flex-col gap-2">
          <span className="font-label text-label-sm text-light-on-surface-variant">Payment Success Rate</span>
          <span className="font-display text-headline-lg text-light-on-surface tabular-nums">{paymentSuccessRate}%</span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            {capturedTxns} captured of {paymentLog.length} attempts
          </span>
        </div>
        <div className="glass-card-elevated rounded-2xl p-5 flex flex-col gap-2">
          <span className="font-label text-label-sm text-light-on-surface-variant">Pending Operations</span>
          <span className="font-display text-headline-lg text-light-on-surface tabular-nums">
            {pendingConsultCount + pendingPodCount + pendingReviewsCount + openTicketsCount}
          </span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            {pendingConsultCount} consult · {pendingPodCount} PoD · {pendingReviewsCount} rev · {openTicketsCount} tkt
          </span>
        </div>
      </section>

      {/* Pending Action Shortcuts */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => navigate('admin-orders')}
          className="glass-card rounded-2xl p-4 text-left hover:border-light-primary/60 transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
        >
          <span className="font-label text-label-sm text-light-primary">Fulfillment Queue</span>
          <p className="font-title text-title-md mt-1 tabular-nums">{awaitingDispatch} Orders to Process &rarr;</p>
        </button>
        <button
          type="button"
          onClick={() => navigate('admin-customers')}
          className="glass-card rounded-2xl p-4 text-left hover:border-light-primary/60 transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
        >
          <span className="font-label text-label-sm text-light-primary">Vaidik Vidhya Desk</span>
          <p className="font-title text-title-md mt-1 tabular-nums">{consultations.length} Consult Bookings &rarr;</p>
        </button>
        <button
          type="button"
          onClick={() => navigate('admin-customers')}
          className="glass-card rounded-2xl p-4 text-left hover:border-light-primary/60 transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
        >
          <span className="font-label text-label-sm text-light-primary">Product on Demand</span>
          <p className="font-title text-title-md mt-1 tabular-nums">{podRequests.length} Custom Requests &rarr;</p>
        </button>
        <button
          type="button"
          onClick={() => navigate('admin-cms')}
          className="glass-card rounded-2xl p-4 text-left hover:border-light-primary/60 transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
        >
          <span className="font-label text-label-sm text-light-primary">Coupons &amp; CMS</span>
          <p className="font-title text-title-md mt-1 tabular-nums">
            {coupons.filter((c) => c.active).length} Active Promos &rarr;
          </p>
        </button>
      </section>

      {/* Reports & Low Stock Alerts */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-title text-title-lg text-light-on-surface">
              Inventory &amp; Sales Reports by Category
            </h2>
            <GlassButton
              type="button"
              size="xs"
              variant="outline"
              onClick={() => handleDownloadCsv('sales-summary')}
            >
              Export Report CSV
            </GlassButton>
          </div>
          <div className="flex flex-col gap-3">
            {['Rudraksh', 'Gemstones', 'Crystals', 'Bracelets', 'Pooja Essentials', 'Sacred Devotional Mist'].map(
              (cat) => {
                const catProducts = products.filter((p) => p.category === cat);
                const catStock = catProducts.reduce((s, p) => s + p.stock, 0);
                const pct = Math.min(100, Math.max(12, Math.round((catStock / 60) * 100)));
                return (
                  <div key={cat} className="flex flex-col gap-1">
                    <div className="flex justify-between font-label text-label-sm">
                      <span>
                        {cat} ({catProducts.length} SKUs)
                      </span>
                      <span className="font-mono tabular-nums">{catStock} units on hand</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-light-surface-container-low/90 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-light-primary to-aqua" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </div>

        <div className="xl:col-span-5 glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
          <h2 className="font-title text-title-lg text-light-on-surface">Low-Stock Threshold Alerts</h2>
          <div className="flex flex-col gap-3">
            {lowStockProducts.map((prod) => (
              <div key={prod.id} className="glass-subtle rounded-xl p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-title text-title-md text-light-on-surface truncate">{prod.name}</p>
                  <span
                    className={`font-mono text-mono-sm tabular-nums ${
                      prod.stock <= 4 ? 'text-error' : 'text-light-on-surface-variant'
                    }`}
                  >
                    Total Stock: {prod.stock} units
                  </span>
                </div>
                <GlassButton
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => navigate('admin-products')}
                >
                  Adjust SKU &rarr;
                </GlassButton>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Orders */}
      <section className="glass-card rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-light-outline-variant/60 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-title text-title-lg text-light-on-surface">Recent Orders</h2>
          <GlassButton
            type="button"
            size="xs"
            variant="ghost"
            onClick={() => navigate('admin-orders')}
          >
            Open Fulfillment &amp; Payment Log &rarr;
          </GlassButton>
        </div>

        {/* Mobile Stacked Cards */}
        <div className="md:hidden p-4 flex flex-col gap-3">
          {orders.slice(0, 6).map((order) => (
            <div key={order.id} className="glass-subtle rounded-xl p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-mono-md text-light-primary tabular-nums">{order.id}</span>
                <span className="rounded-full px-3 py-0.5 font-label text-xs bg-light-primary-container text-light-on-primary-container">
                  {order.status}
                </span>
              </div>
              <p className="font-title text-title-md text-light-on-surface">{order.customerName}</p>
              <p className="font-body text-body-md text-light-on-surface-variant">{order.productName}</p>
              <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant/60 font-mono text-mono-sm">
                <span className="text-light-on-surface-variant">
                  {order.paymentMethod} · {order.paymentStatus}
                </span>
                <span className="font-semibold text-light-on-surface tabular-nums">{formatINR(order.amount)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant/70 bg-white/50 font-label text-label-sm text-light-on-surface-variant">
                <th className="py-3 px-6">Order ID</th>
                <th className="py-3 px-6">Customer</th>
                <th className="py-3 px-6">Product &amp; Variant</th>
                <th className="py-3 px-6">Payment</th>
                <th className="py-3 px-6">Amount</th>
                <th className="py-3 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="font-body text-body-md divide-y divide-light-outline-variant/60">
              {orders.slice(0, 6).map((order) => (
                <tr key={order.id} className="hover:bg-white/50 transition-colors">
                  <td className="py-3.5 px-6 font-mono text-mono-md tabular-nums">{order.id}</td>
                  <td className="py-3.5 px-6">{order.customerName}</td>
                  <td className="py-3.5 px-6">{order.productName}</td>
                  <td className="py-3.5 px-6 font-mono text-mono-sm">
                    {order.paymentMethod} · {order.paymentStatus}
                  </td>
                  <td className="py-3.5 px-6 font-mono text-mono-md tabular-nums">{formatINR(order.amount)}</td>
                  <td className="py-3.5 px-6">
                    <span className="rounded-full px-3 py-1 font-label text-label-sm bg-light-primary-container text-light-on-primary-container whitespace-nowrap">
                      {order.status}
                    </span>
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
