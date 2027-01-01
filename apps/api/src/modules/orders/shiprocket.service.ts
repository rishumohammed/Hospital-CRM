import { prisma } from '../../database/client';
import { recordAuditLog } from '../audit/audit.service';
import { UserContext } from '../rbac/scope';

const SHIPROCKET_BASE = 'https://apiv2.shiprocket.in/v1/external';
const CONFIG_KEY = 'shiprocket_config';

export interface ShiprocketConfig {
  enabled: boolean;
  email: string;
  password: string;
  pickupLocation: string;
  pickupPincode: string;
  webhookSecret: string;
  defaultLength: number;
  defaultBreadth: number;
  defaultHeight: number;
  defaultWeightKg: number;
}

const DEFAULT_CONFIG: ShiprocketConfig = {
  enabled: false,
  email: '',
  password: '',
  pickupLocation: 'Primary',
  pickupPincode: '',
  webhookSecret: '',
  defaultLength: 15,
  defaultBreadth: 12,
  defaultHeight: 8,
  defaultWeightKg: 0.5,
};

let tokenCache: { token: string; email: string; expiresAt: number } | null = null;

export async function getShiprocketConfig(masked = false): Promise<ShiprocketConfig> {
  const row = await prisma.setting.findUnique({ where: { key: CONFIG_KEY } });
  const raw = (row?.value && typeof row.value === 'object' ? row.value : {}) as Partial<ShiprocketConfig>;
  const merged: ShiprocketConfig = {
    ...DEFAULT_CONFIG,
    ...raw,
    enabled: Boolean(raw.enabled),
    defaultLength: Number(raw.defaultLength || DEFAULT_CONFIG.defaultLength),
    defaultBreadth: Number(raw.defaultBreadth || DEFAULT_CONFIG.defaultBreadth),
    defaultHeight: Number(raw.defaultHeight || DEFAULT_CONFIG.defaultHeight),
    defaultWeightKg: Number(raw.defaultWeightKg || DEFAULT_CONFIG.defaultWeightKg),
  };

  if (masked) {
    return {
      ...merged,
      password: merged.password ? '••••••••' : '',
    };
  }
  return merged;
}

export async function saveShiprocketConfig(
  input: Partial<ShiprocketConfig>,
  userId?: number
): Promise<ShiprocketConfig> {
  const existing = await getShiprocketConfig(false);
  const nextPassword =
    input.password && input.password !== '••••••••' ? input.password : existing.password;

  const nextConfig: ShiprocketConfig = {
    enabled: input.enabled !== undefined ? Boolean(input.enabled) : existing.enabled,
    email: input.email !== undefined ? String(input.email).trim() : existing.email,
    password: nextPassword,
    pickupLocation:
      input.pickupLocation !== undefined ? String(input.pickupLocation).trim() : existing.pickupLocation,
    pickupPincode:
      input.pickupPincode !== undefined ? String(input.pickupPincode).trim() : existing.pickupPincode,
    webhookSecret:
      input.webhookSecret !== undefined ? String(input.webhookSecret).trim() : existing.webhookSecret,
    defaultLength: Number(input.defaultLength ?? existing.defaultLength) || DEFAULT_CONFIG.defaultLength,
    defaultBreadth: Number(input.defaultBreadth ?? existing.defaultBreadth) || DEFAULT_CONFIG.defaultBreadth,
    defaultHeight: Number(input.defaultHeight ?? existing.defaultHeight) || DEFAULT_CONFIG.defaultHeight,
    defaultWeightKg: Number(input.defaultWeightKg ?? existing.defaultWeightKg) || DEFAULT_CONFIG.defaultWeightKg,
  };

  await prisma.setting.upsert({
    where: { key: CONFIG_KEY },
    update: { value: nextConfig as any },
    create: { key: CONFIG_KEY, value: nextConfig as any },
  });

  // Invalidate token cache if credentials changed
  if (tokenCache && tokenCache.email !== nextConfig.email) {
    tokenCache = null;
  }

  if (userId) {
    await recordAuditLog({
      userId,
      action: 'SHIPROCKET_CONFIG_UPDATED',
      entity: 'setting',
      entityId: 0,
      after: { enabled: nextConfig.enabled, email: nextConfig.email, pickupLocation: nextConfig.pickupLocation },
    });
  }

  return getShiprocketConfig(true);
}

async function loginShiprocket(email: string, password: string): Promise<string> {
  const res = await fetch(`${SHIPROCKET_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const data: any = await res.json().catch(() => ({}));
  if (!res.ok || !data?.token) {
    const err: any = new Error(data?.message || 'Shiprocket authentication failed. Check email and password.');
    err.statusCode = 400;
    throw err;
  }

  tokenCache = {
    token: data.token,
    email,
    // Shiprocket tokens last 10 days; refresh every 8 days
    expiresAt: Date.now() + 8 * 24 * 60 * 60 * 1000,
  };
  return data.token;
}

async function getShiprocketToken(forceRefresh = false): Promise<{ token: string; config: ShiprocketConfig }> {
  const cfg = await getShiprocketConfig(false);
  if (!cfg.enabled) {
    const err: any = new Error('Shiprocket integration is disabled. Enable it in Settings → Shiprocket.');
    err.statusCode = 400;
    throw err;
  }
  if (!cfg.email || !cfg.password) {
    const err: any = new Error('Shiprocket API email/password not configured in Settings.');
    err.statusCode = 400;
    throw err;
  }

  if (!forceRefresh && tokenCache && tokenCache.email === cfg.email && Date.now() < tokenCache.expiresAt) {
    return { token: tokenCache.token, config: cfg };
  }

  const token = await loginShiprocket(cfg.email, cfg.password);
  return { token, config: cfg };
}

async function shiprocketRequest<T = any>(
  path: string,
  options: { method?: string; body?: any; tokenOverride?: string } = {}
): Promise<T> {
  let token = options.tokenOverride;
  if (!token) {
    const auth = await getShiprocketToken(false);
    token = auth.token;
  }

  const doFetch = (authToken: string) =>
    fetch(`${SHIPROCKET_BASE}${path}`, {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });

  let res = await doFetch(token);
  if (res.status === 401 && !options.tokenOverride) {
    const refreshed = await getShiprocketToken(true);
    res = await doFetch(refreshed.token);
  }

  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(
      data?.message || data?.errors?.error || `Shiprocket API error (${res.status})`
    );
    err.statusCode = 400;
    err.details = data;
    throw err;
  }
  return data as T;
}

export async function testShiprocketConnection(override?: Partial<ShiprocketConfig>) {
  const existing = await getShiprocketConfig(false);
  const email = override?.email?.trim() || existing.email;
  const password =
    override?.password && override.password !== '••••••••' ? override.password : existing.password;

  if (!email || !password) {
    const err: any = new Error('Please enter Shiprocket API email and password.');
    err.statusCode = 400;
    throw err;
  }

  const token = await loginShiprocket(email, password);
  const pickupRes: any = await shiprocketRequest('/settings/company/pickup', {
    method: 'GET',
    tokenOverride: token,
  });

  const locations = (pickupRes?.data?.shipping_address || []).map((addr: any) => ({
    id: addr.id,
    pickupLocation: addr.pickup_location,
    pincode: addr.pin_code,
    city: addr.city,
    state: addr.state,
    address: addr.address,
  }));

  return {
    connected: true,
    pickupLocations: locations,
  };
}

export interface PackageDimensionsInput {
  length?: number;
  breadth?: number;
  height?: number;
  weightKg?: number;
  pickupLocation?: string;
}

export async function pushOrderToShiprocket(
  orderId: number,
  dimensions: PackageDimensionsInput = {},
  user: UserContext
) {
  const cfg = await getShiprocketConfig(false);
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      customer: true,
      items: {
        include: { product: { select: { id: true, name: true, sku: true } } },
      },
    },
  });

  if (!order) {
    const err: any = new Error('Order not found');
    err.statusCode = 404;
    throw err;
  }
  if (!order.pincode || !order.shippingAddress) {
    const err: any = new Error('Order must have a delivery pincode and shipping address before pushing to Shiprocket.');
    err.statusCode = 400;
    throw err;
  }
  if (order.items.length === 0) {
    const err: any = new Error('Order has no items.');
    err.statusCode = 400;
    throw err;
  }

  const nameParts = String(order.recipientName || 'Customer').trim().split(/\s+/);
  const firstName = nameParts[0] || 'Customer';
  const lastName = nameParts.slice(1).join(' ') || '.';
  const phoneDigits = String(order.phoneNumber || '').replace(/\D/g, '').slice(-10);

  const payload = {
    order_id: order.orderNumber,
    order_date: new Date(order.createdAt).toISOString().slice(0, 16).replace('T', ' '),
    pickup_location: dimensions.pickupLocation || cfg.pickupLocation || 'Primary',
    billing_customer_name: firstName,
    billing_last_name: lastName,
    billing_address: order.shippingAddress,
    billing_city: order.city || 'City',
    billing_pincode: String(order.pincode).trim(),
    billing_state: order.state || 'Kerala',
    billing_country: 'India',
    billing_email: order.customer?.email || 'noreply@hospitalcrm.local',
    billing_phone: phoneDigits,
    shipping_is_billing: true,
    order_items: order.items.map((it) => ({
      name: it.product?.name || 'Product',
      sku: it.product?.sku || `SKU-${it.productId}`,
      units: it.quantity,
      selling_price: Number(it.unitPrice || 0),
    })),
    payment_method: order.paymentMethod === 'cod' ? 'COD' : 'Prepaid',
    sub_total: Number(order.totalAmount || 0),
    length: Number(dimensions.length || cfg.defaultLength || 15),
    breadth: Number(dimensions.breadth || cfg.defaultBreadth || 12),
    height: Number(dimensions.height || cfg.defaultHeight || 8),
    weight: Number(dimensions.weightKg || cfg.defaultWeightKg || 0.5),
  };

  const res: any = await shiprocketRequest('/orders/create/adhoc', {
    method: 'POST',
    body: payload,
  });

  const srOrderId = res?.order_id ? String(res.order_id) : null;
  const srShipmentId = res?.shipment_id ? String(res.shipment_id) : null;
  if (!srOrderId || !srShipmentId) {
    const err: any = new Error(res?.message || 'Shiprocket did not return order_id / shipment_id');
    err.statusCode = 400;
    throw err;
  }

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      shiprocketOrderId: srOrderId,
      shiprocketShipmentId: srShipmentId,
      shiprocketStatus: res?.status || 'NEW',
      shiprocketLastSyncedAt: new Date(),
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: 'ORDER_PUSHED_TO_SHIPROCKET',
    entity: 'order',
    entityId: orderId,
    after: { shiprocketOrderId: srOrderId, shiprocketShipmentId: srShipmentId },
  });

  return updated;
}

export async function checkCourierServiceability(
  orderId: number,
  dimensions: PackageDimensionsInput = {}
) {
  const cfg = await getShiprocketConfig(false);
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    const err: any = new Error('Order not found');
    err.statusCode = 404;
    throw err;
  }
  if (!cfg.pickupPincode || !order.pincode) {
    const err: any = new Error('Both Pickup Pincode (in Settings → Shiprocket) and Customer Delivery Pincode are required.');
    err.statusCode = 400;
    throw err;
  }

  const qs = new URLSearchParams({
    pickup_postcode: cfg.pickupPincode,
    delivery_postcode: String(order.pincode).trim(),
    cod: order.paymentMethod === 'cod' ? '1' : '0',
    weight: String(Number(dimensions.weightKg || cfg.defaultWeightKg || 0.5)),
  });

  const res: any = await shiprocketRequest(`/courier/serviceability/?${qs.toString()}`, {
    method: 'GET',
  });

  const couriers = (res?.data?.available_courier_companies || [])
    .map((c: any) => ({
      courierId: c.courier_company_id,
      courierName: c.courier_name,
      rate: Number(c.rate || 0),
      etd: c.etd,
      estimatedDeliveryDays: c.estimated_delivery_days,
      rating: Number(c.rating || 0),
    }))
    .sort((a: any, b: any) => a.rate - b.rate);

  return { couriers };
}

export async function assignShiprocketAwb(
  orderId: number,
  courierId: number | undefined,
  user: UserContext
) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    const err: any = new Error('Order not found');
    err.statusCode = 404;
    throw err;
  }
  if (!order.shiprocketShipmentId) {
    const err: any = new Error('Push this order to Shiprocket first before assigning AWB.');
    err.statusCode = 400;
    throw err;
  }

  const awbRes: any = await shiprocketRequest('/courier/assign/awb', {
    method: 'POST',
    body: {
      shipment_id: Number(order.shiprocketShipmentId),
      ...(courierId ? { courier_id: courierId } : {}),
    },
  });

  const awbData = awbRes?.response?.data || awbRes?.data || {};
  const awbCode = awbData?.awb_code ? String(awbData.awb_code) : null;
  const courierName = awbData?.courier_name ? String(awbData.courier_name) : order.courierName || 'Shiprocket';

  if (!awbCode) {
    const err: any = new Error(awbRes?.message || 'Shiprocket failed to assign AWB');
    err.statusCode = 400;
    throw err;
  }

  let labelUrl: string | null = order.shiprocketLabelUrl;
  try {
    const labelRes: any = await shiprocketRequest('/courier/generate/label', {
      method: 'POST',
      body: { shipment_id: [Number(order.shiprocketShipmentId)] },
    });
    if (labelRes?.label_url) labelUrl = String(labelRes.label_url);
  } catch {
    // Label URL is best-effort; can be generated later
  }

  const now = new Date();
  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      trackingNumber: awbCode,
      courierName,
      trackingUrl: `https://shiprocket.co/tracking/${encodeURIComponent(awbCode)}`,
      shiprocketLabelUrl: labelUrl,
      shiprocketStatus: 'AWB_ASSIGNED',
      shiprocketLastSyncedAt: now,
      ...(order.status === 'order_received' || order.status === 'packed'
        ? {
            status: 'dispatched',
            dispatchedAt: order.dispatchedAt || now,
            dispatchedById: order.dispatchedById || user.id,
          }
        : {}),
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: 'SHIPROCKET_AWB_ASSIGNED',
    entity: 'order',
    entityId: orderId,
    after: { awbCode, courierName, labelUrl },
  });

  return updated;
}

function mapShiprocketStatusToOrderStatus(srStatus: string): string | null {
  const s = srStatus.trim().toUpperCase();
  if (s === 'DELIVERED') return 'delivered';
  if (s.includes('RTO DELIVERED') || s.includes('RTO')) return 'returned';
  if (s === 'CANCELED' || s === 'CANCELLED') return 'cancelled';
  if (
    s === 'SHIPPED' ||
    s === 'IN TRANSIT' ||
    s === 'OUT FOR DELIVERY' ||
    s === 'PICKED UP' ||
    s === 'PICKUP SCHEDULED'
  ) {
    return 'dispatched';
  }
  return null;
}

export async function syncShiprocketTracking(orderId: number) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    const err: any = new Error('Order not found');
    err.statusCode = 404;
    throw err;
  }
  if (!order.trackingNumber) {
    const err: any = new Error('No AWB tracking number assigned yet.');
    err.statusCode = 400;
    throw err;
  }

  const trackRes: any = await shiprocketRequest(
    `/courier/track/awb/${encodeURIComponent(order.trackingNumber)}`,
    { method: 'GET' }
  );

  const trackData = trackRes?.tracking_data || {};
  const shipmentTrack = Array.isArray(trackData?.shipment_track) ? trackData.shipment_track[0] : null;
  const srStatus = shipmentTrack?.current_status || trackData?.shipment_status || order.shiprocketStatus || 'IN_TRANSIT';
  const mappedStatus = mapShiprocketStatusToOrderStatus(String(srStatus));
  const now = new Date();

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      shiprocketStatus: String(srStatus).slice(0, 60),
      shiprocketLastSyncedAt: now,
      ...(mappedStatus && mappedStatus !== order.status
        ? {
            status: mappedStatus,
            ...(mappedStatus === 'delivered' ? { deliveredAt: order.deliveredAt || now } : {}),
            ...(mappedStatus === 'returned' ? { returnedAt: order.returnedAt || now } : {}),
          }
        : {}),
    },
  });

  return { order: updated, tracking: trackData };
}

export async function handleShiprocketWebhook(payload: any, headerToken?: string) {
  const cfg = await getShiprocketConfig(false);
  if (cfg.webhookSecret && headerToken !== cfg.webhookSecret) {
    const err: any = new Error('Invalid Shiprocket webhook token');
    err.statusCode = 401;
    throw err;
  }

  const awb = payload?.awb ? String(payload.awb) : null;
  const srOrderId = payload?.order_id ? String(payload.order_id) : null;
  const currentStatus = payload?.current_status ? String(payload.current_status) : null;

  if (!awb && !srOrderId) return { ignored: true };

  const order = await prisma.order.findFirst({
    where: {
      OR: [
        ...(awb ? [{ trackingNumber: awb }] : []),
        ...(srOrderId ? [{ orderNumber: srOrderId }, { shiprocketOrderId: srOrderId }] : []),
      ],
    },
  });
  if (!order) return { ignored: true };

  const mappedStatus = currentStatus ? mapShiprocketStatusToOrderStatus(currentStatus) : null;
  const now = new Date();

  await prisma.order.update({
    where: { id: order.id },
    data: {
      ...(currentStatus ? { shiprocketStatus: currentStatus.slice(0, 60) } : {}),
      shiprocketLastSyncedAt: now,
      ...(mappedStatus && mappedStatus !== order.status
        ? {
            status: mappedStatus,
            ...(mappedStatus === 'delivered' ? { deliveredAt: order.deliveredAt || now } : {}),
            ...(mappedStatus === 'returned' ? { returnedAt: order.returnedAt || now } : {}),
          }
        : {}),
    },
  });

  return { acknowledged: true, orderId: order.id };
}
