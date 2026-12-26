// First-party visitor and abandoned-cart tracking, saved to the store's own Google Sheet (apps-script/Code.gs).
// Runs only on the live site. Open the site once with ?notrack=1 to stop counting your own device.
const URL = import.meta.env.VITE_ORDERS_API_URL
const LIVE_HOSTS = ['thebagsedit.shop', 'www.thebagsedit.shop', 'the-bags-edit.vercel.app']

const read = (k) => { try { return localStorage.getItem(k) } catch { return null } }
const write = (k, v) => { try { localStorage.setItem(k, v) } catch { /* private mode */ } }

export function visitorId() {
  let id = read('tbe-visitor')
  if (!id) {
    id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
    write('tbe-visitor', id)
  }
  return id
}

/** True on the owner's own devices (opened once with ?notrack=1). Also switches off the Meta Pixel and Google Analytics. */
export function excluded() {
  if (typeof window === 'undefined') return false
  const q = new URLSearchParams(window.location.search)
  if (q.has('notrack')) write('tbe-notrack', q.get('notrack') === '0' ? '' : '1')
  return !!read('tbe-notrack')
}

function enabled() {
  if (!URL || typeof window === 'undefined') return false
  return !excluded() && LIVE_HOSTS.includes(window.location.hostname) && !navigator.webdriver
}

// Where this visit came from, remembered for the browser session
function source() {
  try {
    let s = sessionStorage.getItem('tbe-source')
    if (!s) {
      const q = new URLSearchParams(window.location.search)
      const ref = document.referrer ? new window.URL(document.referrer).hostname : ''
      s = q.get('utm_source') || (q.get('fbclid') ? 'Facebook / Instagram link' : ref && !LIVE_HOSTS.includes(ref) ? ref : 'Direct')
      sessionStorage.setItem('tbe-source', s)
    }
    return s
  } catch { return 'Direct' }
}

export function track(event, data = {}) {
  if (!enabled()) return
  const body = JSON.stringify({ action: 'track', event, visitorId: visitorId(), source: source(), device: window.matchMedia('(max-width: 768px)').matches ? 'Mobile' : 'Desktop', page: window.location.pathname, ...data })
  // fire and forget: tracking must never slow down or break the shop
  fetch(URL, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body }).catch(() => {})
}
