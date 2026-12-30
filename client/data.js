import { project, projectId, names, floors } from './catalog.js'
import { rules, quote } from './pricing.js'
import { apartments } from './plans.js'
export const heights = project.heights
export { names }
export const fromBlock = (b) => ({ B: 'A', V: 'G' })[b] || b
export const data = { admin: false, ai: false, reports: [], stock: [], online: false }
export async function api(url, body) {
  const form = body instanceof FormData
  const options = body
    ? {
        method: 'POST',
        headers: { 'X-KS': '1', ...(form ? {} : { 'Content-Type': 'application/json' }) },
        body: form ? body : JSON.stringify(body),
      }
    : {}
  const r = await fetch('/api/' + url, {
    ...options,
    cache: 'no-store',
    signal: AbortSignal.timeout(form ? 110000 : 70000),
  })
  const j = await r.json()
  if (!r.ok) throw Error(j.error || 'server')
  return j
}
export async function loadState() {
  const result = await api('state?project=' + projectId)
  Object.assign(data, result, { online: true })
  rules.rates = data.rates
}
export const statusWords = (t, s) =>
  ({
    unknown: t('Наличие уточняется', 'Дастрасӣ санҷида мешавад'),
    free: t('Свободна', 'Озод'),
    sold: t('Продана', 'Фурӯхта шуд'),
    reserved: t('Забронирована', 'Банд шудааст'),
  })[s] || ''
export function status(a, floor, demo = false) {
  if (!floor || !a) return 'unknown'
  const row = data.stock.find((r) => r.unit === a.id && r.floor === floor)
  if (row) return row.status
  if (!demo) return 'unknown'
  const i = apartments.indexOf(a)
  return ['free', 'reserved', 'free', 'free', 'sold', 'free', 'unknown'][(i * 3 + floor) % 7]
}
export function matches({
  budget = Infinity,
  upfront = 0,
  monthly = Infinity,
  months = project.months,
  rooms = 0,
  freeOnly = false,
}) {
  const rows = new Map()
  for (const a of apartments) {
    if (a.demo || (rooms && rooms !== a.n)) continue
    for (const f of floors(project, a.b)) {
      const st = status(a, f)
      if (['sold', 'reserved'].includes(st) || (freeOnly && st !== 'free')) continue
      const q = quote(a, upfront, months, f)
      if (!q && (budget !== Infinity || upfront || monthly !== Infinity)) continue
      if (q && (q.total > budget || (upfront && upfront < q.min) || Math.max(q.monthly, q.last) > monthly))
        continue
      const k = a.b + '-' + a.area,
        prev = rows.get(k)
      const rank = (q ? q.total : 1e9) + (st === 'free' ? 0 : 1e8)
      if (!prev || rank < prev.rank) rows.set(k, { a, q, rank, floor: f, st })
    }
  }
  return [...rows.values()].sort((a, b) => a.rank - b.rank)
}
export const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  )
