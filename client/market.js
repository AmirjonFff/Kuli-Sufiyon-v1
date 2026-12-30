import { project, gul, floors, priceAt } from './catalog.js'
import { track } from './activity.js'
import { data, status, statusWords, heights, matches } from './data.js'
import { rules } from './pricing.js'
import { downloadOffer } from './offer.js'
import { drawModel } from './viewer.js'

export function market({
  $,
  all,
  state,
  choose,
  changeView,
  updateSelected,
  sq,
  t,
  room,
  side,
  block,
  amt,
  cash,
  bill,
  pick,
  period,
}) {
  const floorTitle = (n) => (n ? t('Этаж ', 'Ошёнаи ') + n : t('Выберите этаж', 'Ошёнаро интихоб кунед'))
  const preview = (b) => b === 'B' || b === 'V'
  const form = $('#finderForm')
  const levelOptions = (b) =>
    '<option value="">' +
    floorTitle(null) +
    '</option>' +
    floors(project, b)
      .map((f) => {
        const rate = priceAt(rules.rates, b, f)
        return (
          '<option value="' +
          f +
          '">' +
          floorTitle(f) +
          ' · ' +
          (rate ? cash(rate) + '/м²' : t('Цена по запросу', 'Нарх бо дархост')) +
          '</option>'
        )
      })
      .join('')
  function stock() {
    const { blockId: b, unit: a, floor, example } = state
    const fake = preview(b)
    const disabled = a && (a.demo || ['sold', 'reserved'].includes(status(a, floor, example)))
    for (const btn of all('#finance [data-openchat=lead]')) btn.hidden = !!disabled || !floor
    if (disabled) $('#notice').hidden = true
    $('#askPrice h3').textContent = !floor
      ? floorTitle(null)
      : disabled && !a.demo
        ? statusWords(t, status(a, floor, example))
        : t('Цена по запросу', 'Нарх бо дархост')
    $('#askPrice p').textContent = !floor
      ? t(
          'Укажите этаж, чтобы проверить наличие и цену.',
          'Барои санҷидани нарх ва дастрасӣ ошёнаро интихоб кунед.'
        )
      : disabled
        ? t('Выберите другую квартиру или этаж.', 'Хонаи дигар ё ошёнаи дигарро интихоб кунед.')
        : t('Уточните стоимость этой квартиры у менеджера.', 'Нархи ин хонаро аз менеҷер пурсед.')
    $('#stockNote').textContent = [
      fake
        ? t(
            'Блок ' + (b === 'B' ? 'Б' : 'В') + ' показан для примера. Точный план ещё не предоставлен.',
            'Тарҳи ин блок намунавӣ аст. Нақшаи дақиқ ҳоло дастрас нест.'
          )
        : '',
      example
        ? t(
            'Цвета без подтверждённых данных показаны для примера.',
            'Рангҳо бе маълумоти тасдиқшуда намунавӣ мебошанд.'
          )
        : floor
          ? t(
              'Типовая планировка. Цветные статусы обновляет отдел продаж.',
              'Тарҳи намунавӣ. Ҳолатҳоро шуъбаи фурӯш нав мекунад.'
            )
          : t('Выберите этаж, чтобы проверить наличие.', 'Барои дидани ҳолати хонаҳо ошёнаро интихоб кунед.'),
    ]
      .filter(Boolean)
      .join(' ')
    $('#showDemo').checked = !!example
    $('#floorTitle').textContent = floorTitle(floor)
    $('#pdf').hidden = fake
    $('#legend').innerHTML = ['free', 'reserved', 'sold', 'unknown']
      .map((s) => '<span><i class="swatch ' + s + '"></i>' + statusWords(t, s) + '</span>')
      .join('')
    for (const select of [$('#stockFloor'), $('#calcFloor')]) {
      select.innerHTML = levelOptions(b)
      select.value = floor || ''
    }
    $('#levelCalc').hidden = !a
    if (a) {
      $('#calcAvailability').textContent = a.demo
        ? t('Пример планировки. Продажи не подтверждены.', 'Тарҳи намунавӣ. Фурӯш тасдиқ нашудааст.')
        : statusWords(t, status(a, floor, example))
      $('#pickedLabel').textContent = block(a) + ' · ' + room(a) + (floor ? ' · ' + floorTitle(floor) : '')
    }
    for (const el of all('[data-apt]')) {
      const u = pick(el.dataset.apt),
        s = status(u, floor, example)
      el.dataset.status = s
      el.setAttribute(
        'aria-label',
        [block(u), room(u), sq(u), side(u), floor ? statusWords(t, s) : ''].filter(Boolean).join(' · ')
      )
    }
    const rate = priceAt(rules.rates, b, floor)
    $('#saleTerms').textContent =
      (rate
        ? cash(rate) + '/м². '
        : t('Цена зависит от корпуса и этажа. ', 'Нарх аз бино ва ошёна вобаста аст. ')) +
      t(
        'Рассрочка 0% ' +
          (gul ? 'на 24–36' : 'до 30') +
          ' месяцев. Первый взнос рассчитывается автоматически и составляет от 30% стоимости квартиры.',
        'Насияи бефоиз ' +
          (gul ? 'ба 24–36' : 'то 30') +
          ' моҳ. Пешпардохт худкор ҳисоб мешавад ва аз 30%-и нархи хона оғоз меёбад.'
      )
  }
  function openFloor(b, n) {
    state.floor = n
    state.example = false
    state.unit = null
    state.deposit = 0
    state.months = project.months
    state.blockId = b
    changeView(b, 0)
  }
  $('#showDemo').onchange = (e) => {
    state.example = e.target.checked
    if (state.example && !state.floor) state.floor = project.first
    updateSelected()
  }
  for (const el of [$('#stockFloor'), $('#calcFloor')])
    el.onchange = (e) => {
      state.floor = +e.target.value || null
      state.deposit = 0
      if (!state.floor) state.example = false
      updateSelected()
    }
  function find() {
    const n = (k) => form.elements.namedItem(k).value
    const months = +n('months'),
      upfront = +n('upfront'),
      rows = matches({
        budget: n('budget') === '' ? Infinity : +n('budget'),
        upfront,
        monthly: n('monthly') === '' ? Infinity : +n('monthly'),
        months,
        rooms: +n('rooms'),
        freeOnly: form.elements.freeOnly.checked,
      })
    const results = rows.filter((r) => n('upfront') === '' || (r.q && upfront >= r.q.min))
    $('#matches').innerHTML = results.length
      ? '<p>' + t('Подходящих планировок', 'Тарҳҳои мувофиқ') + ' · ' + results.length + '</p>'
      : '<p>' +
        t(
          'Подходящих вариантов нет. По бюджету доступны только этажи с ценой. Уберите ограничения или уточните условия у менеджера.',
          'Варианти мувофиқ ёфт нашуд. Бо буҷа танҳо ошёнаҳои нархдор дастрасанд. Маҳдудиятҳоро бардоред ё ба менеҷер муроҷиат кунед.'
        ) +
        '</p>'
    for (const { a: apt, q, floor, st } of results) {
      const b = document.createElement('button')
      b.className = 'matchRow'
      const price = q ? cash(q.total) : t('Цена по запросу', 'Нарх бо дархост')
      const monthly = !q
        ? ''
        : q.left
          ? amt(q.monthly) + t(' в месяц', ' дар як моҳ')
          : t('Полная оплата', 'Пардохти пурра')
      b.innerHTML =
        '<span><strong>' +
        block(apt) +
        ' · ' +
        sq(apt) +
        '</strong><small>' +
        room(apt) +
        ' · ' +
        floorTitle(floor) +
        ' · ' +
        statusWords(t, st) +
        '</small></span><span>' +
        price +
        '<small>' +
        (q?.left ? t('Взнос ', 'Пешпардохт ') + amt(q.first) : '') +
        '</small></span><b>' +
        monthly +
        '</b><span class="chooseMatch">' +
        t('Выбрать', 'Интихоб') +
        '</span>'
      b.onclick = () => {
        state.example = false
        state.months = months
        choose(apt, { alert: false })
        state.floor = floor
        state.deposit = q?.first || 0
        updateSelected()
        $('#finance').scrollIntoView()
      }
      $('#matches').append(b)
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    find()
  }
  form.onreset = () => $('#matches').replaceChildren()
  form.oninput = () => $('#matches').replaceChildren()
  $('#offer').onclick = async () => {
    const a = state.unit
    if (!a || !bill()) return
    const model = document.createElement('canvas')
    $('#offerError').textContent = ''
    $('#offer').disabled = true
    try {
      model.style.cssText = 'position:fixed;left:-2000px;top:0;width:760px;height:620px;pointer-events:none'
      document.body.append(model)
      drawModel(model, a)
      await downloadOffer({
        unit: a,
        model,
        lang: state.lang,
        quote: bill(),
        rate: bill().rate,
        floor: state.floor,
        availability: statusWords(t, status(a, state.floor)),
        demo: !!a.demo || !!state.example,
        buildLabel: block(a),
        roomLabel: room(a),
        sideLabel: side(a),
        photo: $('.slides img'),
      })
      track('offer')
    } catch {
      $('#offerError').textContent = t(
        'Не удалось собрать PDF. Повторите попытку.',
        'PDF омода нашуд. Дубора кӯшиш кунед.'
      )
    } finally {
      model.remove()
      $('#offer').disabled = false
    }
  }
  return {
    stock,
    openFloor,
    refresh() {
      if ($('#matches').children.length) find()
    },
  }
}
