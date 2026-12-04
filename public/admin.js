const loginPanel = document.querySelector('#loginPanel');
const dashboard = document.querySelector('#dashboard');
const STATUSES = {
  received: 'Order received', payment_pending: 'Awaiting GCash verification', confirmed: 'Confirmed',
  preparing: 'Preparing your order', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled'
};
const peso = amount => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 }).format(amount);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));

async function loadOrders() {
  const response = await fetch('/.netlify/functions/admin-orders');
  if (response.status === 401) { dashboard.hidden = true; loginPanel.hidden = false; return; }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Unable to load orders.');
  loginPanel.hidden = true;
  dashboard.hidden = false;
  document.querySelector('#emptyState').hidden = data.orders.length > 0;
  document.querySelector('#orderCounts').textContent = `${data.orders.length} total order${data.orders.length === 1 ? '' : 's'}`;
  document.querySelector('#ordersBody').innerHTML = data.orders.map(order => `<tr>
    <td><b>${esc(order.orderId)}</b><br><small>${new Date(order.createdAt).toLocaleString()}</small></td>
    <td><b>${esc(order.name)}</b><br>${esc(order.phone)}${order.email ? `<br>${esc(order.email)}` : ''}<br><small>${esc(order.address.street)}, ${esc(order.address.barangay)}, ${esc(order.address.city)}, ${esc(order.address.province)} ${esc(order.address.zip)}</small>${order.notes ? `<br><small>Note: ${esc(order.notes)}</small>` : ''}</td>
    <td>${order.qty} bottle${order.qty === 1 ? '' : 's'}<br><small>${order.payment === 'gcash' ? `GCash · Ref ${esc(order.gcashReference)}` : 'Cash on Delivery'}</small></td>
    <td><b>${peso(order.total)}</b><br><small>Shipping: FREE</small></td>
    <td><select class="status-select" data-order="${esc(order.orderId)}">${Object.entries(STATUSES).map(([value, label]) => `<option value="${value}" ${order.status === value ? 'selected' : ''}>${label}</option>`).join('')}</select><small class="status-saved" data-saved="${esc(order.orderId)}"></small></td>
  </tr>`).join('');
}

document.querySelector('#loginForm').addEventListener('submit', async event => {
  event.preventDefault();
  const message = document.querySelector('#loginMessage');
  message.textContent = 'Signing in…';
  const credentials = Object.fromEntries(new FormData(event.currentTarget));
  try {
    const response = await fetch('/.netlify/functions/admin-login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(credentials) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Unable to sign in.');
    await loadOrders();
  } catch (error) { message.textContent = error.message; }
});

document.querySelector('#ordersBody').addEventListener('change', async event => {
  if (!event.target.matches('[data-order]')) return;
  const select = event.target;
  const saved = document.querySelector(`[data-saved="${select.dataset.order}"]`);
  saved.textContent = 'Saving…';
  try {
    const response = await fetch('/.netlify/functions/admin-orders', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId: select.dataset.order, status: select.value }) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Unable to update status.');
    saved.textContent = 'Saved';
  } catch (error) { saved.textContent = error.message; }
});

document.querySelector('#refresh').addEventListener('click', () => loadOrders().catch(error => alert(error.message)));
document.querySelector('#logout').addEventListener('click', async () => {
  await fetch('/.netlify/functions/admin-logout', { method: 'POST' });
  dashboard.hidden = true;
  loginPanel.hidden = false;
});
loadOrders().catch(() => {});
