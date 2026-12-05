import { randomBytes } from 'node:crypto';
import { json, normalizePhone, orderStore, parseBody, publicOrder, validateOrder } from './lib.mjs';

export default async request => {
  if (request.method === 'POST') {
    const checked = validateOrder(await parseBody(request));
    if (checked.error) return json(400, { error: checked.error });
    const orderId = `BB-${randomBytes(4).toString('hex').toUpperCase()}`;
    const timestamp = new Date().toISOString();
    const order = { ...checked.order, orderId, createdAt: timestamp, updatedAt: timestamp };
    try {
      await orderStore().setJSON(orderId, order);
    } catch {
      return json(503, { error: 'Orders are temporarily unavailable. Please try again in a moment.' });
    }
    return json(201, { orderId, total: order.total, status: order.status });
  }

  if (request.method === 'GET') {
    const params = new URL(request.url).searchParams;
    const orderId = String(params.get('id') || '').toUpperCase().trim();
    const phone = normalizePhone(params.get('phone'));
    if (!/^BB-[A-F0-9]{8}$/.test(orderId) || !phone) {
      return json(400, { error: 'Enter your order code and mobile number.' });
    }
    const order = await orderStore().get(orderId, { type: 'json' }).catch(() => null);
    if (!order || normalizePhone(order.phone) !== phone) {
      return json(404, { error: 'No order found with that code and phone number.' });
    }
    return json(200, publicOrder(order));
  }

  return json(405, { error: 'Method not allowed.' }, { Allow: 'GET, POST' });
};
