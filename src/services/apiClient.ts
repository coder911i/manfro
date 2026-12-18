import {
  ConsultationBooking,
  NewsletterSubscriber,
  Order,
  PinServiceabilityResult,
  Product,
  ProductOnDemandRequest,
  ShippingRule,
} from '../types/store';

const API_BASE = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL || '';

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
    dispatchSla: 'Dispatched within 24–48 hrs after ISO Lab QC',
    message: `Serviceable to ${zoneInfo.city}, ${zoneInfo.state} · Est. delivery by ${etaLabel}`,
  };
}

export function calculateGstBreakdown(taxableAmount: number, customerStateCode: string, taxPercent = 3) {
  const isIntraState = customerStateCode.toUpperCase() === 'UP' || customerStateCode.toLowerCase().includes('uttar pradesh');
  // Prices are GST-inclusive per Legal Metrology rules; extract taxable value & tax component transparently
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
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      ...init,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const apiClient = {
  isRemoteConnected: () => Boolean(API_BASE),
  fetchProducts: () => tryRemote<Product[]>('/api/products'),
  createOrder: (payload: Partial<Order>) =>
    tryRemote<Order>('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  createConsultation: (payload: Partial<ConsultationBooking>) =>
    tryRemote<ConsultationBooking>('/api/consultations', { method: 'POST', body: JSON.stringify(payload) }),
  createProductOnDemand: (payload: Partial<ProductOnDemandRequest>) =>
    tryRemote<ProductOnDemandRequest>('/api/product-on-demand', { method: 'POST', body: JSON.stringify(payload) }),
  subscribeNewsletter: (payload: NewsletterSubscriber) =>
    tryRemote<NewsletterSubscriber>('/api/newsletter/subscribe', { method: 'POST', body: JSON.stringify(payload) }),
};
