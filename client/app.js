import { explore } from './explore.js'
import { market } from './market.js'
import { project, gul } from './catalog.js'
import { setupProject } from './project.js'
import { analytics, track } from './activity.js'
import { mountPhases } from './phases.js'
import { fromBlock, loadState, data } from './data.js'

import { createComparison } from './comparison.js'
import { initialSelection, chooseUnit, browse } from './selection.js'
import { icon } from './icons.js'
import { apartments, layouts, sheets } from './plans.js'
import { drawModel, Viewer } from './viewer.js'
import { quote, rules } from './pricing.js'
import { createAssistant } from './assistant.js'
const $ = (s) => document.querySelector(s),
  all = (s) => Array.from(document.querySelectorAll(s))
const motion = matchMedia('(prefers-reduced-motion: reduce)')
setupProject()
analytics()
const state = { lang: 'ru', floor: null, example: false, ...initialSelection() }
try {
  if (localStorage.getItem('ks-language') === 'tg') state.lang = 'tg'
} catch {}
const t = (ru, tg) => (state.lang === 'ru' ? ru : tg)
const sq = (a) => String(a.area).replace('.', ',') + ' м²'
const amt = (x) => x.toLocaleString('ru-RU', { maximumFractionDigits: 2 }).replaceAll('\u00a0', ' ')
const cash = (x) => amt(x) + ' ' + t('сомони', 'сомонӣ')
const room = (a) => a.n + t('-комнатная', '-ҳуҷрагӣ')
const block = (a) => t('Блок ', 'Блоки ') + sheets[a.b][2]
const side = (a) =>
  a.pos ? t('поз. ', 'ҷойи ') + a.pos : a.flip ? t('справа', 'аз рост') : t('слева', 'аз чап')
const label = (a) =>
  block(a) + ' · ' + room(a) + ' · ' + sq(a) + ' · ' + side(a) + (a.demo ? t(' · пример', ' · намуна') : '')
const bill = () => (state.unit ? quote(state.unit, state.deposit, state.months, state.floor) : null)
const period = (n) =>
  n +
  ' ' +
  t(
    n % 10 === 1 && n !== 11
      ? 'месяц'
      : n % 10 >= 2 && n % 10 <= 4 && Math.floor(n / 10) !== 1
        ? 'месяца'
        : 'месяцев',
    'моҳ'
  )
const pick = (id) => apartments.find((a) => a.id === id)
function pressed(el, val) {
  el.classList.toggle('on', val)
  el.setAttribute('aria-pressed', val)
}
all('[data-i]').forEach((el) => (el.innerHTML = icon(el.dataset.i)))
function translate() {
  document.documentElement.lang = state.lang
  document.title = gul
    ? t('Гулистон · Кули Суфиён · Душанбе', 'Гулистон · Кули Суфиён · Душанбе')
    : t('Кули Суфиён — квартиры у вокзала в Душанбе', 'Кули Суфиён — хонаҳо дар назди вокзали Душанбе')
  all('[data-l]').forEach((el) => (el.textContent = t(...el.dataset.l.split('|'))))
  all('[data-a]').forEach((el) => {
    el.title = t(...el.dataset.a.split('|'))
    el.setAttribute('aria-label', el.title)
  })
  all('[data-p]').forEach((el) => {
    el.placeholder = t(...el.dataset.p.split('|'))
    el.setAttribute('aria-label', el.placeholder)
  })
  all('[data-lang]').forEach((el) => pressed(el, el.dataset.lang === state.lang))
  $('#notice').hidden = true
  menu(false)
  gallery()
  renderPlans()
  estate.translate()
  phases.translate()
  sales.refresh()
}
function menu(isOpen) {
  $('#header').classList.toggle('open', isOpen)
  $('#menu').setAttribute('aria-expanded', isOpen)
  $('#menu i').innerHTML = icon(isOpen ? 'close' : 'menu')
}
all('[data-lang]').forEach(
  (el) =>
    (el.onclick = () => {
      state.lang = el.dataset.lang
      try {
        localStorage.setItem('ks-language', state.lang)
      } catch {}
      translate()
      bot.clear()
    })
)
$('#menu').onclick = () => menu(!$('#header').classList.contains('open'))
document.addEventListener('click', (e) => {
  if ($('#header').classList.contains('open') && !e.composedPath().includes($('#menu'))) menu(false)
})
function header() {
  const scroll = scrollY
  document.body.classList.toggle('belowHero', scroll > $('#home').offsetHeight * 0.68)
  $('#header').classList.toggle('scrolled', scroll > 40)
  let active = ''
  all('main>section,footer').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight * 0.37) active = '#' + el.id
  })
  if (scroll + innerHeight >= document.body.scrollHeight - 2) active = '#contacts'
  all('#nav a').forEach((a) => a.classList.toggle('active', a.hash === active))
}
window.addEventListener('resize', header)
window.addEventListener('scroll', header, { passive: true })
const observer = new IntersectionObserver(
  (items) =>
    items.forEach((o) => {
      if (o.isIntersecting) {
        o.target.classList.remove('wait')
        observer.unobserve(o.target)
      }
    }),
  { rootMargin: '80px' }
)
if (!motion.matches)
  all('.reveal').forEach((el) => {
    el.classList.add('wait')
    observer.observe(el)
  })
let index = 0,
  pic = 0,
  nt
const slides = all('.slides img')
function shift(d) {
  index = (index + d + slides.length) % slides.length
  slides.forEach((el, i) => el.classList.toggle('current', i === index))
  $('#slideNo').textContent = String(index + 1).padStart(2, '0')
  $('.track b').style.width = (100 * (index + 1)) / slides.length + '%'
}
all('[data-slide]').forEach((b) => (b.onclick = () => shift(+b.dataset.slide)))
function swipe(el, fn) {
  let start
  el.addEventListener(
    'touchstart',
    (e) => {
      start = e.touches[0]
    },
    { passive: true }
  )
  el.addEventListener(
    'touchend',
    (e) => {
      if (!start) return
      const dx = e.changedTouches[0].clientX - start.clientX,
        dy = e.changedTouches[0].clientY - start.clientY
      if (Math.abs(dx) > 62 && Math.abs(dy) < Math.abs(dx) * 0.6) fn(dx < 0 ? 1 : -1)
      start = null
    },
    { passive: true }
  )
}
swipe($('#home'), shift)
const files = gul ? ['g08', 'g16', 'g13', 'g19', 'g-hero'] : ['17', '21', '10', '26', 'evening']
function caption(i) {
  if (gul)
    return i === 4
      ? t('Концепция фасада', 'Намунаи намо')
      : t('Гулистон · проект ', 'Гулистон · лоиҳа ') + (i + 1)
  return [
    t('Вид с высоты', 'Намуд аз боло'),
    t('Вечер во дворе', 'Ҳавлӣ бегоҳӣ'),
    t('Архитектура комплекса', 'Меъмории маҷмаа'),
    t('Общий вид', 'Намуди умумӣ'),
    t('Вечерний фасад · концепция', 'Намои бино бегоҳӣ · намуна'),
  ][i]
}
function gallery() {
  $('#images').innerHTML = files
    .slice(0, 4)
    .map(
      (src, i) =>
        '<button data-image="' +
        i +
        '"><img loading="lazy" src="assets/' +
        src +
        '.webp" alt="' +
        caption(i) +
        '"><i>' +
        icon('expand') +
        '</i></button>'
    )
    .join('')
}
function showPic(i) {
  pic = (i + files.length) % files.length
  $('#fullPhoto').innerHTML = '<img src="assets/' + files[pic] + '.webp" alt="' + caption(pic) + '">'
  present($('#lightbox'))
}
swipe($('#lightbox'), (d) => showPic(pic + d))
$('#images').onclick = (e) => {
  const item = e.target.closest('[data-image]')
  if (item) showPic(+item.dataset.image)
}
all('[data-photo]').forEach((el) => (el.onclick = () => showPic(pic + +el.dataset.photo)))
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') menu(false)
  if ($('#lightbox').open && ['ArrowRight', 'ArrowLeft'].includes(e.key))
    showPic(pic + (e.key === 'ArrowRight' ? 1 : -1))
})
function present(el) {
  if (!el.open) {
    dismiss()
    el.showModal()
  }
}
function dismiss() {
  hideHover()
  $('#notice').hidden = true
  all('dialog[open]').forEach((dialog) => dialog.close())
}
all('dialog').forEach(
  (el) =>
    (el.onclick = (e) => {
      if (e.target === el) {
        const r = el.getBoundingClientRect()
        if (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom ||
          el.id === 'lightbox'
        )
          el.close()
      }
    })
)
all('[data-close]').forEach((el) => (el.onclick = () => el.closest('dialog').close()))
const grey = (a) => state.filter && a.n !== state.filter
function renderMap(target) {
  target.dataset.plan = state.blockId
  const blockId = state.blockId,
    [w, h] = sheets[blockId]
  const html = apartments
    .filter((a) => a.b === blockId)
    .map((a) => {
      const text = sq(a).split(' ')[0],
        bw = text.length > 4 ? 74 : 62
      return (
        '<g tabindex="0" role="button" aria-label="' +
        label(a) +
        '" data-apt="' +
        a.id +
        '"><polygon class="areaFill" points="' +
        a.pts.join(' ') +
        '"/><rect x="' +
        (a.x - bw / 2) +
        '" y="' +
        (a.y - 18) +
        '" width="' +
        bw +
        '" height="36" rx="11"/><text x="' +
        a.x +
        '" y="' +
        (a.y + 7) +
        '">' +
        text +
        '</text></g>'
      )
    })
    .join('')
  target.innerHTML =
    '<svg class="drawing" viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '" aria-label="' +
    block({ b: blockId }) +
    '"><image href="assets/map' +
    fromBlock(blockId) +
    '.png" width="' +
    w +
    '" height="' +
    h +
    '"/>' +
    html +
    '</svg>'
}
function renderPlans() {
  const { blockId } = state
  all('[data-block]').forEach((el) => pressed(el, el.dataset.block === blockId))
  $('#filters').innerHTML = [0, 1, 2, 3]
    .map(
      (n) =>
        '<button data-filter="' +
        n +
        '" aria-pressed="' +
        (n === state.filter) +
        '" class="' +
        (n === state.filter ? 'on' : '') +
        '">' +
        (n || t('Все', 'Ҳама')) +
        '</button>'
    )
    .join('')
  const visible = layouts.filter((o) => o.b === blockId && !grey(o))
  $('#choiceList').innerHTML = visible
    .map(
      (o) =>
        '<div class="choicePair"><button class="flatRow" data-choice="' +
        o.id +
        '"><span>' +
        room(o) +
        '</span><span class="area">' +
        sq(o) +
        '</span></button><button type="button" class="compareToggle" data-compare="' +
        o.id +
        '"></button></div>'
    )
    .join('')
  $('#unit').innerHTML =
    '<option value="">' +
    t('Выберите квартиру', 'Хона интихоб кунед') +
    '</option>' +
    apartments.map((o) => '<option value="' + o.id + '">' + label(o) + '</option>').join('')
  $('#pdf').href = gul
    ? 'assets/guliston.pdf#page=' + { D: 2, E: 3, J: 4 }[blockId]
    : 'assets/block-' + fromBlock(blockId) + '.pdf'
  $('#bigPlan').replaceChildren()
  renderMap($('#floor'))
  updateSelected()
}
function updateSelected() {
  const a = state.unit
  all('[data-choice]').forEach((el) => pressed(el, pick(el.dataset.choice).area === a?.area))
  all('[data-apt]').forEach((el) => {
    const u = pick(el.dataset.apt)
    pressed(el, u.id === a?.id)
    el.classList.toggle('off', !!grey(u))
  })
  $('#pickHelp').hidden = !!a
  for (const el of all('#pickInfo, #clearUnit, #clearCalc, .selection, .mapTour')) el.hidden = !a
  $('#unit').value = a?.id || ''
  $('#which').textContent = a ? block(a) + ' · ' + sq(a) + ' · ' + side(a) : ''
  $('#pickedLabel').textContent = a ? block(a) + ' · ' + room(a) : ''
  $('#pickedArea').textContent = a ? sq(a) : ''
  $('#pickedPrice').textContent = a
    ? bill()
      ? cash(bill().total)
      : t('Цена по запросу', 'Нарх бо дархост')
    : ''
  if (a) drawModel($('#mini'), a)
  sales.stock()
  comparison.sync()
  refreshCalc()
}
function choose(unit, { alert = true } = {}) {
  const { blockId, filter } = state
  if (!unit || unit.b !== blockId) {
    state.floor = null
    state.example = false
  }
  chooseUnit(state, unit)
  if (unit) track('pick')
  hideHover()
  if (state.blockId !== blockId || state.filter !== filter) renderPlans()
  else updateSelected()
  if (unit && alert && !$('#finance [data-openchat=lead]').hidden && !document.querySelector('dialog[open]'))
    notice()
  else $('#notice').hidden = true
}
function changeView(blockId, filter) {
  if (state.blockId !== blockId) {
    state.floor = null
    state.example = false
  }
  browse(state, blockId, filter)
  hideHover()
  $('#notice').hidden = true
  renderPlans()
}
$('#clearUnit').onclick = () => {
  choose(null)
  $('#choiceList button')?.focus({ preventScroll: true })
}
$('#clearCalc').onclick = () => {
  choose(null)
  $('#unit').focus({ preventScroll: true })
}
function notice() {
  const el = $('#notice'),
    q = bill()
  el.innerHTML = !q
    ? sq(state.unit) + ' · ' + t('Запросить цену', 'Дархости нарх')
    : sq(state.unit) +
      ' · ' +
      cash(q.total) +
      '<strong>' +
      (q.left ? cash(q.monthly) + t(' в месяц', ' дар як моҳ') : t('Полная оплата', 'Пардохти пурра')) +
      '</strong>'
  el.hidden = false
  clearTimeout(nt)
  nt = setTimeout(() => (el.hidden = true), 5200)
}
all('[data-block]').forEach(
  (el) =>
    (el.onclick = () => {
      const b = el.dataset.block
      if (b !== state.blockId) changeView(b, state.filter)
    })
)
$('#filters').onclick = (e) => {
  const value = e.target.closest('button')?.dataset.filter
  if (value == null) return
  const n = +value
  if (n !== state.filter) changeView(state.blockId, n)
}
const hover = $('#hoverCard')
function hideHover() {
  hover.hidden = true
  all('.drawing g.hover,.flatRow.hover').forEach((el) => el.classList.remove('hover'))
}
function positionHover(e) {
  let x = e.clientX + 24,
    y = e.clientY - 116
  if (e.target.closest('[data-choice]')) {
    const floor = $('#floor').getBoundingClientRect()
    const item = option(e.target.closest('[data-choice]'))
    x = item.flip ? floor.left : floor.right - hover.offsetWidth
  }
  if (x + hover.offsetWidth > innerWidth - 12) x = e.clientX - hover.offsetWidth - 24
  hover.style.left = Math.max(8, x) + 'px'
  hover.style.top = Math.max(10, Math.min(innerHeight - hover.offsetHeight - 10, y)) + 'px'
}
function option(el) {
  const a = pick(el.dataset.apt || el.dataset.choice)
  return el.dataset.choice && a.area === state.unit?.area ? state.unit : a
}
for (const area of ['#choiceList', '#floor', '#bigPlan']) {
  const host = $(area),
    nearest = (e) => e.target.closest('[data-choice],[data-apt]')
  host.onpointerover = (e) => {
    const hit = nearest(e)
    if (
      !hit ||
      matchMedia('(max-width:840px)').matches ||
      e.pointerType !== 'mouse' ||
      hit.contains(e.relatedTarget) ||
      area === '#bigPlan'
    )
      return
    hideHover()
    const a = option(hit)
    all('[data-apt="' + a.id + '"],[data-choice]').forEach((b) => {
      if (!b.dataset.choice || pick(b.dataset.choice).area === a.area) b.classList.add('hover')
    })
    hover.hidden = false
    $('#hoverTitle').textContent = room(a) + ' · ' + sq(a)
    $('#hoverPrice').textContent = quote(a, 0, project.months, state.floor)
      ? cash(quote(a, 0, project.months, state.floor).total)
      : t('Цена по запросу', 'Нарх бо дархост')
    drawModel($('#hoverModel'), a)
    positionHover(e)
  }
  host.onpointermove = (e) => {
    if (!hover.hidden) positionHover(e)
  }
  host.onpointerout = (e) => {
    const hit = nearest(e)
    if (hit && !hit.contains(e.relatedTarget)) hideHover()
  }
  host.onpointerleave = hideHover
  const select = (e) => {
    const hit = nearest(e)
    if (!hit) return
    const a = option(hit)
    const again = state.unit?.id === a.id
    if (area === '#bigPlan') $('#enlarged').close()
    const inspect = again || area !== '#choiceList'
    choose(a, { alert: !inspect })
    if (inspect) tour('model')
    else if (matchMedia('(max-width:840px)').matches)
      $('.mapPane').scrollIntoView({ block: 'center', behavior: motion.matches ? 'instant' : 'smooth' })
  }
  host.onclick = select
  host.onkeydown = (e) => {
    if (area !== '#choiceList' && ['Enter', ' '].includes(e.key)) {
      e.preventDefault()
      select(e)
    }
  }
}
$('#expand').onclick = () => {
  $('#bigTitle').textContent = block({ b: state.blockId }) + ' · ' + $('#floorTitle').textContent
  renderMap($('#bigPlan'))
  updateSelected()
  present($('#enlarged'))
  const el = $('#bigPlan')
  el.scrollLeft =
    el.scrollWidth * (state.unit ? state.unit.x / sheets[state.blockId][0] : 0.5) - el.clientWidth / 2
}
new ResizeObserver(() => {
  if (state.unit) drawModel($('#mini'), state.unit)
}).observe($('#mini'))
const dep = $('#deposit'),
  months = $('#months')
function lines(q) {
  return [
    [t('Стоимость', 'Нарх'), cash(q.total)],
    [t('Первый взнос', 'Пешпардохт'), cash(q.first)],
    [t('Остаток', 'Бақия'), cash(q.left)],
    [t('Срок', 'Муҳлат'), period(q.months)],
  ]
    .filter((_, i) => !i || q.left)
    .map((pair) => '<div><span>' + pair[0] + '</span><b>' + pair[1] + '</b></div>')
    .join('')
}
function refreshCalc() {
  const q = bill()
  $('#startCalc').hidden = !!state.unit
  $('#askPrice').hidden = !state.unit || !!q
  $('#calcResult').hidden = !q
  $('#unit').classList.toggle('placeholder', !q)
  if (!q) {
    $('#instalments').hidden = true
    for (const el of all('#totals,#payTitle,#payment,#pickedDue,#depositValue,#depMin,#depMax,#term'))
      el.textContent = ''
    return
  }
  $('#pickedDue').textContent = q.left
    ? cash(q.monthly) + t(' в месяц', ' дар як моҳ')
    : t('Полная оплата', 'Пардохти пурра')
  $('#instalments').hidden = false
  $('#autoDeposit').setAttribute('aria-pressed', q.first === q.min)
  dep.step = 1
  dep.min = q.min
  dep.max = q.total
  dep.value = q.first
  months.value = state.months
  months.disabled = !q.left
  for (const slider of [dep, months])
    slider.style.setProperty(
      '--v',
      ((slider.value - slider.min) / (slider.max - slider.min || 1)) * 100 + '%'
    )
  $('#depositValue').textContent = cash(q.first)
  $('#term').textContent = q.left ? period(q.months) : '—'
  $('#depMin').textContent = amt(q.min)
  $('#depMax').textContent = amt(q.total)
  $('#totals').innerHTML =
    lines(q) +
    (q.last !== q.monthly
      ? '<div><span>' + t('Последний платёж', 'Пардохти охирин') + '</span><b>' + cash(q.last) + '</b></div>'
      : '')
  $('#payTitle').textContent = q.left
    ? t('Платёж в месяц', 'Пардохти ҳармоҳа')
    : t('Полная оплата', 'Пардохти пурра')
  $('#payment').innerHTML =
    amt(q.left ? q.monthly : q.total) + ' <small>' + t('сомони', 'сомонӣ') + '</small>'
}
$('#autoDeposit').onclick = () => {
  state.deposit = 0
  refreshCalc()
}
dep.oninput = () => {
  state.deposit = +dep.value
  refreshCalc()
}
months.oninput = () => {
  state.months = +months.value
  refreshCalc()
}
$('#unit').onchange = (e) => choose(pick(e.target.value) || null, { alert: false })
const view = new Viewer($('#scene'))
function tour(key = 'model') {
  const a = state.unit
  track('tour')
  present($('#tour'))
  const rooms = [
    ['model', t('3D-план', 'Тарҳи 3D')],
    ['living', t('Гостиная', 'Меҳмонхона')],
    ['bed', t('Спальня', 'Хонаи хоб')],
    ['kitchen', t('Кухня', 'Ошхона')],
  ].filter(([name]) => (a ? name !== 'living' || a.n > 1 : name !== 'model'))
  if (!rooms.some((r) => r[0] === key)) key = a?.n === 1 ? 'bed' : 'living'
  $('#tourTitle').textContent = a ? room(a) + ' · ' + sq(a) : t('Интерьер квартиры', 'Ороиши хона')
  $('#tourBlock').textContent = a
    ? block(a) + ' · ' + side(a) + (a.demo ? t(' · пример', ' · намуна') : '')
    : 'Кули Суфиён · 360°'
  $('#tourPrice').textContent = a
    ? bill()
      ? cash(bill().total)
      : t('Цена по запросу', 'Нарх бо дархост')
    : ''
  $('#tourPrice').hidden = !a
  $('#tourPick').hidden = !!a
  $('.tourBar [data-openchat]').hidden = !a
  $('#tourTabs').innerHTML = rooms
    .map(([name, title]) => '<button data-room="' + name + '">' + title + '</button>')
    .join('')
  const setRoom = (k) => {
    view.spin = false
    view.show(a, k)
    all('[data-room]').forEach((b) => pressed(b, b.dataset.room === k))
    $('#tourDesc').textContent =
      k === 'model'
        ? t(
            'Модель по плану этажа. Мебель и перегородки показаны условно.',
            'Модел аз рӯи тарҳи ошёна. Мебел ва деворҳои дохилӣ намунавӣ ҳастанд.'
          )
        : t(
            'Панорама 360° · Пример интерьера, не точный вид квартиры.',
            'Панорамаи 360° · Намунаи ороиш, на акси дақиқи хона.'
          )
  }
  $('#tourTabs').onclick = (e) => {
    if (e.target.dataset.room) setRoom(e.target.dataset.room)
  }
  setRoom(key)
}
$('#tour').addEventListener('close', () => view.close())
view.onchange = () => pressed($('#spin'), !!view.spin)
$('#spin').onclick = () => {
  view.intro = null
  view.spin = !view.spin
  view.time = 0
  view.schedule()
  view.onchange()
}
$('#reset').onclick = () => {
  view.spin = false
  view.reset()
  view.onchange()
}
$('#plus').onclick = () => view.scale(1.16)
$('#minus').onclick = () => view.scale(0.86)
all('[data-tour]').forEach((el) => (el.onclick = () => tour(el.dataset.tour)))
$('#tourPick').onclick = () => $('#tour').close()
$('#heroTour').onclick = () => tour('inside')
const sales = market({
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
})
const estate = explore({ $, all, t, state, pressed, openFloor: sales.openFloor })
async function sync() {
  try {
    const rate = bill()?.rate
    await loadState()
    if (rate !== bill()?.rate) state.deposit = 0
    $('#netNotice').hidden = true
    $('#aiMode').hidden = !data.ai
    updateSelected()
    estate.translate()
    sales.refresh()
  } catch {
    data.online = false
    $('#netNotice').hidden = false
  }
}
const phases = mountPhases(t)
const comparison = createComparison({
  $,
  t,
  amt,
  period,
  sq,
  block,
  side,
  room,
  label,
  pick,
  state,
  choose,
  present,
  updateSelected,
})
const bot = createAssistant({
  $,
  t,
  sq,
  amt,
  cash,
  room,
  block,
  side,
  label,
  state,
  bill,
  period,
  lines,
  choose,
  tour,
  present,
  dismiss,
  refreshCalc,
  sync,
  updateSelected,
})
all('[data-openchat]').forEach((el) => (el.onclick = () => bot.open(el.dataset.openchat)))
$('#notice').onclick = () => bot.open('estimate')
translate()
header()
sync()
let lastSync = Date.now()
window.addEventListener('focus', () => {
  if (!document.querySelector('dialog[open]')) {
    lastSync = Date.now()
    sync()
  }
})
setInterval(() => {
  if (
    document.visibilityState === 'visible' &&
    Date.now() - lastSync > 59000 &&
    !document.querySelector('dialog[open]') &&
    ($('#reports video')?.paused ?? true) &&
    !document.activeElement?.matches('select,input,textarea')
  ) {
    lastSync = Date.now()
    sync()
  }
}, 15000)
