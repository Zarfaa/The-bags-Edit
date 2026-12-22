// Order submission.
// VITE_ORDERS_API_URL is the deployed Google Apps Script web app (apps-script/Code.gs, see docs/PHASE3_SETUP.md).
// While it is unset, orders are only simulated (nothing is sent anywhere) so checkout can be tested end to end.
const URL = import.meta.env.VITE_ORDERS_API_URL

export function newOrderId() {
  const d = new Date()
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  return `TBE-${ymd}-${Math.floor(1000 + Math.random() * 9000)}`
}

export async function submitOrder(order) {
  if (!URL) {
    await new Promise((r) => setTimeout(r, 700))
    console.info('[orders] VITE_ORDERS_API_URL not set, order was NOT sent:', order)
    return { ok: true, orderId: order.orderId, simulated: true }
  }
  // text/plain avoids a CORS preflight against Apps Script
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'order', ...order }), signal: ctrl.signal })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || data.ok === false) throw new Error(data.error || 'Order could not be sent')
    return { ok: true, orderId: data.orderId || order.orderId }
  } finally {
    clearTimeout(timer)
  }
}
