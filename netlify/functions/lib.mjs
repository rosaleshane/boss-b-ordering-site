import { getStore } from '@netlify/blobs';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const PRICES = Object.freeze({ 1: 215, 2: 299, 3: 399, 4: 499, 5: 599, 6: 699 });
export const STATUSES = Object.freeze({
  received: 'Order received',
  payment_pending: 'Awaiting GCash verification',
  confirmed: 'Confirmed',
  preparing: 'Preparing your order',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled'
});
const STATUS_MESSAGES = Object.freeze({
  received: 'We have received your order and will confirm it shortly.',
  payment_pending: 'Your order is saved. We will verify your GCash payment before dispatch.',
  confirmed: 'Your order is confirmed and queued for preparation.',
  preparing: 'Your order is being prepared for dispatch.',
  shipped: 'Your order is on its way.',
  delivered: 'Your order has been delivered. Salamat!',
  cancelled: 'This order was cancelled. Contact the store owner if you need help.'
});

export const orderStore = () => getStore({ name: 'bossb-orders', consistency: 'strong' });
export const sessionStore = () => getStore({ name: 'bossb-sessions', consistency: 'strong' });
export const json = (statusCode, data, headers = {}) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  body: JSON.stringify(data)
});
export const parseBody = event => {
  try { return JSON.parse(event.body || '{}'); } catch { return null; }
};
export const cleanText = (value, maxLength) => typeof value === 'string'
  ? value.trim().replace(/[<>\u0000-\u001f]/g, '').slice(0, maxLength)
  : '';
export const normalizePhone = value => String(value || '').replace(/[\s()+.-]/g, '');
export const safeEqual = (left, right) => {
  const a = Buffer.from(String(left));
  const b = Buffer.from(String(right));
  return a.length === b.length && timingSafeEqual(a, b);
};
export const newToken = () => randomBytes(32).toString('base64url');
export const sessionHash = token => createHmac('sha256', process.env.SESSION_SECRET || 'unconfigured')
  .update(token).digest('hex');

export function cookieValue(event, name) {
  const cookie = event.headers?.cookie || event.headers?.Cookie || '';
  return cookie.split(';').map(part => part.trim()).find(part => part.startsWith(`${name}=`))?.slice(name.length + 1) || '';
}

export async function requireAdmin(event) {
  if (!process.env.SESSION_SECRET || !process.env.ADMIN_PASSWORD) return false;
  let token;
  try { token = decodeURIComponent(cookieValue(event, 'bossb_admin')); } catch { return false; }
  if (!token) return false;
  const session = await sessionStore().get(sessionHash(token), { type: 'json' }).catch(() => null);
  return Boolean(session && session.expiresAt > Date.now());
}

export function validateOrder(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { error: 'Invalid order details.' };
  const qty = Number(input.bundle);
  if (!Object.hasOwn(PRICES, qty)) return { error: 'Please choose a valid bundle.' };

  const name = cleanText(input.name, 90);
  const phone = normalizePhone(input.phone);
  const street = cleanText(input.street, 150);
  const province = cleanText(input.province, 80);
  const city = cleanText(input.city, 80);
  const barangay = cleanText(input.barangay, 80);
  const zip = cleanText(input.zip, 4);
  if (name.length < 2) return { error: 'Enter your full name.' };
  if (!/^(09\d{9}|639\d{9})$/.test(phone)) return { error: 'Enter a valid Philippine mobile number.' };
  if ([street, province, city, barangay].some(value => value.length < 2) || !/^\d{4}$/.test(zip)) {
    return { error: 'Complete your delivery address and four-digit ZIP code.' };
  }

  const email = cleanText(input.email, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter a valid email address.' };
  if (!['cod', 'gcash'].includes(input.payment)) return { error: 'Choose COD or GCash.' };
  const gcashReference = cleanText(input.gcashReference, 40);
  if (input.payment === 'gcash' && !/^[A-Za-z0-9-]{6,40}$/.test(gcashReference)) {
    return { error: 'Enter a valid GCash reference number.' };
  }

  return {
    order: {
      qty,
      total: PRICES[qty], // Shipping is always free; only the selected bundle is charged.
      name,
      phone,
      email,
      address: { street, province, city, barangay, zip },
      notes: cleanText(input.notes, 300),
      payment: input.payment,
      gcashReference: input.payment === 'gcash' ? gcashReference : '',
      status: input.payment === 'gcash' ? 'payment_pending' : 'received'
    }
  };
}

export function publicOrder(order) {
  return {
    orderId: order.orderId,
    status: order.status,
    statusLabel: STATUSES[order.status] || STATUSES.received,
    publicMessage: STATUS_MESSAGES[order.status] || STATUS_MESSAGES.received,
    total: order.total,
    qty: order.qty,
    createdAt: order.createdAt
  };
}
