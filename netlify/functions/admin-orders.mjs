import { json, orderStore, parseBody, requireAdmin, STATUSES } from './lib.mjs';

export default async request => {
  if (!await requireAdmin(request)) return json(401, { error: 'Owner login required.' });

  if (request.method === 'GET') {
    const store = orderStore();
    const { blobs = [] } = await store.list();
    const orders = [];
    for (const blob of blobs) {
      const order = await store.get(blob.key, { type: 'json' }).catch(() => null);
      if (order) orders.push(order);
    }
    orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return json(200, { orders });
  }

  if (request.method === 'PATCH') {
    const body = await parseBody(request);
    const orderId = String(body?.orderId || '').toUpperCase();
    if (!/^BB-[A-F0-9]{8}$/.test(orderId) || !Object.hasOwn(STATUSES, body?.status)) {
      return json(400, { error: 'Choose a valid order and status.' });
    }
    const store = orderStore();
    const order = await store.get(orderId, { type: 'json' }).catch(() => null);
    if (!order) return json(404, { error: 'Order not found.' });
    order.status = body.status;
    order.updatedAt = new Date().toISOString();
    if (body.status === 'confirmed' && order.payment === 'gcash') order.paymentVerifiedAt = order.updatedAt;
    await store.setJSON(orderId, order);
    return json(200, { ok: true, order: { orderId, status: order.status } });
  }

  return json(405, { error: 'Method not allowed.' }, { Allow: 'GET, PATCH' });
};
