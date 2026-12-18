import React, { useMemo, useState } from 'react';
import { AdminLayout } from '../components/AdminLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassInput } from '../components/ui/GlassInput';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seedData';

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const AdminReportsPage: React.FC = () => {
  const {
    orders,
    products,
    categories,
    customers,
    paymentLog,
    refunds,
    consultations,
    coupons,
    reviews,
  } = useStore();

  const [catQuery, setCatQuery] = useState('');

  const metrics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const grossRevenue = activeOrders.reduce((s, o) => s + o.amount, 0);
    const aov = activeOrders.length > 0 ? Math.round(grossRevenue / activeOrders.length) : 0;

    const repeatCustomers = customers.filter((c) => c.ordersCount > 1).length;
    const repeatRate = customers.length > 0 ? Math.round((repeatCustomers / customers.length) * 100) : 0;

    const capturedTxns = paymentLog.filter((p) => p.status === 'Captured').length;
    const onlineAttempts = paymentLog.filter((p) => p.status !== 'COD Pending').length;
    const paymentSuccessRate = onlineAttempts > 0 ? Math.round((capturedTxns / onlineAttempts) * 100) : 100;

    const returnRate = orders.length > 0 ? ((refunds.length / orders.length) * 100).toFixed(1) : '0.0';
    const codOrders = orders.filter((o) => o.paymentMethod === 'COD').length;
    const prepaidOrders = orders.length - codOrders;

    const consultationRevenue = consultations
      .filter((c) => c.status !== 'Cancelled')
      .reduce((s, c) => s + (c.fee || 0), 0);

    const totalCouponRedemptions = coupons.reduce((s, c) => s + c.redemptions, 0);
    const approvedReviews = reviews.filter((r) => r.status === 'Approved');
    const avgSatisfaction =
      approvedReviews.length > 0
        ? (approvedReviews.reduce((s, r) => s + r.ratingValue, 0) / approvedReviews.length).toFixed(2)
        : '—';

    return {
      grossRevenue,
      aov,
      repeatRate,
      repeatCustomers,
      paymentSuccessRate,
      returnRate,
      codOrders,
      prepaidOrders,
      consultationRevenue,
      totalCouponRedemptions,
      avgSatisfaction,
      approvedCount: approvedReviews.length,
    };
  }, [orders, customers, paymentLog, refunds, consultations, coupons, reviews]);

  const categoryBreakdown = useMemo(() => {
    const q = catQuery.trim().toLowerCase();
    return categories
      .filter((c) => !q || c.label.toLowerCase().includes(q))
      .map((cat) => {
        const catProds = products.filter((p) => p.category === cat.id);
        const totalStock = catProds.reduce((s, p) => s + p.stock, 0);
        const lowStockCount = catProds.filter((p) => p.stock <= 5).length;
        const catalogValue = catProds.reduce((s, p) => s + p.price * Math.max(1, p.stock), 0);
        const ordersInCat = orders.filter((o) =>
          o.items.some((item) => catProds.some((p) => p.id === item.productId))
        ).length;
        return {
          id: cat.id,
          label: cat.label,
          skuCount: catProds.length,
          totalStock,
          lowStockCount,
          catalogValue,
          ordersInCat,
          visible: cat.visible,
        };
      });
  }, [categories, products, orders, catQuery]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <AdminLayout
      title="Analytics & Operational Reports"
      subtitle="PRD Section 13 & 17 KPIs across orders, payments, category inventory, consultations, coupons & CSV exports"
      headerActions={
        <div className="flex flex-wrap gap-2">
          <GlassButton
            type="button"
            size="sm"
            variant="primary"
            onClick={() =>
              downloadCsv(`astro-orders-report-${today}.csv`, [
                ['Order ID', 'Date', 'Customer', 'Phone', 'PIN', 'Payment Method', 'Payment Status', 'Order Status', 'Amount INR'],
                ...orders.map((o) => [
                  o.id,
                  o.placedDate,
                  o.customerName,
                  o.customerPhone,
                  o.pincode,
                  o.paymentMethod,
                  o.paymentStatus,
                  o.status,
                  String(o.amount),
                ]),
              ])
            }
          >
            Export Orders CSV
          </GlassButton>
          <GlassButton
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              downloadCsv(`astro-inventory-report-${today}.csv`, [
                ['SKU', 'Name', 'Category', 'MRP', 'Selling Price', 'Stock', 'Status', 'Certificate'],
                ...products.map((p) => [
                  p.sku,
                  p.name,
                  p.category,
                  String(p.mrp),
                  String(p.price),
                  String(p.stock),
                  p.publishStatus,
                  p.certificateAvailable ? p.certNumber : 'None',
                ]),
              ])
            }
          >
            Export Products CSV
          </GlassButton>
        </div>
      }
    >
      {/* Executive KPI Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        <div className="glass-card-elevated rounded-2xl p-5 flex flex-col gap-1.5">
          <span className="font-label text-label-sm text-light-on-surface-variant">Net Merchandise Revenue</span>
          <span className="font-display text-headline-lg text-light-on-surface tabular-nums">
            {formatINR(metrics.grossRevenue)}
          </span>
          <span className="font-mono text-mono-sm text-light-primary tabular-nums">
            AOV: {formatINR(metrics.aov)} · {metrics.prepaidOrders} Prepaid / {metrics.codOrders} COD
          </span>
        </div>

        <div className="glass-card-elevated rounded-2xl p-5 flex flex-col gap-1.5">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Repeat Purchase &amp; Satisfaction
          </span>
          <span className="font-display text-headline-lg text-light-on-surface tabular-nums">
            {metrics.repeatRate}% Repeat
          </span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            {metrics.repeatCustomers} repeat buyers · Avg rating {metrics.avgSatisfaction} ({metrics.approvedCount} reviews)
          </span>
        </div>

        <div className="glass-card-elevated rounded-2xl p-5 flex flex-col gap-1.5">
          <span className="font-label text-label-sm text-light-on-surface-variant">Gateway Capture &amp; Returns</span>
          <span className="font-display text-headline-lg text-light-on-surface tabular-nums">
            {metrics.paymentSuccessRate}% Captured
          </span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            Return / Refund rate: {metrics.returnRate}% ({refunds.length} records)
          </span>
        </div>

        <div className="glass-card-elevated rounded-2xl p-5 flex flex-col gap-1.5">
          <span className="font-label text-label-sm text-light-on-surface-variant">Vaidik Vidhya &amp; Promos</span>
          <span className="font-display text-headline-lg text-light-on-surface tabular-nums">
            {formatINR(metrics.consultationRevenue)}
          </span>
          <span className="font-mono text-mono-sm text-light-primary tabular-nums">
            {consultations.length} bookings · {metrics.totalCouponRedemptions} coupon uses
          </span>
        </div>
      </section>

      {/* Export Center */}
      <section className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-title text-title-lg text-light-on-surface">Structured CSV Report Downloads</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Export operational ledgers across all PRD entities for accounting, GST reconciliation, and marketing review.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <GlassButton
            type="button"
            size="xs"
            variant="secondary"
            onClick={() =>
              downloadCsv(`astro-customers-report-${today}.csv`, [
                ['ID', 'Name', 'Email', 'Phone', 'City', 'Role', 'Orders', 'Lifetime Value INR', 'Tier'],
                ...customers.map((c) => [
                  c.id,
                  c.name,
                  c.email,
                  c.phone,
                  c.city,
                  c.role,
                  String(c.ordersCount),
                  String(c.lifetimeValue),
                  c.tier,
                ]),
              ])
            }
          >
            Customers CSV
          </GlassButton>
          <GlassButton
            type="button"
            size="xs"
            variant="secondary"
            onClick={() =>
              downloadCsv(`astro-consultations-report-${today}.csv`, [
                ['Booking ID', 'Service', 'Consultant', 'Customer', 'Date', 'Slot', 'Mode', 'Fee INR', 'Status'],
                ...consultations.map((b) => [
                  b.id,
                  b.service,
                  b.consultantName,
                  b.customerName,
                  b.date,
                  b.slotLabel,
                  b.mode,
                  String(b.fee),
                  b.status,
                ]),
              ])
            }
          >
            Consultations CSV
          </GlassButton>
          <GlassButton
            type="button"
            size="xs"
            variant="secondary"
            onClick={() =>
              downloadCsv(`astro-coupons-report-${today}.csv`, [
                ['Code', 'Type', 'Min Order INR', 'Redemptions', 'Usage Limit', 'Expires', 'Active'],
                ...coupons.map((c) => [
                  c.code,
                  c.type,
                  String(c.minOrderValue),
                  String(c.redemptions),
                  String(c.usageLimit),
                  c.expiresAt,
                  String(c.active),
                ]),
              ])
            }
          >
            Coupons CSV
          </GlassButton>
        </div>
      </section>

      {/* All 11 Production Categories Performance Table */}
      <section className="glass-card rounded-2xl overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-light-outline-variant/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Catalogue &amp; Inventory Performance Across All {categories.length} Production Categories
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Preserves the complete legacy catalogue alongside homepage discovery categories.
            </p>
          </div>
          <div className="w-full sm:w-64">
            <GlassInput
              type="search"
              leadingIcon="search"
              value={catQuery}
              onChange={(e) => setCatQuery(e.target.value)}
              placeholder="Filter category..."
              className="rounded-full"
            />
          </div>
        </div>

        {/* Mobile Category Cards */}
        <div className="md:hidden p-4 flex flex-col gap-3">
          {categoryBreakdown.map((row) => (
            <div key={row.id} className="glass-subtle rounded-xl p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-title text-title-md text-light-on-surface">{row.label}</span>
                <span className="font-mono text-xs text-light-primary">
                  {row.visible ? 'Storefront Live' : 'Hidden'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums text-light-on-surface-variant">
                <span>SKUs: {row.skuCount}</span>
                <span>Units: {row.totalStock}</span>
                <span className={row.lowStockCount > 0 ? 'text-error' : ''}>Low Stock: {row.lowStockCount}</span>
                <span>Order Hits: {row.ordersInCat}</span>
              </div>
              <div className="pt-2 border-t border-light-outline-variant/60 flex items-center justify-between font-mono text-mono-sm">
                <span className="text-light-on-surface-variant">Valuation</span>
                <span className="font-semibold tabular-nums">{formatINR(row.catalogValue)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Category Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant/70 bg-white/50 font-label text-label-sm text-light-on-surface-variant">
                <th className="py-3 px-5">Category</th>
                <th className="py-3 px-5">Visibility</th>
                <th className="py-3 px-5">SKUs</th>
                <th className="py-3 px-5">Units on Hand</th>
                <th className="py-3 px-5">Low Stock (&le;5)</th>
                <th className="py-3 px-5">Stock Valuation</th>
                <th className="py-3 px-5">Order Hits</th>
              </tr>
            </thead>
            <tbody className="font-body text-body-md divide-y divide-light-outline-variant/60">
              {categoryBreakdown.map((row) => (
                <tr key={row.id} className="hover:bg-white/50 transition-colors">
                  <td className="py-3 px-5 font-title text-title-md">{row.label}</td>
                  <td className="py-3 px-5 font-mono text-mono-sm">
                    {row.visible ? 'Storefront Live' : 'Hidden'}
                  </td>
                  <td className="py-3 px-5 font-mono tabular-nums">{row.skuCount}</td>
                  <td className="py-3 px-5 font-mono tabular-nums">{row.totalStock}</td>
                  <td className="py-3 px-5 font-mono tabular-nums">
                    <span className={row.lowStockCount > 0 ? 'text-error' : 'text-light-on-surface-variant'}>
                      {row.lowStockCount}
                    </span>
                  </td>
                  <td className="py-3 px-5 font-mono tabular-nums">{formatINR(row.catalogValue)}</td>
                  <td className="py-3 px-5 font-mono tabular-nums">{row.ordersInCat}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Coupon Redemption Ledger */}
      <section className="glass-card rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-light-outline-variant/60">
          <h2 className="font-title text-title-lg text-light-on-surface">Promo Coupon Performance</h2>
        </div>

        {/* Mobile Coupon Cards */}
        <div className="md:hidden p-4 flex flex-col gap-3">
          {coupons.map((c) => (
            <div key={c.code} className="glass-subtle rounded-xl p-4 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-mono-md text-light-primary font-semibold">{c.code}</span>
                <span className="font-label text-xs">{c.active ? 'Active' : 'Paused'}</span>
              </div>
              <div className="flex items-center justify-between font-mono text-xs tabular-nums text-light-on-surface-variant">
                <span>
                  {c.type} · Min {formatINR(c.minOrderValue)}
                </span>
                <span>
                  {c.redemptions}/{c.usageLimit} · Exp {c.expiresAt}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Coupon Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant/70 bg-white/50 font-label text-label-sm text-light-on-surface-variant">
                <th className="py-3 px-5">Code</th>
                <th className="py-3 px-5">Type</th>
                <th className="py-3 px-5">Min Order</th>
                <th className="py-3 px-5">Redemptions</th>
                <th className="py-3 px-5">Expiry</th>
                <th className="py-3 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="font-body text-body-md divide-y divide-light-outline-variant/60">
              {coupons.map((c) => (
                <tr key={c.code} className="hover:bg-white/50 transition-colors">
                  <td className="py-3 px-5 font-mono text-mono-md text-light-primary">{c.code}</td>
                  <td className="py-3 px-5">{c.type}</td>
                  <td className="py-3 px-5 font-mono tabular-nums">{formatINR(c.minOrderValue)}</td>
                  <td className="py-3 px-5 font-mono tabular-nums">
                    {c.redemptions} / {c.usageLimit}
                  </td>
                  <td className="py-3 px-5 font-mono text-mono-sm tabular-nums">{c.expiresAt}</td>
                  <td className="py-3 px-5 font-label text-label-sm">{c.active ? 'Active' : 'Paused'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminLayout>
  );
};
