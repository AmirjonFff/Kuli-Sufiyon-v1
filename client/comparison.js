import { project, projectId, floors } from './catalog.js'
import { amountAt } from './pricing.js'
import { apartments } from './plans.js'
import { quote } from './pricing.js'
import { drawModel } from './viewer.js'
import { icon } from './icons.js'

// The comparison basket has its own term and never sets the purchase choice
// until the visitor explicitly picks a column. Only layout IDs are stored.
export function createComparison(ui) {
  const { $, t, amt, period, sq, block, side, room, label, pick, state, choose, present } = ui
  const dialog = $('#comparison'),
    select = $('#addToCompare'),
    table = $('#compareTable'),
    slider = $('#compareMonths')
  const key = 'ks-compare-v4-' + projectId,
    levels = {}
  let items = []
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(saved)) items = [...new Set(saved)].map(pick).filter(Boolean).slice(0, 3)
  } catch {}
  const includes = (a) => items.includes(a)
  function rowUnit(el) {
    const base = pick(el.dataset.compare)
    if (state.unit?.area === base.area) return state.unit
    return items.find((a) => a.b === base.b && a.area === base.area) || base
  }
  function sync() {
    const counter = $('#compareCount')
    counter.textContent = items.length
    counter.hidden = !items.length
    document.querySelectorAll('[data-compare]').forEach((el) => {
      const a = rowUnit(el),
        added = includes(a)
      el.setAttribute('aria-pressed', String(added))
      el.title =
        (added
          ? t('Убрать из сравнения', 'Аз муқоиса хориҷ кардан')
          : t('Добавить к сравнению', 'Ба муқоиса илова кардан')) +
        ' · ' +
        label(a)
      el.setAttribute('aria-label', el.title)
      el.innerHTML = icon(added ? 'check' : 'plus')
    })
  }
  function update() {
    try {
      localStorage.setItem(key, JSON.stringify(items.map((a) => a.id)))
    } catch {}
    sync()
    if (dialog.open) render()
  }
  function toggle(a) {
    if (includes(a)) items = items.filter((x) => x !== a)
    else if (items.length < 3) {
      items.push(a)
      levels[a.id] = state.blockId === a.b ? state.floor : null
    } else return open()
    update()
  }
  const col = (name, contents, cl = '') =>
    '<div class="compareLine ' +
    cl +
    '"><div class="compareKey">' +
    name +
    '</div>' +
    contents.map((v) => '<div>' + v + '</div>').join('') +
    '</div>'
  function draw() {
    table.querySelectorAll('canvas').forEach((canvas, i) => drawModel(canvas, items[i]))
  }
  function moneyRows() {
    const term = +slider.value
    $('#compareTerm').textContent = period(term)
    slider.style.setProperty(
      '--v',
      ((term - project.minTerm) / (project.months - project.minTerm)) * 100 + '%'
    )
    if (!items.length) return
    const plans = items.map((a) => quote(a, 0, term, levels[a.id]))
    const cheapest = Math.min(...plans.map((p) => p?.total ?? Infinity))
    const unit = t('сомони', 'сомонӣ')
    const opts = items.map(
      (a) =>
        '<select aria-label="' +
        t('Этаж', 'Ошёна') +
        '" data-level="' +
        a.id +
        '"><option value="">' +
        t('Этаж', 'Ошёна') +
        '</option>' +
        floors(project, a.b)
          .map(
            (f) =>
              '<option value="' +
              f +
              '" ' +
              (levels[a.id] === f ? 'selected' : '') +
              '>' +
              f +
              (amountAt(a, f) ? ' · ' + amt(amountAt(a, f)) + '/м²' : '') +
              '</option>'
          )
          .join('') +
        '</select>'
    )
    let markup =
      col(t('Этаж', 'Ошёна'), opts) +
      col(
        t('Стоимость', 'Нарх') + ' · ' + unit,
        plans.map((p) => (p ? amt(p.total) : t('По запросу', 'Бо дархост'))),
        'priceLine'
      )
    if (plans.some((p) => p && p.total !== cheapest))
      markup += col(
        t('Разница', 'Фарқ'),
        plans.map((p) => (!p || p.total === cheapest ? '—' : '+' + amt(p.total - cheapest))),
        'priceDiff'
      )
    if (plans.some((p) => p?.left)) {
      markup += col(
        t('Первый взнос', 'Пешпардохт'),
        plans.map((p) => (p?.left ? amt(p.first) : '—'))
      )
      markup += col(
        t('В месяц', 'Ҳар моҳ'),
        plans.map((p) => (!p ? '—' : p.left ? amt(p.monthly) : t('Полная оплата', 'Пардохти пурра'))),
        'monthlyLine'
      )
      if (plans.some((p) => p && p.monthly !== p.last))
        markup += col(
          t('Последний платёж', 'Пардохти охирин'),
          plans.map((p) => (p?.left ? amt(p.last) : '—'))
        )
    }
    $('#comparePrices').innerHTML = markup
  }
  table.onchange = (e) => {
    if (e.target.dataset.level) {
      levels[e.target.dataset.level] = +e.target.value || null
      moneyRows()
    }
  }
  function render() {
    const count = items.length,
      canPay = !!items.length
    $('#addChoice').hidden = count >= 3
    $('#compareLimit').hidden = count < 3
    $('#compareTime').hidden = !canPay
    select.innerHTML =
      '<option value="">' +
      t('Добавить квартиру', 'Илова кардани хона') +
      ' · ' +
      count +
      '/3</option>' +
      [...apartments]
        .sort((a, b) => a.b.localeCompare(b.b) || a.area - b.area)
        .filter((a) => !includes(a))
        .map((a) => '<option value="' + a.id + '">' + label(a) + '</option>')
        .join('')
    $('#compareNote').textContent = !count
      ? t(
          'Добавьте две или три квартиры из списка или нажмите «+» рядом с площадью на плане.',
          'Аз рӯйхат ду ё се хонаро илова кунед ё дар паҳлуи масоҳат «+» зер кунед.'
        )
      : (count === 1
          ? t('Добавьте ещё одну квартиру для сравнения. ', 'Барои муқоиса боз як хона илова кунед. ')
          : '') + t('Расчёт при взносе 30% и ставке 0%.', 'Ҳисоб бо пешпардохти 30% ва фоизи 0%.')
    table.style.setProperty('--count', count || 1)
    if (!count) {
      table.replaceChildren()
      return
    }
    const pics = items.map(
      (a) =>
        '<div class="comparePic"><button class="iconBtn" data-remove="' +
        a.id +
        '" aria-label="' +
        t('Убрать', 'Хориҷ кардан') +
        ' · ' +
        label(a) +
        '">' +
        icon('close') +
        '</button><canvas aria-hidden="true"></canvas></div><b class="compareSize">' +
        sq(a) +
        '</b><span class="compareRoom">' +
        room(a) +
        '</span><small>' +
        block(a) +
        ' · ' +
        side(a) +
        (a.demo ? t(' · пример', ' · намуна') : '') +
        '</small>'
    )
    const buttons = items.map(
      (a) =>
        '<button class="btn dark" data-pick="' +
        a.id +
        '" aria-label="' +
        t('Выбрать', 'Интихоб') +
        ' · ' +
        label(a) +
        '">' +
        t('Выбрать', 'Интихоб') +
        '</button>'
    )
    table.innerHTML =
      col(t('Планировка', 'Тарҳ'), pics, 'compareCards') +
      '<div id="comparePrices"></div>' +
      col('', buttons, 'compareButtons')
    moneyRows()
    draw()
  }
  function open() {
    present(dialog)
    render()
    dialog.scrollTop = 0
  }
  $('#compareOpen').onclick = open
  slider.oninput = moneyRows
  select.onchange = () => {
    if (select.value) toggle(pick(select.value))
  }
  $('#choiceList').addEventListener('click', (e) => {
    const el = e.target.closest('[data-compare]')
    if (el) toggle(rowUnit(el))
  })
  table.onclick = (e) => {
    const el = e.target.closest('button')
    if (!el) return
    if (el.dataset.remove) {
      toggle(pick(el.dataset.remove))
      select.focus({ preventScroll: true })
    } else if (el.dataset.pick) {
      const a = pick(el.dataset.pick)
      dialog.close()
      state.deposit = 0
      state.months = +slider.value
      choose(a, { alert: false })
      state.floor = levels[a.id] || null
      ui.updateSelected()
      $('#finance').scrollIntoView({ block: 'start' })
      $('#unit').focus({ preventScroll: true })
    }
  }
  new ResizeObserver(() => {
    if (dialog.open) draw()
  }).observe(table)
  return { sync }
}
