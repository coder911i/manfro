import React, { useEffect, useMemo, useState } from 'react';
import { SmartImage } from '../components/SmartImage';
import { StorefrontLayout } from '../components/StorefrontLayout';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassInput, GlassSelect } from '../components/ui/GlassInput';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/seedData';
import { calculateGstBreakdown } from '../services/apiClient';
import { Order, PaymentMethod, PinServiceabilityResult } from '../types/store';

const INDIAN_STATES = [
  { name: 'Uttar Pradesh', code: 'UP' },
  { name: 'Delhi', code: 'DL' },
  { name: 'Maharashtra', code: 'MH' },
  { name: 'Karnataka', code: 'KA' },
  { name: 'Tamil Nadu', code: 'TN' },
  { name: 'Telangana', code: 'TS' },
  { name: 'Gujarat', code: 'GJ' },
  { name: 'Rajasthan', code: 'RJ' },
  { name: 'West Bengal', code: 'WB' },
  { name: 'Haryana', code: 'HR' },
  { name: 'Punjab', code: 'PB' },
  { name: 'Uttarakhand', code: 'UK' },
  { name: 'Kerala', code: 'KL' },
  { name: 'Madhya Pradesh', code: 'MP' },
  { name: 'Bihar', code: 'BR' },
  { name: 'Assam', code: 'AS' },
];

export const CartCheckoutPage: React.FC = () => {
  const {
    cart,
    buyNowItem,
    clearBuyNow,
    products,
    coupons,
    addresses,
    profile,
    settings,
    shippingRules,
    updateCartQuantity,
    setCartQuantityDirect,
    removeFromCart,
    verifyPinCode,
    placeOrder,
    retryOrderPayment,
    signInWithGoogle,
    signInWithOtp,
    navigate,
  } = useStore();

  const [useBuyNowMode, setUseBuyNowMode] = useState<boolean>(Boolean(buyNowItem));
  useEffect(() => {
    setUseBuyNowMode(Boolean(buyNowItem));
  }, [buyNowItem]);

  const activeCartLines = useBuyNowMode && buyNowItem ? [buyNowItem] : cart;

  const items = useMemo(
    () =>
      activeCartLines
        .map((item) => {
          const prod = products.find((p) => p.id === item.productId);
          return prod ? { item, prod } : null;
        })
        .filter(Boolean) as { item: (typeof activeCartLines)[number]; prod: (typeof products)[number] }[],
    [activeCartLines, products]
  );

  const subtotal = items.reduce((sum, x) => sum + x.item.unitPrice * x.item.quantity, 0);
  const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0];

  // Customer & OTP verification state
  const [customerName, setCustomerName] = useState(profile.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(profile.phone || '');
  const [customerEmail, setCustomerEmail] = useState(profile.email || '');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpVerified, setOtpVerified] = useState(profile.isSignedIn);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (profile.isSignedIn) {
      setOtpVerified(true);
      if (profile.fullName) setCustomerName(profile.fullName);
      if (profile.phone) setCustomerPhone(profile.phone);
      if (profile.email) setCustomerEmail(profile.email);
    }
  }, [profile]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer((r) => Math.max(0, r - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  // Shipping & billing addresses
  const [street, setStreet] = useState(defaultAddress?.street || '28 Shastri Nagar, Near Shiv Chowk');
  const [city, setCity] = useState(defaultAddress?.city || 'New Delhi');
  const [stateName, setStateName] = useState(defaultAddress?.state || 'Delhi');
  const [stateCode, setStateCode] = useState(defaultAddress?.stateCode || 'DL');
  const [pincode, setPincode] = useState(defaultAddress?.pincode || '110001');
  const [pinResult, setPinResult] = useState<PinServiceabilityResult>(() =>
    verifyPinCode(defaultAddress?.pincode || '110001', subtotal || 2100)
  );
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);
  const [billingAddress, setBillingAddress] = useState('');

  // Re-evaluate shipping when subtotal changes
  useEffect(() => {
    if (pincode.replace(/\D/g, '').length === 6) {
      setPinResult(verifyPinCode(pincode, subtotal));
    }
  }, [subtotal]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCheckPin = (value?: string) => {
    const clean = (value ?? pincode).replace(/\D/g, '').slice(0, 6);
    setPincode(clean);
    const res = verifyPinCode(clean, subtotal);
    setPinResult(res);
    if (res.serviceable) {
      setCity(res.city);
      setStateName(res.state);
      setStateCode(res.stateCode);
    }
  };

  // Coupons & Discounts
  const [couponInput, setCouponInput] = useState('');
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  const activeCoupon = appliedCode
    ? coupons.find(
        (c) =>
          c.active &&
          c.code.toUpperCase() === appliedCode.toUpperCase() &&
          subtotal >= c.minOrderValue &&
          c.redemptions < c.usageLimit
      )
    : undefined;

  const couponDiscount = activeCoupon
    ? activeCoupon.type === 'free_shipping'
      ? 0
      : activeCoupon.type === 'fixed'
      ? activeCoupon.fixedAmount ?? 0
      : Math.round((subtotal * activeCoupon.discountPercent) / 100)
    : 0;

  const googleFirstDiscount =
    profile.authProvider === 'Google OAuth' && profile.googleFirstDiscountEligible
      ? Math.round((subtotal - couponDiscount) * 0.05)
      : 0;

  const shippingFee = activeCoupon?.type === 'free_shipping' ? 0 : pinResult.serviceable ? pinResult.shippingFee : 0;

  // Payment Method
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const codFee = paymentMethod === 'COD' && pinResult.codAvailable ? pinResult.codFee : 0;
  const totalPayable = Math.max(0, subtotal - couponDiscount - googleFirstDiscount + shippingFee + codFee);
  const gst = calculateGstBreakdown(totalPayable, stateCode || 'UP', settings.defaultGstPercent);

  const [simulateFailure, setSimulateFailure] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [isPlacing, setIsPlacing] = useState(false);
  const [failedOrder, setFailedOrder] = useState<Order | null>(null);
  const [retryMethod, setRetryMethod] = useState<PaymentMethod>('UPI');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    const match = coupons.find((c) => c.code.toUpperCase() === code);
    if (!match || !match.active) {
      setCouponError('Invalid or inactive promo code. Try COSMOS10, RUDRA15, or FREESHIP.');
      setAppliedCode(null);
      return;
    }
    if (subtotal < match.minOrderValue) {
      setCouponError(`Minimum order value of ${formatINR(match.minOrderValue)} required for ${match.code}.`);
      setAppliedCode(null);
      return;
    }
    if (match.redemptions >= match.usageLimit) {
      setCouponError(`Usage limit reached for ${match.code}.`);
      setAppliedCode(null);
      return;
    }
    setCouponError(null);
    setAppliedCode(match.code);
  };

  const handleSendOtp = () => {
    const digits = customerPhone.replace(/\D/g, '');
    if (digits.length < 10) {
      setOtpMessage('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setOtpSent(true);
    setResendTimer(30);
    setOtpMessage('OTP sent via registered SMS route. Enter demo verification code 1234.');
  };

  const handleVerifyOtp = () => {
    if (otpCode.trim() !== '1234') {
      setOtpMessage('Incorrect OTP. Enter studio verification code 1234.');
      return;
    }
    setOtpVerified(true);
    setOtpMessage('Mobile verified via OTP. You may proceed as guest or registered customer.');
    signInWithOtp(customerPhone, customerName);
  };

  const handleSelectSavedAddress = (addrId: string) => {
    const addr = addresses.find((a) => a.id === addrId);
    if (!addr) return;
    setStreet(addr.street);
    setCity(addr.city);
    setStateName(addr.state);
    setStateCode(addr.stateCode);
    setPincode(addr.pincode);
    setPinResult(verifyPinCode(addr.pincode, subtotal));
  };

  const handleCheckout = () => {
    if (isPlacing) return;
    setCheckoutError(null);
    if (!customerName.trim() || !customerPhone.trim() || !customerEmail.trim()) {
      setCheckoutError('Please complete your name, mobile number, and email address.');
      return;
    }
    if (!otpVerified) {
      setCheckoutError('Please verify your mobile OTP (or sign in via Google) before placing the order.');
      return;
    }
    if (!street.trim() || !city.trim() || !pinResult.serviceable) {
      setCheckoutError(pinResult.serviceable ? 'Please enter your complete delivery street address.' : pinResult.message);
      return;
    }
    if (paymentMethod === 'COD' && !pinResult.codAvailable) {
      setCheckoutError(`COD unavailable for PIN ${pincode} or order values above ${formatINR(shippingRules.codMaxOrderValue)}.`);
      return;
    }

    setIsPlacing(true);
    const shippingFull = `${street.trim()}, ${city.trim()}, ${stateName} (${stateCode}) - ${pincode}`;
    const billingFull = billingSameAsShipping ? shippingFull : billingAddress.trim() || shippingFull;

    const result = placeOrder({
      customerName,
      customerPhone,
      customerEmail,
      shippingAddressText: shippingFull,
      billingAddressText: billingFull,
      city,
      state: stateName,
      stateCode,
      pincode,
      paymentMethod,
      couponCode: activeCoupon?.code,
      applyGoogleDiscount: googleFirstDiscount > 0,
      simulatePaymentFailure: simulateFailure,
      useBuyNowOnly: useBuyNowMode && Boolean(buyNowItem),
    });

    setIsPlacing(false);
    if (!result.ok) {
      if (result.paymentFailedOrder) {
        setFailedOrder(result.paymentFailedOrder);
      }
      setCheckoutError(result.error || 'Unable to process order.');
      return;
    }
    if (result.order) {
      setFailedOrder(null);
      setConfirmedOrder(result.order);
    }
  };

  const handleRetryPayment = () => {
    if (!failedOrder) return;
    const retried = retryOrderPayment(failedOrder.id, retryMethod);
    if (retried) {
      setFailedOrder(null);
      setCheckoutError(null);
      setConfirmedOrder(retried);
    }
  };

  if (confirmedOrder) {
    return (
      <StorefrontLayout>
        <main className="flex-1 max-w-[920px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-8 md:py-10 flex flex-col gap-6">
          <section className="glass-card-elevated rounded-2xl p-6 sm:p-8 flex flex-col gap-6">
            <div className="text-center flex flex-col items-center gap-2">
              <span className="w-14 h-14 rounded-full bg-success/15 text-success flex items-center justify-center">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  verified
                </span>
              </span>
              <span className="font-mono text-mono-md text-light-primary tabular-nums">
                Order {confirmedOrder.id} · {confirmedOrder.status}
              </span>
              <h1 className="font-display text-display-md-mobile text-light-on-surface">
                Thank You, {confirmedOrder.customerName}
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant max-w-xl">
                Confirmation &amp; automated GST Tax Invoice queued for dispatch via {confirmedOrder.courierName}. Payment:{' '}
                <strong>{confirmedOrder.paymentMethod}</strong> ({confirmedOrder.paymentStatus}).
              </p>
            </div>

            {/* Line Item Consistency Check Summary */}
            <div className="glass-subtle rounded-xl p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant/60 pb-2">
                <span className="font-label text-label-sm text-light-primary uppercase">Confirmed Items</span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  TXN: {confirmedOrder.transactionId}
                </span>
              </div>
              {confirmedOrder.items.map((line) => (
                <div key={line.sku} className="flex items-center justify-between gap-4 py-1.5 border-b border-light-outline-variant/40 last:border-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <SmartImage imageKey={line.imageKey} alt={line.name} className="w-12 h-12 rounded-lg object-cover shrink-0" />
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-light-on-surface truncate">
                        {line.name} — {line.variantLabel}
                      </p>
                      <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        SKU: {line.sku} · Qty: {line.quantity} · Unit: {formatINR(line.unitPrice)}
                        {line.customNotes ? ` · ${line.customNotes}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-mono-md tabular-nums shrink-0 font-semibold">
                    {formatINR(line.unitPrice * line.quantity)}
                  </span>
                </div>
              ))}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-light-outline-variant/60 font-body text-body-md">
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">Deliver To</span>
                  <p className="text-light-on-surface mt-0.5">{confirmedOrder.shippingAddressText}</p>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between">
                    <span className="text-light-on-surface-variant">Subtotal</span>
                    <span className="font-mono tabular-nums">{formatINR(confirmedOrder.subtotal)}</span>
                  </div>
                  {confirmedOrder.couponDiscount > 0 && (
                    <div className="flex justify-between text-success">
                      <span>Coupon ({confirmedOrder.couponCode})</span>
                      <span className="font-mono tabular-nums">-{formatINR(confirmedOrder.couponDiscount)}</span>
                    </div>
                  )}
                  {confirmedOrder.firstSignInDiscount > 0 && (
                    <div className="flex justify-between text-success">
                      <span>Google 5% First Sign-in Discount</span>
                      <span className="font-mono tabular-nums">-{formatINR(confirmedOrder.firstSignInDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-light-on-surface-variant">
                    <span>
                      {confirmedOrder.igstAmount > 0
                        ? `IGST (Included @ ${settings.defaultGstPercent}%)`
                        : `CGST + SGST (Included)`}
                    </span>
                    <span className="font-mono tabular-nums">{formatINR(confirmedOrder.gstAmount)}</span>
                  </div>
                  <div className="flex justify-between font-title text-title-md pt-1 border-t border-light-outline-variant/60">
                    <span>Total Payable</span>
                    <span className="font-mono tabular-nums">{formatINR(confirmedOrder.amount)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-2.5">
              <GlassButton variant="outline" size="md" onClick={() => setShowInvoiceModal(true)}>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  receipt_long
                </span>
                View / Print GST Invoice
              </GlassButton>
              <GlassButton variant="secondary" size="md" onClick={() => navigate('payment-status', { orderId: confirmedOrder.id })}>
                Payment Receipt View
              </GlassButton>
              <GlassButton variant="primary" size="md" onClick={() => navigate('orders')}>
                Track in My Orders
              </GlassButton>
              <GlassButton variant="secondary" size="md" onClick={() => navigate('shop')}>
                Continue Shopping
              </GlassButton>
            </div>
          </section>

          {/* Printable GST Tax Invoice Modal */}
          {showInvoiceModal && (
            <div className="fixed inset-0 z-50 bg-space-black/60 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true">
              <div className="w-full max-w-2xl glass-modal rounded-2xl p-6 md:p-8 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
                <div className="flex items-start justify-between border-b border-light-outline-variant/60 pb-4">
                  <div>
                    <span className="font-label text-label-sm text-light-primary uppercase">GST Tax Invoice</span>
                    <h2 className="font-headline text-headline-md text-light-on-surface mt-0.5">{settings.businessLegalName}</h2>
                    <p className="font-mono text-mono-sm text-light-on-surface-variant">
                      GSTIN: {settings.gstin} · {settings.dispatchAddress}
                    </p>
                  </div>
                  <GlassButton
                    variant="secondary"
                    size="icon"
                    onClick={() => setShowInvoiceModal(false)}
                    aria-label="Close invoice"
                  >
                    <span className="material-symbols-outlined text-title-md">close</span>
                  </GlassButton>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-md">
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant">Invoice &amp; Order</span>
                    <p className="font-mono text-mono-md tabular-nums">INV-{confirmedOrder.id.replace('#', '')}</p>
                    <p className="font-body text-light-on-surface-variant">Date: {confirmedOrder.placedDate}</p>
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-light-on-surface-variant">Billed / Shipped To</span>
                    <p className="font-title text-title-md">{confirmedOrder.customerName}</p>
                    <p className="text-light-on-surface-variant">{confirmedOrder.shippingAddressText}</p>
                  </div>
                </div>
                <div className="overflow-x-auto -mx-2 px-2">
                  <table className="min-w-[480px] w-full text-left border-collapse border-y border-light-outline-variant/60 text-body-md">
                    <thead>
                      <tr className="border-b border-light-outline-variant/60 font-label text-label-sm text-light-on-surface-variant">
                        <th className="py-2">Item &amp; SKU</th>
                        <th className="py-2 text-right">Qty</th>
                        <th className="py-2 text-right">Rate</th>
                        <th className="py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {confirmedOrder.items.map((line) => (
                        <tr key={line.sku} className="border-b border-light-outline-variant/40">
                          <td className="py-2.5">
                            <div className="font-title text-title-md">{line.name} ({line.variantLabel})</div>
                            <div className="font-mono text-mono-sm text-light-on-surface-variant">SKU: {line.sku} · HSN 7103</div>
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums">{line.quantity}</td>
                          <td className="py-2.5 text-right font-mono tabular-nums">{formatINR(line.unitPrice)}</td>
                          <td className="py-2.5 text-right font-mono tabular-nums">{formatINR(line.unitPrice * line.quantity)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-col gap-1 text-body-md ml-auto w-full sm:w-72">
                  {confirmedOrder.cgstAmount > 0 ? (
                    <>
                      <div className="flex justify-between">
                        <span>CGST (1.5%)</span>
                        <span className="font-mono tabular-nums">{formatINR(confirmedOrder.cgstAmount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>SGST (1.5%)</span>
                        <span className="font-mono tabular-nums">{formatINR(confirmedOrder.sgstAmount)}</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-between">
                      <span>IGST (3% Place-of-Supply)</span>
                      <span className="font-mono tabular-nums">{formatINR(confirmedOrder.igstAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-title text-title-md border-t border-light-outline-variant/60 pt-2">
                    <span>Grand Total</span>
                    <span className="font-mono tabular-nums">{formatINR(confirmedOrder.amount)}</span>
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <GlassButton variant="primary" size="md" onClick={() => window.print()}>
                    Print / Save PDF Invoice
                  </GlassButton>
                </div>
              </div>
            </div>
          )}
        </main>
      </StorefrontLayout>
    );
  }

  return (
    <StorefrontLayout>
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-8 md:py-10 flex flex-col gap-6 md:gap-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">Guest &amp; Authenticated Checkout</span>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface mt-1">
              {useBuyNowMode && buyNowItem ? 'Express Buy Now Checkout' : 'Your Sacred Bag & Checkout'}
            </h1>
          </div>
          {buyNowItem && (
            <div className="flex flex-wrap items-center gap-2 rounded-full border border-light-primary/50 bg-light-primary-container/80 backdrop-blur-md px-4 py-1.5">
              <span className="font-label text-label-sm text-light-on-primary-container tabular-nums">
                Buy Now mode active (existing cart preserved: {cart.length} items)
              </span>
              <button
                type="button"
                onClick={() => {
                  clearBuyNow();
                  setUseBuyNowMode(false);
                }}
                className="font-label text-label-sm text-light-primary underline cursor-pointer"
              >
                Switch to Full Bag
              </button>
            </div>
          )}
        </div>

        {/* Held Payment Failure Retry Card */}
        {failedOrder && (
          <section className="glass-card rounded-2xl border-2 border-error/70 bg-error/5 p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-label text-label-sm text-error uppercase">Payment Interrupted — Order Held Securely</span>
                <h2 className="font-headline text-headline-md text-light-on-surface mt-0.5 tabular-nums">
                  Retry Payment for {failedOrder.id} ({formatINR(failedOrder.amount)})
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Your bag and details are preserved. Pick a payment method below to complete payment without creating a duplicate order.
                </p>
              </div>
              <span className="font-mono text-mono-md text-error tabular-nums">Held · 15:00 window</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {(['UPI', 'Card', 'NetBanking', 'COD'] as PaymentMethod[]).map((m) => (
                <GlassButton
                  key={m}
                  size="sm"
                  variant={retryMethod === m ? 'primary' : 'secondary'}
                  onClick={() => setRetryMethod(m)}
                >
                  {m === 'COD' ? 'Cash on Delivery' : m}
                </GlassButton>
              ))}
              <GlassButton variant="primary" size="md" onClick={handleRetryPayment} className="sm:ml-auto">
                Retry Payment Now
              </GlassButton>
            </div>
          </section>
        )}

        {items.length === 0 ? (
          <div className="glass-card rounded-2xl p-10 sm:p-12 flex flex-col items-center text-center gap-4">
            <h2 className="font-headline text-headline-md">Your Bag is Empty</h2>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
              Explore Nepal Rudraksh beads, untreated Jyotish Sapphires, Crystal bracelets, and consecrated Yantras.
            </p>
            <GlassButton variant="primary" size="lg" onClick={() => navigate('shop')}>
              Explore Shop
            </GlassButton>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left Column: Cart Lines + Guest/OTP + Address + Payment Method */}
            <div className="lg:col-span-8 flex flex-col gap-6 min-w-0">
              {/* Line Items */}
              <section className="flex flex-col gap-3">
                {items.map(({ item, prod }) => {
                  const variant = prod.variants.find((v) => v.id === item.variantId);
                  const maxStock = Math.min(prod.maxQty || 10, variant?.stock ?? prod.stock);
                  return (
                    <article
                      key={item.lineId}
                      className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
                    >
                      <SmartImage
                        imageKey={item.imageKey}
                        alt={`${prod.name} ${item.variantLabel}`}
                        className="w-20 h-20 rounded-xl object-cover shrink-0 cursor-pointer border border-white/70"
                      />
                      <div className="flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => navigate('product', { productId: prod.id })}
                          className="font-title text-title-md text-light-on-surface hover:text-light-primary text-left cursor-pointer"
                        >
                          {prod.name}
                        </button>
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          Variant: <strong>{item.variantLabel}</strong> · SKU:{' '}
                          <span className="font-mono text-mono-sm text-light-primary">{item.sku}</span>
                        </p>
                        <p className="font-mono text-mono-sm text-light-on-surface-variant mt-0.5 tabular-nums">
                          Unit: {formatINR(item.unitPrice)}
                          {item.unitMrp > item.unitPrice && (
                            <span className="line-through ml-2">{formatINR(item.unitMrp)}</span>
                          )}
                          {item.energizeRequested && ' · Prana Pratishtha Included'}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3">
                        {!useBuyNowMode && (
                          <div className="inline-flex items-center glass-subtle rounded-full p-0.5">
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.lineId, -1)}
                              aria-label="Decrease quantity"
                              className="w-8 h-8 rounded-full font-mono text-mono-md hover:bg-white/80 cursor-pointer"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min={prod.minQty || 1}
                              max={maxStock}
                              value={item.quantity}
                              onChange={(e) => setCartQuantityDirect(item.lineId, Number(e.target.value) || 1)}
                              aria-label="Direct quantity"
                              className="w-11 text-center font-mono text-mono-md tabular-nums bg-transparent focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.lineId, 1)}
                              aria-label="Increase quantity"
                              className="w-8 h-8 rounded-full font-mono text-mono-md hover:bg-white/80 cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        )}
                        {useBuyNowMode && (
                          <span className="font-mono text-mono-md tabular-nums px-3 py-1 glass-subtle rounded-full">
                            Qty: {item.quantity}
                          </span>
                        )}
                        <span className="font-mono text-mono-md tabular-nums min-w-[82px] text-right font-semibold">
                          {formatINR(item.unitPrice * item.quantity)}
                        </span>
                        {!useBuyNowMode && (
                          <GlassButton
                            variant="ghost"
                            size="icon"
                            onClick={() => removeFromCart(item.lineId)}
                            aria-label="Remove item"
                            className="hover:!text-error"
                          >
                            <span className="material-symbols-outlined text-title-md">delete_outline</span>
                          </GlassButton>
                        )}
                      </div>
                    </article>
                  );
                })}
              </section>

              {/* Step 1: Customer Identity & Google 5% / Mobile OTP */}
              <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant/60 pb-3">
                  <div>
                    <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">Step 1 · Guest or Signed-In</span>
                    <h2 className="font-headline text-headline-md text-light-on-surface">Customer Details &amp; OTP</h2>
                  </div>
                  {profile.authProvider !== 'Google OAuth' ? (
                    <GlassButton variant="outline" size="sm" onClick={signInWithGoogle}>
                      Sign in with Google · 5% First Offer
                    </GlassButton>
                  ) : (
                    <span className="rounded-full bg-success/15 border border-success/25 text-success px-3 py-1 font-label text-label-sm">
                      Google OAuth Signed In {profile.googleFirstDiscountEligible ? '· 5% Discount Active' : ''}
                    </span>
                  )}
                </div>

                <p className="font-body text-body-md text-light-on-surface-variant">
                  Account creation is never mandatory — complete your order seamlessly as a guest after quick mobile OTP verification.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <GlassInput
                    label="Full Name *"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Aarav Kulkarni"
                  />
                  <GlassInput
                    label="Email Address (for GST Invoice) *"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="name@example.com"
                  />
                </div>

                <div className="glass-subtle rounded-xl p-4 flex flex-col gap-3">
                  <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                    <GlassInput
                      label="Mobile Number (10-digit India) *"
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
                        setOtpVerified(false);
                      }}
                      placeholder="+91 98765 43210"
                      containerClassName="flex-1"
                      className="font-mono"
                    />
                    {!otpVerified && (
                      <GlassButton
                        variant="outline"
                        size="md"
                        disabled={resendTimer > 0}
                        onClick={handleSendOtp}
                      >
                        {resendTimer > 0 ? `Resend in ${resendTimer}s` : otpSent ? 'Resend OTP' : 'Send OTP'}
                      </GlassButton>
                    )}
                    {otpVerified && (
                      <span className="rounded-full bg-success/15 border border-success/25 text-success px-4 py-2 font-label text-label-sm whitespace-nowrap">
                        OTP Verified
                      </span>
                    )}
                  </div>

                  {otpSent && !otpVerified && (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                      <GlassInput
                        type="text"
                        maxLength={4}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="Enter 4-digit OTP (1234)"
                        containerClassName="flex-1 sm:w-52 sm:flex-none"
                        className="font-mono"
                      />
                      <GlassButton variant="primary" size="md" onClick={handleVerifyOtp}>
                        Verify OTP
                      </GlassButton>
                    </div>
                  )}
                  {otpMessage && (
                    <p className={`font-body text-body-md ${otpVerified ? 'text-success' : 'text-light-on-surface-variant'}`}>
                      {otpMessage}
                    </p>
                  )}
                </div>
              </section>

              {/* Step 2: Shipping & Billing + 6-digit PIN Check */}
              <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant/60 pb-3">
                  <div>
                    <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">Step 2 · Insured Delivery</span>
                    <h2 className="font-headline text-headline-md text-light-on-surface">Shipping &amp; Billing Address</h2>
                  </div>
                  {addresses.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {addresses.map((addr) => (
                        <GlassButton
                          key={addr.id}
                          size="xs"
                          variant={pincode === addr.pincode && street === addr.street ? 'primary' : 'secondary'}
                          onClick={() => handleSelectSavedAddress(addr.id)}
                        >
                          Use {addr.label} ({addr.pincode})
                        </GlassButton>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                  <div className="sm:col-span-5 flex flex-col gap-1.5">
                    <span className="font-label text-label-sm text-light-on-surface">6-Digit Delivery PIN Code *</span>
                    <div className="flex gap-2">
                      <GlassInput
                        type="text"
                        maxLength={6}
                        value={pincode}
                        onChange={(e) => handleCheckPin(e.target.value)}
                        placeholder="e.g. 110001"
                        containerClassName="flex-1"
                        className="font-mono tabular-nums"
                      />
                      <GlassButton variant="outline" size="md" rounded="xl" onClick={() => handleCheckPin(pincode)}>
                        Check
                      </GlassButton>
                    </div>
                  </div>
                  <GlassInput
                    label="City *"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    containerClassName="sm:col-span-4"
                  />
                  <GlassSelect
                    label="State (GST Place)"
                    value={stateCode}
                    onChange={(e) => {
                      const sel = INDIAN_STATES.find((s) => s.code === e.target.value);
                      setStateCode(e.target.value);
                      if (sel) setStateName(sel.name);
                    }}
                    containerClassName="sm:col-span-3"
                  >
                    {INDIAN_STATES.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </GlassSelect>
                </div>

                <div
                  className={`rounded-xl px-4 py-2.5 font-body text-body-md border ${
                    pinResult.serviceable ? 'bg-success/10 border-success/25 text-success' : 'bg-error/10 border-error/25 text-error'
                  }`}
                >
                  {pinResult.message} · {pinResult.serviceable && `${pinResult.courierName} · COD ${pinResult.codAvailable ? 'Available' : 'Unavailable'}`}
                </div>

                <GlassInput
                  label="House / Street / Landmark *"
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                />

                <label className="flex items-center gap-2 font-body text-body-md text-light-on-surface-variant cursor-pointer">
                  <input
                    type="checkbox"
                    checked={billingSameAsShipping}
                    onChange={(e) => setBillingSameAsShipping(e.target.checked)}
                    className="w-4 h-4 rounded border-light-outline text-light-primary"
                  />
                  <span>Billing address same as shipping address</span>
                </label>

                {!billingSameAsShipping && (
                  <GlassInput
                    label="Billing Street, City &amp; PIN"
                    type="text"
                    value={billingAddress}
                    onChange={(e) => setBillingAddress(e.target.value)}
                    placeholder="Full billing address for GST Invoice"
                  />
                )}
              </section>

              {/* Step 3: Payment Methods (India) */}
              <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
                <div className="border-b border-light-outline-variant/60 pb-3">
                  <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">Step 3 · Encrypted Gateway</span>
                  <h2 className="font-headline text-headline-md text-light-on-surface">Payment Method</h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { id: 'UPI' as PaymentMethod, label: 'UPI (Google Pay / PhonePe / BHIM)', desc: 'Intent & collect flow via gateway' },
                    { id: 'Card' as PaymentMethod, label: 'Debit & Credit Cards', desc: 'Gateway-hosted capture · zero card storage' },
                    { id: 'NetBanking' as PaymentMethod, label: 'Net Banking & Supported Wallets', desc: 'All major Indian banks supported' },
                    {
                      id: 'COD' as PaymentMethod,
                      label: `Cash on Delivery (+${formatINR(pinResult.codFee)})`,
                      desc: pinResult.codAvailable
                        ? `Available for PIN ${pincode}`
                        : `Unavailable above ${formatINR(shippingRules.codMaxOrderValue)} or remote PIN`,
                      disabled: !pinResult.codAvailable,
                    },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      disabled={m.disabled}
                      onClick={() => setPaymentMethod(m.id)}
                      className={`rounded-xl border p-4 text-left flex flex-col gap-1 transition-all cursor-pointer ${
                        paymentMethod === m.id
                          ? 'border-light-primary bg-light-primary-container/90 shadow-md'
                          : 'glass-subtle hover:border-light-primary/50'
                      } disabled:opacity-45 disabled:cursor-not-allowed`}
                    >
                      <span className="font-title text-title-md text-light-on-surface">{m.label}</span>
                      <span className="font-body text-body-md text-light-on-surface-variant">{m.desc}</span>
                    </button>
                  ))}
                </div>

                {paymentMethod !== 'COD' && (
                  <label className="flex items-center gap-2 font-mono text-mono-sm text-light-on-surface-variant pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={simulateFailure}
                      onChange={(e) => setSimulateFailure(e.target.checked)}
                      className="w-4 h-4 rounded border-light-outline"
                    />
                    <span>QA Demo: Simulate Gateway Timeout / Failure (tests order hold &amp; payment retry)</span>
                  </label>
                )}
              </section>
            </div>

            {/* Right Column: Order Summary, Coupon & GST Breakdown */}
            <aside className="lg:col-span-4 glass-card-elevated rounded-2xl p-5 sm:p-6 flex flex-col gap-5 lg:sticky lg:top-24">
              <h2 className="font-headline text-headline-md text-light-on-surface">Order &amp; Tax Summary</h2>

              <div className="flex gap-2">
                <GlassInput
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="COSMOS10 / RUDRA15"
                  containerClassName="flex-1"
                  className="font-mono text-mono-sm uppercase"
                />
                <GlassButton variant="outline" size="md" rounded="xl" onClick={handleApplyCoupon}>
                  Apply
                </GlassButton>
              </div>
              {couponError && <p className="font-body text-body-md text-error">{couponError}</p>}
              {activeCoupon && (
                <div className="flex items-center justify-between font-mono text-mono-sm text-success">
                  <span>{activeCoupon.code} applied</span>
                  <button
                    type="button"
                    onClick={() => setAppliedCode(null)}
                    className="underline text-light-on-surface-variant cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}

              <div className="border-t border-light-outline-variant/60 pt-4 flex flex-col gap-2 font-body text-body-md">
                <div className="flex justify-between">
                  <span className="text-light-on-surface-variant">Subtotal ({items.reduce((s, x) => s + x.item.quantity, 0)} items)</span>
                  <span className="font-mono tabular-nums">{formatINR(subtotal)}</span>
                </div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-success">
                    <span>Promo ({activeCoupon?.code})</span>
                    <span className="font-mono tabular-nums">-{formatINR(couponDiscount)}</span>
                  </div>
                )}
                {googleFirstDiscount > 0 && (
                  <div className="flex justify-between text-success">
                    <span>Google First Sign-in (5%)</span>
                    <span className="font-mono tabular-nums">-{formatINR(googleFirstDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-light-on-surface-variant">Shiprocket Delivery ({pincode || 'India'})</span>
                  <span className={`font-mono tabular-nums ${shippingFee === 0 ? 'text-success' : ''}`}>
                    {shippingFee === 0 ? 'Complimentary' : formatINR(shippingFee)}
                  </span>
                </div>
                {codFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-light-on-surface-variant">COD Handling Charge</span>
                    <span className="font-mono tabular-nums">{formatINR(codFee)}</span>
                  </div>
                )}

                <div className="glass-subtle rounded-xl p-3 mt-1 text-body-md flex flex-col gap-1">
                  <div className="flex justify-between text-light-on-surface-variant">
                    <span>Taxable Value</span>
                    <span className="font-mono tabular-nums">{formatINR(gst.baseValue)}</span>
                  </div>
                  {gst.isIntraState ? (
                    <div className="flex justify-between text-light-on-surface-variant">
                      <span>CGST (1.5%) + SGST (1.5%)</span>
                      <span className="font-mono tabular-nums">{formatINR(gst.cgst)} + {formatINR(gst.sgst)}</span>
                    </div>
                  ) : (
                    <div className="flex justify-between text-light-on-surface-variant">
                      <span>IGST ({settings.defaultGstPercent}% · {stateCode})</span>
                      <span className="font-mono tabular-nums">{formatINR(gst.igst)}</span>
                    </div>
                  )}
                </div>

                <div className="flex justify-between border-t border-light-outline-variant/60 pt-3 mt-1 font-title text-title-lg">
                  <span>Final Payable</span>
                  <span className="font-mono tabular-nums">{formatINR(totalPayable)}</span>
                </div>
              </div>

              {checkoutError && (
                <div className="rounded-xl bg-error/10 border border-error/30 p-3 font-body text-body-md text-error">
                  {checkoutError}
                </div>
              )}

              <GlassButton
                variant="primary"
                size="lg"
                fullWidth
                loading={isPlacing}
                onClick={handleCheckout}
                className="tabular-nums"
              >
                Place Certified Order ({formatINR(totalPayable)})
              </GlassButton>

              <GlassButton variant="secondary" size="md" fullWidth onClick={() => navigate('shop')}>
                Continue Shopping
              </GlassButton>
            </aside>
          </div>
        )}
      </main>
    </StorefrontLayout>
  );
};
