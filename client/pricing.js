import { project, quoteFor, priceAt, floors } from './catalog.js'
export const rules = { months: project.months, rates: {} }
export const amountAt = (a, f) => (f ? priceAt(rules.rates, a.b, f) : null)
export function quote(a, deposit = 0, term = rules.months, floor = null) {
  return quoteFor(project, a, deposit, term, amountAt(a, floor))
}
export const priced = (a) => floors(project, a.b).filter((f) => amountAt(a, f))
export function low(a) {
  return priced(a).sort((f, g) => amountAt(a, f) - amountAt(a, g))[0] || null
}
