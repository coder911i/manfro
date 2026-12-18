import React, { useState } from 'react';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { SmartImage } from '../components/SmartImage';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seedData';
import { apiClient } from '../services/apiClient';
import { PaymentMethod } from '../types/store';

export const PaymentStatusPage: React.FC = () => {
  const { orders, lastPaymentOrderId, retryOrderPayment, navigate, settings } = useStore();
  const [retryMethod, setRetryMethod] = useState<PaymentMethod>('UPI');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const order = orders.find((o) => o.id === lastPaymentOrderId) ?? orders[0];

  if (!order) {
    return (
      <StorefrontLayout>
        <section className="max-w-3xl mx-auto px-4 md:px-10 py-16 text-center flex flex-col items-center gap-4">
          <span className="material-symbols-outlined text-4xl text-light-on-surface-variant">receipt_long</span>
          <h1 className="font-headline text-headline-lg text-light-on-surface">No Recent Payment Session</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Explore our catalogue or check existing order statuses in My Orders.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => navigate('shop')}
              className="rounded-lg bg-light-primary text-light-on-primary px-5 py-2.5 font-label text-label-lg"
            >
              Browse Shop
            </button>
            <button
              type="button"
              onClick={() => navigate('orders')}
              className="rounded-lg border border-light-outline-variant px-5 py-2.5 font-label text-label-lg"
            >
              View My Orders
            </button>
          </div>
        </section>
      </StorefrontLayout>
    );
  }

  const isFailed = order.paymentStatus === 'Failed';
  const isCodPending = order.paymentStatus === 'Pending COD';

  const handleRetry = () => {
    const updated = retryOrderPayment(order.id, retryMethod);
    if (updated) {
      setFeedbackMsg(`Payment retry confirmed via ${retryMethod} for ${updated.id}.`);
    }
  };

  return (
    <StorefrontLayout>
      <section className="max-w-4xl mx-auto px-4 md:px-10 py-10 flex flex-col gap-6">
        <div
          className={`rounded-xl border p-6 flex flex-col gap-3 ${
            isFailed
              ? 'bg-error/5 border-error/40'
              : isCodPending
              ? 'bg-light-primary-container/50 border-light-primary'
              : 'bg-success/10 border-success/40'
          }`}
        >
          <div className="flex items-center gap-3">
            <span
              className={`material-symbols-outlined text-3xl ${
                isFailed ? 'text-error' : isCodPending ? 'text-light-primary' : 'text-success'
              }`}
            >
              {isFailed ? 'error' : isCodPending ? 'local_shipping' : 'verified'}
            </span>
            <div>
              <h1 className="font-headline text-headline-lg text-light-on-surface">
                {isFailed
                  ? 'Payment Could Not Be Captured'
                  : isCodPending
                  ? 'Cash on Delivery Order Confirmed'
                  : 'Order & Payment Confirmed'}
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Order {order.id} · Ref {order.transactionId} · {order.placedDate}
              </p>
            </div>
          </div>

          {!apiClient.isRemoteConnected() && (
            <p className="font-label text-label-sm text-light-on-surface-variant bg-light-surface/80 rounded-lg px-3 py-2 border border-light-outline-variant">
              Preview Mode: Live PayU / Razorpay gateway callbacks run against `/api/v1/payments/payu/*` once client KYC & backend URL are configured.
            </p>
          )}

          {feedbackMsg && (
            <p className="font-label text-label-md text-success bg-light-surface rounded-lg px-3 py-2 border border-success/40">
              {feedbackMsg}
            </p>
          )}
        </div>

        {isFailed && (
          <div className="rounded-xl bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-4">
            <h2 className="font-title text-title-lg text-light-on-surface">Retry Payment Without Re-Entering Cart</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Your items, selected variants, and shipping address remain held safely for this order. Choose a payment method to retry:
            </p>
            <div className="flex flex-wrap gap-2">
              {(['UPI', 'Card', 'NetBanking', 'COD'] as PaymentMethod[]).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setRetryMethod(method)}
                  className={`rounded-lg px-4 py-2 font-label text-label-md border ${
                    retryMethod === method
                      ? 'bg-light-primary text-light-on-primary border-light-primary'
                      : 'border-light-outline-variant text-light-on-surface'
                  }`}
                >
                  {method === 'UPI' ? 'UPI / GPay / PhonePe' : method === 'COD' ? 'Switch to COD' : method}
                </button>
              ))}
            </div>
            <div>
              <button
                type="button"
                onClick={handleRetry}
                className="rounded-lg bg-light-primary text-light-on-primary px-6 py-3 font-label text-label-lg"
              >
                Retry & Confirm ({formatINR(order.amount)})
              </button>
            </div>
          </div>
        )}

        <div className="rounded-xl bg-light-surface border border-light-outline-variant p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-light-outline-variant pb-4">
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-lg overflow-hidden bg-light-surface-container-low shrink-0">
                <SmartImage imageKey={order.imageKey} alt={order.productName} className="w-full h-full object-cover" />
              </div>
              <div>
                <h2 className="font-title text-title-md text-light-on-surface">{order.productName}</h2>
                <p className="font-mono text-mono-sm text-light-on-surface-variant">{order.subtitle}</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Deliver to: {order.customerName} · {order.shippingAddressText}
                </p>
              </div>
            </div>
            <div className="text-right tabular-nums">
              <div className="font-headline text-headline-md text-light-on-surface">{formatINR(order.amount)}</div>
              <div className="font-label text-label-sm text-light-on-surface-variant">
                {order.paymentMethod} · {order.paymentStatus}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-body-sm">
            <div className="rounded-lg bg-light-surface-container-low p-4 flex flex-col gap-1 tabular-nums">
              <span className="font-label text-label-md text-light-on-surface">Tax & Price Summary</span>
              <span className="text-light-on-surface-variant">Items Subtotal: {formatINR(order.subtotal)}</span>
              {order.couponDiscount > 0 && (
                <span className="text-success">Coupon ({order.couponCode}): -{formatINR(order.couponDiscount)}</span>
              )}
              <span className="text-light-on-surface-variant">Shipping: {order.shippingFee === 0 ? 'Free' : formatINR(order.shippingFee)}</span>
              <span className="text-light-on-surface-variant">
                Included GST: {formatINR(order.gstAmount)} (GSTIN {settings.gstin})
              </span>
            </div>
            <div className="rounded-lg bg-light-surface-container-low p-4 flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Dispatch & Support</span>
              <span className="text-light-on-surface-variant">Courier: {order.courierName}</span>
              <span className="text-light-on-surface-variant">AWB: {order.awb}</span>
              <span className="text-light-on-surface-variant">{settings.shippingSla}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('orders')}
              className="rounded-lg bg-light-primary text-light-on-primary px-5 py-2.5 font-label text-label-lg"
            >
              Track & Download GST Invoice
            </button>
            <button
              type="button"
              onClick={() => navigate('shop')}
              className="rounded-lg border border-light-outline-variant px-5 py-2.5 font-label text-label-lg text-light-on-surface"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </section>
    </StorefrontLayout>
  );
};
