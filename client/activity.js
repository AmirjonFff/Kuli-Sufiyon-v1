// Per-page deltas. No cookie, browser identifier, referrer, client contact or lead key.
import { sections, projectId } from './catalog.js'
const source = new URLSearchParams(location.search).get('utm_source')?.toLowerCase()
const seen = new Set()
let counters = {},
  last = Date.now(),
  remainder = 0
function tick() {
  const now = Date.now()
  remainder += Math.max(0, Math.min(now - last, 25000))
  last = now
  counters.seconds = (counters.seconds || 0) + Math.floor(remainder / 1000)
  remainder %= 1000
}
function watch() {
  if (document.hidden) return
  for (const id of sections) {
    const el = document.getElementById(id)
    if (!el || seen.has(id)) continue
    const r = el.getBoundingClientRect()
    if (Math.min(innerHeight, r.bottom) - Math.max(0, r.top) > Math.min(r.height, innerHeight) * 0.35) {
      seen.add(id)
      counters[id] = 1
    }
  }
}
function flush() {
  if (!Object.values(counters).some(Boolean)) return
  const body = JSON.stringify({ project: projectId, counters })
  counters = {}
  fetch('/api/count', {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json', 'X-KS': '1' },
    body,
    keepalive: true,
  }).catch(() => {})
}
export function track(k) {
  const key = { pick: 'picks', tour: 'tours', offer: 'offers' }[k]
  if (key) counters[key] = (counters[key] || 0) + 1
}
export function analytics() {
  counters.visits = 1
  if (source === 'instagram' || source === 'tiktok') counters['from_' + source] = 1
  watch()
  flush()
  document.addEventListener('click', (e) => {
    const network = e.target.closest?.('a[data-social]')?.dataset.social
    if (e.defaultPrevented || !['instagram', 'tiktok'].includes(network)) return
    counters[network] = 1
    flush()
  })
  setInterval(watch, 1000)
  setInterval(() => {
    if (!document.hidden) {
      tick()
      flush()
    }
  }, 15000)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      tick()
      flush()
    } else {
      last = Date.now()
      watch()
    }
  })
  window.addEventListener('pagehide', () => {
    if (!document.hidden) tick()
    flush()
  })
}
