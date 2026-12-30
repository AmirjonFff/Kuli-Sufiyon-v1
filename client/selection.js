import { project } from './catalog.js'
// The visible drawing and room filter do not imply that a visitor chose a flat.
export function initialSelection() {
  return { blockId: Object.keys(project.heights)[0], unit: null, filter: 0, deposit: 0, months: project.months }
}

export function chooseUnit(state, unit) {
  if (state.unit?.id !== unit?.id) state.deposit = 0
  state.unit = unit
  if (!unit) {
    state.deposit = 0
    state.months = project.months
    return
  }
  state.blockId = unit.b
  if (unit.n !== state.filter) state.filter = 0
}

export function browse(state, blockId, filter) {
  state.blockId = blockId
  state.filter = filter
  if (state.unit && (state.unit.b !== blockId || (filter && filter !== state.unit.n))) chooseUnit(state, null)
}
