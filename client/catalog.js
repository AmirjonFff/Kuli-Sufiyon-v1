import * as railway from './station.js'
import * as circus from './guliston.js'
railway.addExamples()
export const names = { A: 'А', B: 'Б', V: 'В', G: 'Г', D: 'Д', E: 'Е', J: 'Ж' }
export const projects = {
  station: {
    id: 'station',
    name: '9 Вал',
    label: 'Вокзал',
    heights: { A: 22, B: 18, V: 18, G: 22 },
    months: 30,
    minTerm: 1,
    first: 3,
    top: 1,
    center: [38.5571, 68.798],
    ...railway,
  },
  guliston: {
    id: 'guliston',
    name: 'Гулистон',
    label: 'Гулистон',
    heights: { D: 16, E: 18, J: 18 },
    months: 36,
    minTerm: 24,
    first: 3,
    top: 0,
    center: [38.5535, 68.7641],
    ...circus,
  },
}
export const projectId =
  typeof location !== 'undefined' && new URLSearchParams(location.search).get('project') === 'guliston'
    ? 'guliston'
    : 'station'
export const project = projects[projectId],
  gul = projectId === 'guliston'
export const floors = (p, b) =>
  Array.from({ length: p.heights[b] - p.first - p.top + 1 }, (_, i) => i + p.first)
export const priceAt = (rates, b, floor) => rates[b + '_' + floor] || null
export function quoteFor(p, unit, requested, term, rate) {
  if (!rate) return null
  const total = Math.round(unit.area * rate)
  const min = Math.ceil((total * 3) / 10)
  const first = Math.min(total, Math.max(min, Math.round(Number(requested) || 0)))
  const left = total - first
  const months = left ? Math.min(p.months, Math.max(p.minTerm, Math.round(Number(term) || p.months))) : 0
  const target = months ? Math.round((left * 100) / months) : 0
  // A small balance must not turn the final instalment negative after rounding.
  const regular = months > 1 ? Math.min(target, Math.floor((left * 100 - 1) / (months - 1))) : target
  const last = months ? left * 100 - regular * (months - 1) : 0
  return {
    total,
    min,
    first,
    left,
    months,
    monthly: regular / 100,
    last: last / 100,
    rate,
  }
}
export const stages = ['new', 'contact', 'visit', 'hold', 'won', 'lost']
export const statuses = ['unknown', 'free', 'reserved', 'sold']
export const sections = [
  'home',
  'estate',
  'plans',
  'project',
  'finder',
  'finance',
  'outlook',
  'neighborhood',
  'progress',
  'gallery',
  'contacts',
]
export function warmth(stats) {
  const score =
    (stats?.seconds >= 90 ? 1 : 0) +
    (stats?.seconds >= 240 ? 1 : 0) +
    (stats?.picks ? 1 : 0) +
    (stats?.sections?.includes('finance') ? 1 : 0) +
    (stats?.sections?.includes('plans') ? 1 : 0) +
    (stats?.offers ? 2 : 0)
  return !stats ? 'unknown' : score >= 5 ? 'hot' : score >= 2 ? 'warm' : 'cold'
}
