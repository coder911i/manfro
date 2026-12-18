import {
  AnnouncementItem,
  CategoryConfig,
  ConsultantProfile,
  ConsultationBooking,
  ConsultationService,
  ContactSubmission,
  NewsletterSubscriber,
  Order,
  PinServiceabilityResult,
  Product,
  ProductOnDemandRequest,
  PromoCoupon,
  ReviewModerationItem,
  ScheduledBanner,
  ShippingRule,
  SupportTicket,
} from '../types/store';

const API_BASE = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL || '';
const V1_PREFIX = `${API_BASE}/api/v1`;

// First-2-digit India Postal Circle -> City, State, Dispatch SLA & Shiprocket fallback rates
const PIN_ZONE_MAP: Record<string, { city: string; state: string; stateCode: string; days: number; zone: 'North' | 'West' | 'South' | 'East' | 'Remote' }> = {
  '11': { city: 'New Delhi', state: 'Delhi', stateCode: 'DL', days: 2, zone: 'North' },
  '12': { city: 'Gurugram', state: 'Haryana', stateCode: 'HR', days: 2, zone: 'North' },
  '13': { city: 'Chandigarh', state: 'Punjab & Haryana', stateCode: 'PB', days: 2, zone: 'North' },
  '14': { city: 'Ludhiana', state: 'Punjab', stateCode: 'PB', days: 3, zone: 'North' },
  '20': { city: 'Noida', state: 'Uttar Pradesh', stateCode: 'UP', days: 2, zone: 'North' },
  '22': { city: 'Lucknow', state: 'Uttar Pradesh', stateCode: 'UP', days: 2, zone: 'North' },
  '24': { city: 'Dehradun', state: 'Uttarakhand', stateCode: 'UK', days: 2, zone: 'North' },
  '25': { city: 'Muzaffarnagar', state: 'Uttar Pradesh', stateCode: 'UP', days: 1, zone: 'North' },
  '30': { city: 'Jaipur', state: 'Rajasthan', stateCode: 'RJ', days: 3, zone: 'North' },
  '38': { city: 'Ahmedabad', state: 'Gujarat', stateCode: 'GJ', days: 3, zone: 'West' },
  '40': { city: 'Mumbai', state: 'Maharashtra', stateCode: 'MH', days: 3, zone: 'West' },
  '41': { city: 'Pune', state: 'Maharashtra', stateCode: 'MH', days: 3, zone: 'West' },
  '44': { city: 'Nagpur', state: 'Maharashtra', stateCode: 'MH', days: 4, zone: 'West' },
  '45': { city: 'Indore', state: 'Madhya Pradesh', stateCode: 'MP', days: 3, zone: 'West' },
  '50': { city: 'Hyderabad', state: 'Telangana', stateCode: 'TS', days: 4, zone: 'South' },
  '56': { city: 'Bengaluru', state: 'Karnataka', stateCode: 'KA', days: 4, zone: 'South' },
  '60': { city: 'Chennai', state: 'Tamil Nadu', stateCode: 'TN', days: 4, zone: 'South' },
  '68': { city: 'Kochi', state: 'Kerala', stateCode: 'KL', days: 5, zone: 'South' },
  '70': { city: 'Kolkata', state: 'West Bengal', stateCode: 'WB', days: 4, zone: 'East' },
  '75': { city: 'Bhubaneswar', state: 'Odisha', stateCode: 'OD', days: 4, zone: 'East' },
  '78': { city: 'Guwahati', state: 'Assam', stateCode: 'AS', days: 5, zone: 'Remote' },
  '80': { city: 'Patna', state: 'Bihar', stateCode: 'BR', days: 4, zone: 'East' },
};

const BLOCKED_PIN_PREFIXES = ['00', '99'];

export function checkPinServiceability(
  pincode: string,
  orderValue: number,
  shippingRules: ShippingRule
): PinServiceabilityResult {
  const clean = pincode.replace(/\D/g, '').slice(0, 6);
  if (clean.length !== 6) {
    return {
      pincode: clean,
      serviceable: false,
      city: '',
      state: '',
      stateCode: '',
      estimatedDays: 0,
      estimatedDateLabel: '',
      shippingFee: 0,
      codAvailable: false,
      codFee: 0,
      courierName: 'Shiprocket Priority',
      dispatchSla: 'Enter a valid 6-digit Indian PIN code',
      message: 'Please enter a valid 6-digit Indian PIN code to check delivery & COD.',
    };
  }

  const prefix = clean.slice(0, 2);
  if (BLOCKED_PIN_PREFIXES.includes(prefix) || clean.startsWith('0')) {
    return {
      pincode: clean,
      serviceable: false,
      city: '',
      state: '',
      stateCode: '',
      estimatedDays: 0,
      estimatedDateLabel: '',
      shippingFee: 0,
      codAvailable: false,
      codFee: 0,
      courierName: 'Shiprocket',
      dispatchSla: 'Unavailable',
      message: `PIN ${clean} is currently non-serviceable for insured vault delivery. Please contact WhatsApp support for custom dispatch.`,
    };
  }

  const zoneInfo = PIN_ZONE_MAP[prefix] ?? {
    city: 'Metro / Tier-2 Hub',
    state: Number(clean[0]) <= 3 ? 'North India' : Number(clean[0]) <= 6 ? 'West / South India' : 'East India',
    stateCode: 'IN',
    days: Number(clean[0]) >= 7 ? 5 : 4,
    zone: Number(clean[0]) >= 7 ? ('East' as const) : ('West' as const),
  };

  const eta = new Date(Date.now() + (zoneInfo.days + 1) * 86400000);
  const etaLabel = eta.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const qualifiesFree = orderValue >= shippingRules.freeShippingThreshold;
  const baseRate =
    zoneInfo.zone === 'North'
      ? shippingRules.northZoneRate
      : zoneInfo.zone === 'Remote'
      ? shippingRules.remoteZoneRate
      : shippingRules.restOfIndiaRate;
  const shippingFee = qualifiesFree ? 0 : baseRate;
  const codAvailable = orderValue <= shippingRules.codMaxOrderValue && zoneInfo.zone !== 'Remote';

  return {
    pincode: clean,
    serviceable: true,
    city: zoneInfo.city,
    state: zoneInfo.state,
    stateCode: zoneInfo.stateCode,
    estimatedDays: zoneInfo.days,
    estimatedDateLabel: etaLabel,
    shippingFee,
    codAvailable,
    codFee: codAvailable ? shippingRules.codCharge : 0,
    courierName: orderValue >= 10000 ? 'BlueDart Air (Shiprocket Insured)' : 'Delhivery Air (Shiprocket)',
    dispatchSla: 'Dispatched within 24–48 hrs after quality check',
    message: `Serviceable to ${zoneInfo.city}, ${zoneInfo.state} · Est. delivery by ${etaLabel}`,
  };
}

export function calculateGstBreakdown(taxableAmount: number, customerStateCode: string, taxPercent = 3) {
  const isIntraState = customerStateCode.toUpperCase() === 'UP' || customerStateCode.toLowerCase().includes('uttar pradesh');
  const taxRate = taxPercent / 100;
  const baseValue = Math.round(taxableAmount / (1 + taxRate));
  const totalTax = taxableAmount - baseValue;
  return {
    isIntraState,
    baseValue,
    totalTax,
    cgst: isIntraState ? Math.floor(totalTax / 2) : 0,
    sgst: isIntraState ? totalTax - Math.floor(totalTax / 2) : 0,
    igst: isIntraState ? 0 : totalTax,
    taxPercent,
  };
}

async function tryRemote<T>(path: string, init?: RequestInit): Promise<T | null> {
  if (!API_BASE) return null;
  try {
    const res = await fetch(`${V1_PREFIX}${path}`, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      ...init,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Typed REST client mapped to the production Node.js/Express + Prisma/MySQL backend (`/api/v1/*` in man98909ACWT).
 * Falls back cleanly to deterministic studio state when VITE_API_BASE_URL is unset or preview is offline.
 */
export const apiClient = {
  isRemoteConnected: () => Boolean(API_BASE),

  // Auth & Profile
  getAuthConfig: () => tryRemote<{ googleClientId?: string }>('/auth/config'),
  sendOtp: (phone: string) => tryRemote<{ sent: boolean }>('/auth/otp/send', { method: 'POST', body: JSON.stringify({ phone }) }),
  verifyOtp: (phone: string, otp: string) =>
    tryRemote<{ token: string; user: unknown }>('/auth/otp/verify', { method: 'POST', body: JSON.stringify({ phone, otp }) }),
  googleSignIn: (credential: string) =>
    tryRemote<{ token: string; user: unknown }>('/auth/google', { method: 'POST', body: JSON.stringify({ credential }) }),
  getMe: () => tryRemote<unknown>('/auth/me'),
  logout: () => tryRemote<void>('/auth/logout', { method: 'POST' }),

  // Categories & Catalogue
  fetchCategories: () => tryRemote<CategoryConfig[]>('/categories'),
  fetchProducts: (query?: string) => tryRemote<Product[]>(`/products${query ? `?${query}` : ''}`),
  fetchProductById: (id: string) => tryRemote<Product>(`/products/${id}`),
  fetchBestSellers: () => tryRemote<Product[]>('/products/best-sellers'),
  fetchFeaturedProducts: () => tryRemote<Product[]>('/products/featured'),
  fetchTopRatedProducts: () => tryRemote<Product[]>('/products/top-rated'),
  saveProductOptions: (productId: string, options: unknown) =>
    tryRemote<unknown>(`/products/${productId}/options`, { method: 'POST', body: JSON.stringify(options) }),
  saveProductFaqs: (productId: string, faqs: unknown) =>
    tryRemote<unknown>(`/products/${productId}/faqs`, { method: 'PUT', body: JSON.stringify({ faqs }) }),
  exportProductsCsv: () => `${V1_PREFIX}/products/admin/export`,

  // Reviews
  fetchReviews: (productId?: string) =>
    tryRemote<ReviewModerationItem[]>(productId ? `/products/${productId}/reviews` : '/reviews'),
  submitReview: (productId: string, payload: Partial<ReviewModerationItem>) =>
    tryRemote<ReviewModerationItem>(`/products/${productId}/reviews`, { method: 'POST', body: JSON.stringify(payload) }),
  moderateReview: (id: string, payload: Partial<ReviewModerationItem>) =>
    tryRemote<ReviewModerationItem>(`/reviews/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Cart, Wishlist, Addresses & Coupons
  syncCart: (payload: unknown) => tryRemote<unknown>('/cart', { method: 'PUT', body: JSON.stringify(payload) }),
  toggleWishlist: (productId: string, active: boolean) =>
    tryRemote<unknown>(`/wishlist/${productId}`, { method: active ? 'POST' : 'DELETE' }),
  validateCoupon: (code: string, subtotal: number) =>
    tryRemote<{ valid: boolean; discount: number; coupon?: PromoCoupon }>('/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code, subtotal }),
    }),
  checkPincode: (pin: string) => tryRemote<PinServiceabilityResult>(`/settings/pincode/${pin}`),

  // Orders, PayU, Shiprocket & Returns
  createOrder: (payload: Partial<Order>) =>
    tryRemote<Order>('/orders', { method: 'POST', body: JSON.stringify(payload) }),
  fetchMyOrders: () => tryRemote<Order[]>('/orders/my-orders'),
  fetchAdminOrders: () => tryRemote<Order[]>('/orders'),
  confirmCodOrder: (token: string) =>
    tryRemote<Order>(`/orders/confirm/${token}`, { method: 'POST' }),
  cancelOrder: (orderId: string, reason: string) =>
    tryRemote<Order>(`/orders/${orderId}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) }),
  updateOrderAddress: (orderId: string, payload: { shippingAddressText: string; pincode: string; destination: string }) =>
    tryRemote<Order>(`/orders/${orderId}/address`, { method: 'PUT', body: JSON.stringify(payload) }),
  rescheduleOrderDelivery: (orderId: string, date: string) =>
    tryRemote<Order>(`/orders/${orderId}/reschedule`, { method: 'POST', body: JSON.stringify({ date }) }),
  retryPayment: (orderId: string, method: string) =>
    tryRemote<Order>(`/orders/${orderId}/retry-payment`, { method: 'POST', body: JSON.stringify({ method }) }),
  createShiprocketShipment: (orderId: string) =>
    tryRemote<Order>(`/orders/${orderId}/shiprocket/create`, { method: 'POST' }),
  fetchOrderTracking: (orderId: string) => tryRemote<unknown>(`/orders/${orderId}/tracking`),
  fetchOrderEmailLogs: (orderId: string) => tryRemote<unknown[]>(`/orders/${orderId}/email-logs`),
  fetchPaymentReconciliation: () => tryRemote<unknown[]>('/payments/admin/reconciliation'),
  fetchAdminRefunds: () => tryRemote<unknown[]>('/orders/admin/refunds'),
  submitReturnRequest: (payload: unknown) =>
    tryRemote<unknown>('/returns', { method: 'POST', body: JSON.stringify(payload) }),
  updateReturnStatus: (id: string, payload: unknown) =>
    tryRemote<unknown>(`/returns/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  // Support, Contact, CMS, Banners, Announcements & Newsletter
  createSupportTicket: (payload: Partial<SupportTicket>) =>
    tryRemote<SupportTicket>('/support', { method: 'POST', body: JSON.stringify(payload) }),
  replySupportTicket: (id: string, message: string) =>
    tryRemote<SupportTicket>(`/support/${id}/reply`, { method: 'POST', body: JSON.stringify({ message }) }),
  updateSupportTicket: (id: string, payload: unknown) =>
    tryRemote<SupportTicket>(`/support/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  submitContactForm: (payload: Partial<ContactSubmission>) =>
    tryRemote<ContactSubmission>('/contact', { method: 'POST', body: JSON.stringify(payload) }),
  fetchBanners: () => tryRemote<ScheduledBanner[]>('/banners'),
  fetchAnnouncements: () => tryRemote<AnnouncementItem[]>('/announcements'),
  subscribeNewsletter: (payload: NewsletterSubscriber) =>
    tryRemote<NewsletterSubscriber>('/newsletter', { method: 'POST', body: JSON.stringify(payload) }),
  unsubscribeNewsletter: (id: string) =>
    tryRemote<void>(`/newsletter/admin/${id}/unsubscribe`, { method: 'PATCH' }),

  // Consultations, Product-on-Demand & Admin Ops
  fetchConsultationServices: () => tryRemote<ConsultationService[]>('/consultations/services'),
  fetchConsultants: () => tryRemote<ConsultantProfile[]>('/consultations/admin/consultants'),
  createConsultation: (payload: Partial<ConsultationBooking>) =>
    tryRemote<ConsultationBooking>('/consultations/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  submitCustomConsultationRequest: (payload: Partial<ConsultationBooking>) =>
    tryRemote<ConsultationBooking>('/consultations/requests', { method: 'POST', body: JSON.stringify(payload) }),
  createProductOnDemand: (payload: Partial<ProductOnDemandRequest>) =>
    tryRemote<ProductOnDemandRequest>('/product-on-demand', { method: 'POST', body: JSON.stringify(payload) }),
  quoteProductOnDemand: (id: string, payload: { quotedPrice: number; estimatedTimeline: string; adminNotes?: string }) =>
    tryRemote<ProductOnDemandRequest>(`/product-on-demand/admin/${id}/quote`, { method: 'POST', body: JSON.stringify(payload) }),
  fetchAdminKpis: () => tryRemote<unknown>('/admin/kpi'),
  updateUserRole: (userId: string, role: 'CUSTOMER' | 'SUPPORT' | 'ADMIN') =>
    tryRemote<unknown>(`/users/${userId}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  triggerBackup: () => tryRemote<unknown>('/admin/backup', { method: 'POST' }),
  restoreBackup: (payload: unknown) =>
    tryRemote<unknown>('/admin/backup/restore', { method: 'POST', body: JSON.stringify(payload) }),
  fetchAuditLog: () => tryRemote<unknown[]>('/audit'),
};
