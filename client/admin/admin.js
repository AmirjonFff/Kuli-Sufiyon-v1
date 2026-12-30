import { projects, projectId, names, floors, statuses, stages, sections, priceAt } from '../catalog.js'
import { api, esc } from '../data.js'
import { icon } from '../icons.js'
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)]
const root = $('#root'),
  drawer = $('#drawer')
let lang = 'ru'
try {
  lang = localStorage.getItem('ks-language') === 'tg' ? 'tg' : 'ru'
} catch {}
const t = (ru, tg) => (lang === 'ru' ? ru : tg)
let pid = projectId,
  p = projects[pid],
  block = Object.keys(p.heights)[0],
  tab = 'stock',
  period = 7,
  skip = 0,
  board,
  inventory,
  loading = false
let search = '',
  heat = '',
  chosen = new Map(),
  timer,
  focusUnit = null
const admin = () => board.role === 'admin'
const num = (n) => Number(n).toLocaleString('ru-RU', { maximumFractionDigits: 2 })
const dt = (d) =>
  new Date(d).toLocaleString('ru-RU', {
    timeZone: 'Asia/Dushanbe',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
const area = (a) => num(a.area) + ' м²'
const time = (s) => Math.floor(s / 60) + ' ' + t('мин', 'дақ') + ' ' + Math.floor(s % 60) + ' ' + t('с', 'с')
const role = (r) => (r === 'admin' ? t('Администратор', 'Маъмур') : t('Менеджер', 'Менеҷер'))
const label = (v) =>
  ({
    new: t('Новые', 'Нав'),
    contact: t('В работе', 'Дар кор'),
    visit: t('Просмотр', 'Тамошо'),
    hold: t('Бронь', 'Банд'),
    won: t('Сделка', 'Созиш'),
    lost: t('Отказ', 'Рад шуд'),
    auto: t('Автоматически', 'Худкор'),
    hot: t('Высокий', 'Баланд'),
    warm: t('Средний', 'Миёна'),
    cold: t('Низкий', 'Паст'),
    unknown: t('Нет данных', 'Бе маълумот'),
    stock: t('Шахматка', 'Ҷадвали хонаҳо'),
    prices: t('Цены этажей', 'Нархи ошёнаҳо'),
    leads: t('Заявки', 'Дархостҳо'),
    stats: t('Аналитика', 'Таҳлил'),
    news: t('Стройка и адрес', 'Сохтмон ва суроға'),
    log: t('Журнал', 'Таърихи амалҳо'),
    home: t('Главная', 'Асосӣ'),
    estate: t('Макет домов', 'Макети биноҳо'),
    plans: t('Планировки', 'Тарҳҳо'),
    project: t('О комплексе', 'Дар бораи маҷмаа'),
    finder: t('Подбор', 'Интихоб'),
    finance: t('Рассрочка', 'Насия'),
    outlook: t('Виды', 'Манзараҳо'),
    neighborhood: t('Рядом с домом', 'Наздики хона'),
    progress: t('Строительство', 'Сохтмон'),
    gallery: t('Галерея', 'Аксҳо'),
    contacts: t('Контакты', 'Тамос'),
  })[v] || v
const status = (s) =>
  ({
    free: t('Свободна', 'Озод'),
    reserved: t('Бронь', 'Банд'),
    sold: t('Продана', 'Фурӯхта'),
    unknown: t('Уточнить', 'Санҷидан'),
  })[s]
const opts = (list, v, f = label) =>
  list
    .map((k) => '<option value="' + k + '" ' + (k === v ? 'selected' : '') + '>' + f(k) + '</option>')
    .join('')
const brand = () =>
  '<a class="brand" href="/?project=' +
  pid +
  '"><img src="/assets/mark.svg" width="36" height="36" alt="">Кули Суфиён</a>'
const toggle = () =>
  '<button type="button" id="lang" class="secondary">' + (lang === 'ru' ? 'TJ' : 'RU') + '</button>'
const save = () => '<button class="primary">' + t('Сохранить', 'Сабт кардан') + '</button>'
const blockName = (b) => t('Блок ', 'Блоки ') + names[b]
const floorName = (f) => t('Этаж ', 'Ошёнаи ') + f
const filters = () => Object.keys(p.heights).filter((b) => !['B', 'V'].includes(b))
const langEvents = () => {
  document.documentElement.lang = lang
  $('#lang').onclick = () => {
    lang = lang === 'ru' ? 'tg' : 'ru'
    try {
      localStorage.setItem('ks-language', lang)
    } catch {}
    if (board) render()
    else login()
  }
}
function toast(str, error = false) {
  const el = $('#toast')
  clearTimeout(timer)
  el.className = error ? 'error' : ''
  el.hidden = false
  el.textContent = str
  timer = setTimeout(() => (el.hidden = true), error ? 6200 : 2700)
}
function failure(err) {
  if (err.message === 'auth') {
    login()
    return
  }
  const message =
    {
      occupied: t(
        'Квартира уже забронирована или продана. Проверьте шахматку.',
        'Хона банд ё фурӯхта шудааст. Ҷадвалро санҷед.'
      ),
      floor: t(
        'Для брони или продажи нужна заявка с квартирой и этажом.',
        'Барои банд ё фурӯш хона ва ошёна лозим аст.'
      ),
      linked: t(
        'В выборе есть квартира с привязанной сделкой. Откройте её отдельно.',
        'Хонаи вобаста ба созишро алоҳида кушоед.'
      ),
      chooseLead: t(
        'У квартиры есть заявки. Откройте ячейку и выберите клиента.',
        'Дархостҳо ҳастанд. Хонаро кушоед ва муштариро интихоб кунед.'
      ),
      login: t('Проверьте роль и пароль.', 'Нақш ва рамзро санҷед.'),
      conflict: t(
        'Данные изменились. Обновите страницу и повторите действие.',
        'Маълумот тағйир ёфт. Саҳифаро нав кунед.'
      ),
      access: t('Нужны права администратора.', 'Ҳуқуқи маъмур лозим аст.'),
      month: t('Отчёт за этот месяц уже опубликован.', 'Ҳисоботи ин моҳ аллакай нашр шудааст.'),
      media: t('Проверьте формат файла.', 'Формати файлро санҷед.'),
      size: t('Файл больше 12 МБ.', 'Файл аз 12 МБ калон аст.'),
      invalid: t('Проверьте поля формы.', 'Майдонҳоро санҷед.'),
      limit: t('Слишком много попыток. Повторите через минуту.', 'Баъд аз як дақиқа такрор кунед.'),
    }[err.message] ||
    t(
      'Ошибка соединения. Обновите данные и проверьте результат.',
      'Хатои пайвастшавӣ. Маълумотро нав кунед ва натиҷаро санҷед.'
    )
  if (drawer.open && $('#detailError')) $('#detailError').textContent = message
  else toast(message, true)
}
function login() {
  drawer.close()
  drawer.replaceChildren()
  board = inventory = null
  chosen.clear()
  search = heat = ''
  skip = 0
  tab = 'stock'
  root.innerHTML =
    '<main class="login"><section>' +
    brand() +
    '<div><small>Кули Суфиён &nbsp; / &nbsp; CRM</small><h1>' +
    t('Отдел продаж', 'Шуъбаи фурӯш') +
    '</h1><p>' +
    t('Душанбе · Вокзал и Гулистон', 'Душанбе · Вокзал ва Гулистон') +
    '</p></div></section><form><div class="row split"><h2>' +
    t('Вход в кабинет', 'Воридшавӣ') +
    '</h2>' +
    toggle() +
    '</div><label>' +
    t('Роль', 'Нақш') +
    '<select name="role">' +
    opts(['admin', 'manager'], 'admin', role) +
    '</select></label><label>' +
    t('Пароль', 'Рамз') +
    '<input type="password" required name="password" autocomplete="current-password" maxlength="512"></label><button class="primary">' +
    t('Войти', 'Ворид шудан') +
    ' →</button><a href="/?project=' +
    pid +
    '">← ' +
    t('Вернуться на сайт', 'Ба сомона') +
    '</a></form></main>'
  langEvents()
  $('.login form').onsubmit = async (e) => {
    e.preventDefault()
    const btn = e.currentTarget.querySelector('.primary')
    btn.disabled = true
    try {
      await api('login', Object.fromEntries(new FormData(e.currentTarget)))
      await load()
    } catch (err) {
      failure(err)
    } finally {
      btn.disabled = false
    }
  }
}
async function load() {
  if (loading) return
  loading = true
  root.inert = true
  try {
    const [next, inv] = await Promise.all([
      api('admin/board?project=' + pid + '&days=' + period + '&skip=' + skip),
      api('state?project=' + pid),
    ])
    board = next
    inventory = inv
    chosen.clear()
    render()
  } catch (e) {
    if (e.message !== 'auth') {
      login()
    }
    failure(e)
  } finally {
    root.inert = false
    loading = false
  }
}
let writing = false
async function change(route, body) {
  if (writing || loading) return
  const pane = $('.grid') || $('.lanes')
  const viewport = pane && [pane.scrollLeft, pane.scrollTop]
  const project = pid
  if (body instanceof FormData) body.set('project', project)
  else body = { ...body, project }
  writing = true
  root.inert = drawer.inert = true
  try {
    await api('admin/' + route, body)
    drawer.close()
    toast(t('Изменения сохранены', 'Тағйирот сабт шуд'))
    await load()
    const target = $('.grid') || $('.lanes')
    if (viewport && target) {
      target.scrollLeft = viewport[0]
      target.scrollTop = viewport[1]
    }
  } catch (err) {
    failure(err)
  } finally {
    root.inert = drawer.inert = writing = false
  }
}
function render() {
  const links = {
    stock: 'plan',
    prices: 'file',
    leads: 'message',
    stats: 'compare',
    news: 'pin',
    log: 'reset',
  }
  const tabs = Object.keys(links).filter((k) => admin() || !['news', 'prices'].includes(k))
  if (!tabs.includes(tab)) tab = 'stock'
  document.title = label(tab) + ' · ' + p.name + ' · Кули Суфиён'
  root.innerHTML =
    '<div class="shell"><aside>' +
    brand() +
    '<nav>' +
    tabs
      .map(
        (k) =>
          '<button data-tab="' +
          k +
          '" class="' +
          (tab === k ? 'active' : '') +
          '">' +
          icon(links[k]) +
          label(k) +
          (k === 'leads' ? '<b>' + board.count + '</b>' : '') +
          '</button>'
      )
      .join('') +
    '</nav><footer>' +
    role(board.role) +
    '<a href="/?project=' +
    pid +
    '" target="_blank" rel="noopener">' +
    t('Открыть сайт', 'Ба сомона') +
    ' ↗</a></footer></aside><main class="desk"><header class="row split"><select id="project" aria-label="' +
    label('project') +
    '">' +
    opts(['station', 'guliston'], pid, (k) =>
      k === 'station' ? t('Вокзал · 9 Вал', 'Вокзал · 9 Вал') : t('Гулистон · Цирк', 'Гулистон · Сирк')
    ) +
    '</select><div class="row"><button class="secondary" id="refresh" title="' +
    t('Обновить', 'Навсозӣ') +
    '">' +
    icon('reset') +
    '</button>' +
    toggle() +
    '<button class="secondary" id="exit">' +
    t('Выйти', 'Баромад') +
    '</button></div></header><div class="title row split"><h1>' +
    label(tab) +
    '</h1><div id="tools" class="row"></div></div><div id="content"></div></main></div>'
  langEvents()
  $('#exit').onclick = async () => {
    try {
      await api('logout', {})
      login()
    } catch (e) {
      failure(e)
    }
  }
  $('#refresh').onclick = load
  $('#project').onchange = (e) => {
    pid = e.target.value
    p = projects[pid]
    block = filters()[0]
    skip = 0
    search = heat = stockFilter = roomFilter = ''
    multi = false
    history.replaceState(null, '', '?project=' + pid)
    load()
  }
  all('[data-tab]').forEach(
    (b) =>
      (b.onclick = () => {
        chosen.clear()
        tab = b.dataset.tab
        render()
      })
  )
  if (['stock', 'prices'].includes(tab)) {
    $('#tools').innerHTML = filters()
      .map(
        (b) =>
          '<button class="' +
          (b === block ? 'primary' : 'secondary') +
          '" data-block="' +
          b +
          '">' +
          blockName(b) +
          '</button>'
      )
      .join('')
    all('[data-block]').forEach(
      (b) =>
        (b.onclick = () => {
          chosen.clear()
          block = b.dataset.block
          render()
        })
    )
  }
  ;({ stock, prices, leads, stats, news, log })[tab]()
}
function inventoryChange(body) {
  return change('inventory', { block, rev: inventory.rev, ...body })
}
const kpi = (pairs) =>
  '<div class="metrics">' +
  pairs
    .map(
      ([n, title, cl]) =>
        '<div class="panel ' + (cl || '') + '"><small>' + title + '</small><strong>' + n + '</strong></div>'
    )
    .join('') +
  '</div>'
const rights = () =>
  pid === 'station'
    ? t(
        'Б и В доступны только как примеры. Цены и продажи для них отключены.',
        'Б ва В намунавӣ ҳастанд. Нарх ва фурӯш барои онҳо дастрас нест.'
      )
    : t(
        'Звёздочкой отмечены площади только из чертежа. Подтвердите их перед продажей.',
        'Ситорача масоҳатҳоеро нишон медиҳад, ки танҳо дар тарҳ ҳастанд. Пеш аз фурӯш онҳоро тасдиқ кунед.'
      )
let multi = false,
  stockFilter = '',
  roomFilter = ''
function stock() {
  const units = p.apartments
      .filter((a) => a.b === block && !a.demo)
      .sort((a, b) => (a.pos || a.x) - (b.pos || b.x)),
    levels = floors(p, block).reverse()
  const byKey = new Map(inventory.stock.map((v) => [v.unit + '/' + v.floor, v.status]))
  const interest = new Map(board.interests.map((x) => [x.unit + '/' + x.floor, x.count]))
  const counts = { unknown: 0, sold: 0, free: 0, reserved: 0 }
  const ids = []
  const body = levels
    .map((f) => {
      const rate = priceAt(inventory.rates, block, f)
      return (
        '<tr><th><button data-row="' +
        f +
        '">' +
        f +
        '</button></th><td class="rate">' +
        (rate ? num(rate) : '—') +
        '</td>' +
        units
          .map((a) => {
            const key = a.id + '/' + f,
              s = byKey.get(key) || 'unknown'
            counts[s]++
            ids.push({ unit: a.id, floor: f })
            const title = [
              floorName(f),
              a.id,
              area(a),
              status(s),
              rate ? num(Math.round(a.area * rate)) + ' TJS' : '',
            ].join(' · ')
            return (
              '<td><button aria-label="' +
              title +
              '" title="' +
              title +
              '" class="cell ' +
              s +
              '" data-cell="' +
              (ids.length - 1) +
              '" aria-pressed="false">' +
              num(a.area) +
              (interest.has(key) ? '<small class="unitCount">' + interest.get(key) + '</small>' : '') +
              '</button></td>'
            )
          })
          .join('') +
        '</tr>'
      )
    })
    .join('')
  $('#content').innerHTML =
    kpi(['free', 'reserved', 'sold', 'unknown'].map((s) => [counts[s], status(s), s])) +
    '<section class="panel"><div class="row split bar"><div class="row"><select id="stockFilter"><option value="">' +
    t('Все статусы', 'Ҳамаи ҳолатҳо') +
    '</option>' +
    opts(statuses, stockFilter, status) +
    '<option value="leads" ' +
    (stockFilter === 'leads' ? 'selected' : '') +
    '>' +
    t('Есть заявки', 'Бо дархост') +
    '</option></select><select id="roomFilter"><option value="">' +
    t('Все квартиры', 'Ҳамаи хонаҳо') +
    '</option>' +
    opts(['1', '2', '3'], roomFilter, (n) => n + t('-комн.', '-ҳуҷр.')) +
    '</select></div><button class="secondary" aria-pressed="' +
    multi +
    '" id="multi">' +
    (multi ? t('Завершить выбор', 'Анҷоми интихоб') : t('Выбрать несколько', 'Якчанд хонаро интихоб кунед')) +
    '</button></div><div class="row split bar" id="batch"><strong id="selected"></strong><div class="row"><select id="status">' +
    opts(['free', 'reserved', 'sold', 'unknown'], 'free', status) +
    '</select><button class="primary" id="apply">' +
    t('Изменить статус', 'Тағйир додан') +
    '</button><button class="secondary" id="reset">' +
    t('Сбросить', 'Бекор') +
    '</button></div></div><div class="grid"><table><thead><tr><th>' +
    t('Этаж', 'Ошёна') +
    '</th><th>TJS/м²</th>' +
    units
      .map(
        (a, i) =>
          '<th><button data-col="' +
          i +
          '">' +
          a.n +
          t('-комн.', '-ҳуҷр.') +
          (a.extra ? ' *' : '') +
          '<small>' +
          (a.pos ? '№ ' + a.pos : a.flip ? t('справа', 'рост') : t('слева', 'чап')) +
          '</small></button></th>'
      )
      .join('') +
    '</tr></thead><tbody>' +
    body +
    '</tbody></table></div><p class="hint">' +
    t(
      'Нажмите на площадь, чтобы изменить статус и посмотреть заявки. Число в углу показывает активные заявки. Нажмите на этаж или столбец для группового выбора.',
      'Барои тағйири ҳолат ва дидани дархостҳо масоҳатро пахш кунед. Рақам дар кунҷ шумораи дархостҳои фаъолро нишон медиҳад. Барои интихоби гурӯҳӣ ошёна ё сутунро пахш кунед.'
    ) +
    ' ' +
    rights() +
    '</p></section>'
  function matchesCell({ unit, floor }) {
    const key = unit + '/' + floor
    return (
      (!roomFilter || units.find((a) => a.id === unit).n === +roomFilter) &&
      (!stockFilter ||
        (stockFilter === 'leads' ? interest.has(key) : (byKey.get(key) || 'unknown') === stockFilter))
    )
  }
  function update() {
    let visible = 0
    all('[data-cell]').forEach((b) => {
      const i = +b.dataset.cell
      b.disabled = !matchesCell(ids[i])
      if (!b.disabled) visible++
      b.setAttribute('aria-pressed', chosen.has(i))
    })
    $('#batch').hidden = !multi && !chosen.size
    $('#multi').setAttribute('aria-pressed', multi)
    $('#multi').textContent = multi
      ? t('Завершить выбор', 'Анҷоми интихоб')
      : t('Выбрать несколько', 'Якчанд хонаро интихоб кунед')
    $('#apply').disabled = $('#reset').disabled = !chosen.size
    $('#selected').textContent = t('Выбрано ', 'Интихоб шуд ') + chosen.size + ' / ' + visible
  }
  $('#multi').onclick = () => {
    multi = !multi
    chosen.clear()
    update()
  }
  $('#stockFilter').onchange = (e) => {
    stockFilter = e.target.value
    chosen.clear()
    update()
  }
  $('#roomFilter').onchange = (e) => {
    roomFilter = e.target.value
    chosen.clear()
    update()
  }
  $('.grid').onclick = (e) => {
    const btn = e.target.closest('button')
    if (!btn) return
    const { row, col, cell } = btn.dataset
    if (cell != null && !multi) {
      const { unit, floor } = ids[+cell]
      return openUnit(unit, floor, byKey.get(unit + '/' + floor) || 'unknown')
    }
    multi = true
    const indexes =
      cell != null
        ? [+cell]
        : ids
            .map((o, i) => (row ? (o.floor === +row ? i : -1) : o.unit === units[col].id ? i : -1))
            .filter((i) => i !== -1 && matchesCell(ids[i]))
    const clear = indexes.every((i) => chosen.has(i))
    indexes.forEach((i) => (clear ? chosen.delete(i) : chosen.set(i, ids[i])))
    update()
  }
  $('#reset').onclick = () => {
    chosen.clear()
    update()
  }
  $('#apply').onclick = () => {
    const s = $('#status').value
    if (chosen.size && confirm(blockName(block) + ' · ' + chosen.size + ' → ' + status(s) + '?'))
      inventoryChange({ type: 'stock', cells: [...chosen.values()], status: s })
  }
  if (focusUnit) {
    const index = ids.findIndex((r) => r.unit === focusUnit.unit && r.floor === focusUnit.floor)
    if (index >= 0) {
      chosen.set(index, ids[index])
      const cell = $('[data-cell="' + index + '"]')
      if (cell.scrollIntoView) cell.scrollIntoView({ block: 'center', inline: 'center' })
    }
    focusUnit = null
  }
  update()
}
function prices() {
  const levels = floors(p, block)
  const input = 'type="number" min="100" max="100000" step="1" inputmode="numeric"'
  $('#content').innerHTML =
    '<section class="panel pad"><h2>' +
    t('Стоимость м² в сомони', 'Нархи м² бо сомонӣ') +
    '</h2><p class="hint">' +
    t(
      'Укажите цену для каждого этажа или заполните диапазон. Пустая строка означает «Цена по запросу». Изменения появятся на сайте после сохранения.',
      'Нархро барои ҳар ошёна ворид кунед ё якчанд ошёнаро пур кунед. Сатри холӣ маънои «Нарх бо дархост»-ро дорад. Пас аз сабт нархҳо дар сомона пайдо мешаванд.'
    ) +
    '</p><form id="fill" class="row"><label>' +
    t('С этажа', 'Аз ошёна') +
    '<select name="from">' +
    opts(levels, levels[0], (x) => x) +
    '</select></label><label>' +
    t('По этаж', 'То ошёна') +
    '<select name="to">' +
    opts(levels, levels.at(-1), (x) => x) +
    '</select></label><label>TJS / м²<input name="price" ' +
    input +
    ' required></label><label>' +
    t('Шаг на этаж', 'Фарқи нарх') +
    '<input type="number" min="-5000" max="5000" name="step" required value="0"></label><button class="secondary">' +
    t('Заполнить', 'Пур кардан') +
    '</button></form><form id="rates"><div class="rates">' +
    levels
      .map(
        (f) =>
          '<label>' +
          floorName(f) +
          '<input ' +
          input +
          ' data-f="' +
          f +
          '" placeholder="—" value="' +
          (priceAt(inventory.rates, block, f) || '') +
          '"></label>'
      )
      .join('') +
    '</div><div class="row split"><p class="hint">' +
    rights() +
    '</p>' +
    save() +
    '</div></form></section>'
  $('#fill').onsubmit = (e) => {
    e.preventDefault()
    const { from, to, price, step } = Object.fromEntries(new FormData(e.target))
    const rows = levels.filter((f) => f >= +from && f <= +to).map((f) => [f, +price + (f - from) * step])
    if (!rows.length || rows.some(([, v]) => v < 100 || v > 100000)) return failure(Error('invalid'))
    for (const [f, v] of rows) $('[data-f="' + f + '"]').value = v
    toast(t('Проверьте значения и нажмите «Сохранить».', 'Нархҳоро санҷед ва «Сабт кардан»-ро пахш кунед.'))
  }
  $('#rates').onsubmit = (e) => {
    e.preventDefault()
    const rows = all('[data-f]')
      .map((el) => ({ floor: +el.dataset.f, rate: el.value ? +el.value : null }))
      .filter((r) => priceAt(inventory.rates, block, r.floor) !== r.rate)
    if (!rows.length) return toast(t('Изменений нет', 'Тағйирот нест'))
    if (
      confirm(
        t('Обновить цены на сайте?', 'Нархҳоро дар сомона нав кунем?') +
          ' ' +
          blockName(block) +
          ' · ' +
          rows.length
      )
    )
      inventoryChange({ type: 'prices', rows })
  }
}
const unitLine = (r) =>
  r.block
    ? [blockName(r.block), r.floor ? floorName(r.floor) : null, r.rooms + t('-комн.', '-ҳуҷр.'), area(r)]
        .filter(Boolean)
        .join(' • ')
    : t('Запрос плана · 88,8 м²', 'Дархости тарҳ · 88,8 м²')
const money = (q) => (q ? num(q.total) + ' TJS' : t('Цена по запросу', 'Нарх бо дархост'))
const heatTag = (r) =>
  '<span class="tag ' + r.level + '">' + t('Интерес · ', 'Таваҷҷуҳ · ') + label(r.level) + '</span>'
const intentLabel = (r) =>
  ({
    price: t('Цена и наличие', 'Нарх ва дастрасӣ'),
    plan: t('Планировка', 'Тарҳ'),
    terms: t('Рассрочка', 'Насия'),
    viewing: t('Запись на просмотр', 'Сабт барои боздид'),
    reserve: t('Бронирование', 'Бандкунӣ'),
  })[r.intent] || t('Уточнить цель', 'Мақсадро пурсед')
const flatStatus = (r) =>
  r.floor
    ? status(inventory.stock.find((x) => x.unit === r.unit && x.floor === r.floor)?.status || 'unknown')
    : t('Без этажа', 'Бе ошёна')
let drawerRequest = 0
async function openUnit(unit, floor, current) {
  const id = ++drawerRequest
  const a = p.apartments.find((x) => x.id === unit)
  const rate = priceAt(inventory.rates, a.b, floor)
  const total = rate ? Math.round(a.area * rate) : 0
  const close =
    '<button type="button" id="close" class="secondary" aria-label="' +
    t('Закрыть', 'Пӯшидан') +
    '">' +
    icon('close') +
    '</button>'
  drawer.innerHTML =
    '<div class="row split"><strong>' +
    blockName(a.b) +
    ' · ' +
    floorName(floor) +
    '</strong>' +
    close +
    '</div><div class="unitPane"><div><h2>' +
    a.n +
    t('-комнатная', '-ҳуҷрагӣ') +
    ' · ' +
    area(a) +
    '</h2><small>' +
    unit +
    '</small></div>' +
    '<div class="summary"><strong>' +
    (total ? num(total) + ' TJS' : t('Цена по запросу', 'Нарх бо дархост')) +
    '</strong>' +
    (total
      ? '<span>' +
        num(rate) +
        ' TJS/м²</span><span>' +
        t('Взнос от ', 'Пешпардохт аз ') +
        num(Math.ceil((total * 3) / 10)) +
        ' TJS · 30%</span>'
      : '') +
    '</div>' +
    '<div id="unitBody" aria-live="polite">' +
    t('Загрузка…', 'Боргирӣ…') +
    '</div><p id="detailError" role="alert"></p></div>'
  $('#close').onclick = () => drawer.close()
  drawer.showModal()
  drawer.scrollTop = 0
  try {
    const data = await api('admin/unit?' + new URLSearchParams({ project: pid, unit, floor }))
    if (id !== drawerRequest || !drawer.open || !$('#unitBody')) return
    if (data.rev !== inventory.rev) {
      $('#unitBody').textContent = ''
      throw Error('conflict')
    }
    const active = data.rows.filter((r) => r.stage !== 'lost')
    const one = data.linked || (active.length === 1 ? active[0]._id : '')
    $('#unitBody').innerHTML =
      '<b>' +
      t('Статус квартиры', 'Ҳолати хона') +
      '</b>' +
      (active.length
        ? '<label>' +
          t('Заявка для брони или продажи', 'Дархост барои бандкунӣ ё фурӯш') +
          '<select id="bind" ' +
          (data.linked ? 'disabled' : '') +
          '><option value="">' +
          t('Выберите клиента', 'Муштариро интихоб кунед') +
          '</option>' +
          opts(
            active.map((r) => r._id),
            one,
            (k) => esc(active.find((r) => r._id === k).name) + ' · #' + k.slice(0, 6)
          ) +
          '</select></label>'
        : '') +
      '<div class="unitActions">' +
      ['free', 'reserved', 'sold', 'unknown']
        .map(
          (s) =>
            '<button class="' +
            s +
            '" data-quick="' +
            s +
            '" aria-pressed="' +
            (current === s) +
            '">' +
            status(s) +
            (current === s ? ' ✓' : '') +
            '</button>'
        )
        .join('') +
      '</div>' +
      (data.linked
        ? '<p class="hint">' +
          t(
            'При снятии брони или продажи заявка вернётся в работу.',
            'Ҳангоми бекор кардани банд ё фурӯш дархост ба марҳилаи кор бармегардад.'
          ) +
          '</p>'
        : '') +
      '<strong>' +
      t('Заявки', 'Дархостҳо') +
      ' · ' +
      data.rows.length +
      '</strong>' +
      data.rows
        .map(
          (r) =>
            '<button class="unitLead" data-linked="' +
            r._id +
            '"><span>' +
            esc(r.name) +
            '<small>' +
            label(r.stage) +
            ' · ' +
            intentLabel(r) +
            ' · #' +
            r._id.slice(0, 6) +
            '</small></span>' +
            heatTag(r) +
            '</button>'
        )
        .join('')
    all('[data-linked]').forEach(
      (b) =>
        (b.onclick = () => {
          const r = data.rows.find((x) => x._id === b.dataset.linked)
          drawer.close()
          detail(r)
        })
    )
    all('[data-quick]').forEach(
      (btn) =>
        (btn.onclick = async () => {
          const next = btn.dataset.quick,
            blocking = next === 'reserved' || next === 'sold'
          const target = data.linked || (blocking ? $('#bind')?.value : '')
          const lead = active.find((r) => r._id === target)
          if (blocking && active.length && !lead) {
            $('#bind').focus()
            $('#detailError').textContent = t('Сначала выберите клиента.', 'Аввал муштариро интихоб кунед.')
            return
          }
          if (current === next && (!target || target === data.linked)) return
          if (
            (next === 'sold' || current === 'sold' || data.linked) &&
            !confirm(
              unit + ' · ' + floorName(floor) + ' → ' + status(next) + (lead ? ' · ' + lead.name : '') + '?'
            )
          )
            return
          await inventoryChange({
            type: 'stock',
            cells: [{ unit, floor }],
            status: next,
            leadId: lead?._id,
            leadRev: lead?.rev,
          })
        })
    )
  } catch (e) {
    if (id === drawerRequest && drawer.open && $('#unitBody')) {
      $('#unitBody').textContent = ''
      failure(e)
    }
  }
}
function moveLead(r, patch) {
  const sync = ['won', 'hold']
  if (patch.stage !== r.stage && (sync.includes(patch.stage) || sync.includes(r.stage))) {
    if (sync.includes(patch.stage) && !r.floor) return failure(Error('floor'))
    const target = patch.stage === 'won' ? 'sold' : patch.stage === 'hold' ? 'reserved' : 'free'
    if (
      !confirm(
        unitLine(r) +
          ' · ' +
          r.name +
          '\n' +
          t('Этап заявки', 'Марҳилаи дархост') +
          ' → ' +
          label(patch.stage) +
          '\n' +
          t('Связанная квартира', 'Хонаи вобаста') +
          ' → ' +
          status(target) +
          '?'
      )
    )
      return
  }
  return change('lead', { id: r._id, rev: r.rev, stockRev: inventory.rev, ...patch })
}

function leads() {
  const pages = Math.ceil(board.count / 500)
  $('#content').innerHTML =
    '<div class="row split controls"><input type="search" id="search" placeholder="' +
    t('Имя, телефон, менеджер или номер', 'Ном, телефон, менеҷер ё рақам') +
    '" value="' +
    esc(search) +
    '"><select id="heat"><option value="">' +
    t('Любой интерес', 'Ҳамаи сатҳҳо') +
    '</option>' +
    opts(['hot', 'warm', 'cold', 'unknown'], heat) +
    '</select>' +
    (pages > 1
      ? '<select id="page">' +
        opts(
          Array.from({ length: pages }, (_, i) => i),
          skip / 500,
          (i) => t('Страница ', 'Саҳифа ') + (i + 1)
        ) +
        '</select>'
      : '') +
    '</div><div class="lanes"></div><p class="hint">' +
    t(
      'Перетащите карточку или откройте её для редактирования. После подтверждения бронь и продажа обновят шахматку. При отмене связанная квартира освободится.',
      'Кортро кашед ё барои таҳрир кушоед. Бандкунӣ ва фурӯш пас аз тасдиқ ҷадвалро нав мекунанд. Ҳангоми бекоркунӣ хона озод мешавад.'
    ) +
    '</p>'
  function draw() {
    const q = search.toLowerCase().replaceAll(' ', '')
    const visible = board.rows.filter(
      (r) =>
        (!heat || heat === r.level) &&
        [r.name, r.phone, r.owner, r._id, r.unit, unitLine(r)]
          .join(' ')
          .toLowerCase()
          .replaceAll(' ', '')
          .includes(q)
    )
    $('.lanes').innerHTML = stages
      .map((s) => {
        const rows = visible.filter((r) => r.stage === s)
        return (
          '<section class="lane ' +
          s +
          '" data-stage="' +
          s +
          '"><h3>' +
          label(s) +
          '<span>' +
          rows.length +
          '</span></h3>' +
          rows
            .map(
              (r) =>
                '<button draggable="true" class="card" data-id="' +
                r._id +
                '"><div class="row split">' +
                heatTag(r) +
                '<small>' +
                dt(r.created) +
                '</small></div><strong>' +
                esc(r.name) +
                '</strong><div class="intentLine">' +
                intentLabel(r) +
                '</div><p>' +
                unitLine(r) +
                ' · ' +
                flatStatus(r) +
                '</p><b>' +
                money(r.quote) +
                '</b>' +
                (r.owner || r.follow
                  ? '<small>' + esc(r.owner) + ' ' + esc(r.follow.replace('T', ' ')) + '</small>'
                  : '') +
                '<div class="row split cardFoot">' +
                r.phone +
                '<small>#' +
                r._id.slice(0, 6) +
                '</small></div></button>'
            )
            .join('') +
          (rows.length ? '' : '<div class="empty">' + t('Нет заявок', 'Дархост нест') + '</div>') +
          '</section>'
        )
      })
      .join('')
    all('[data-id]').forEach((b) => {
      b.onclick = () => detail(board.rows.find((v) => v._id === b.dataset.id))
      b.ondragstart = (e) => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', b.dataset.id)
      }
    })
    all('[data-stage]').forEach((l) => {
      l.ondragover = (e) => {
        e.preventDefault()
        l.classList.add('over')
      }
      l.ondragleave = (e) => {
        if (!l.contains(e.relatedTarget)) l.classList.remove('over')
      }
      l.ondrop = (e) => {
        e.preventDefault()
        l.classList.remove('over')
        const v = board.rows.find((v) => v._id === e.dataTransfer.getData('text/plain'))
        if (v && v.stage !== l.dataset.stage) moveLead(v, { stage: l.dataset.stage })
      }
    })
  }
  $('#search').oninput = (e) => {
    search = e.target.value
    draw()
  }
  $('#heat').onchange = (e) => {
    heat = e.target.value
    draw()
  }
  if ($('#page'))
    $('#page').onchange = (e) => {
      skip = +e.target.value * 500
      load()
    }
  draw()
}
function detail(r) {
  const q = r.quote,
    s = r.stats
  drawer.innerHTML =
    '<form><div class="row split"><small>#' +
    r._id.slice(0, 8) +
    ' · ' +
    dt(r.created) +
    ' · ' +
    (r.lang === 'tg' ? 'TJ' : 'RU') +
    '</small><button type="button" class="secondary" id="close">' +
    icon('close') +
    '</button></div><h2>' +
    esc(r.name) +
    '</h2><div class="row"><a class="primary" href="tel:' +
    r.phone +
    '">' +
    r.phone +
    '</a><a class="secondary" href="https://wa.me/' +
    r.phone.slice(1) +
    '" rel="noopener noreferrer" target="_blank">WhatsApp ↗</a></div><div class="summary"><strong>' +
    unitLine(r) +
    '</strong><small>' +
    r.unit +
    ' · ' +
    flatStatus(r) +
    '</small><h2>' +
    money(q) +
    '</h2>' +
    (q
      ? '<p>' +
        num(q.rate) +
        ' TJS/м² · ' +
        (q.left
          ? t('Взнос ', 'Пешпардохт ') +
            num(q.first) +
            ' TJS<br>' +
            q.months +
            t(' мес.', ' моҳ') +
            ' · ' +
            num(q.monthly) +
            ' TJS' +
            (q.monthly !== q.last ? t(' · последний ', ' · охирин ') + num(q.last) + ' TJS' : '')
          : t('Полная оплата', 'Пардохти пурра')) +
        '</p>'
      : '') +
    '</div><div class="row split"><strong>' +
    intentLabel(r) +
    '</strong>' +
    heatTag(r) +
    '</div><p>' +
    (s
      ? [
          time(s.seconds),
          t('Выборы квартир ', 'Интихобҳо ') + s.picks,
          '3D × ' + s.tours,
          'PDF × ' + s.offers,
        ].join(' · ') +
        '<br>' +
        s.sections.map(label).join(', ')
      : t(
          'Оценка по цели обращения и этапу. Её можно изменить ниже.',
          'Арзёбӣ аз рӯи мақсад ва марҳила аст. Онро дар поён тағйир дода метавонед.'
        )) +
    '</p><div class="pair"><label>' +
    t('Этап', 'Марҳила') +
    '<select name="stage">' +
    opts(
      stages.filter((k) => r.floor || k === r.stage || !['hold', 'won'].includes(k)),
      r.stage
    ) +
    '</select></label><label>' +
    t('Интерес', 'Таваҷҷуҳ') +
    '<select name="priority">' +
    opts(['auto', 'hot', 'warm', 'cold'], r.priority) +
    '</select></label></div><label>' +
    role('manager') +
    '<input name="owner" maxlength="100" value="' +
    esc(r.owner) +
    '"></label><label>' +
    t('Следующий контакт · Душанбе', 'Тамоси оянда · Душанбе') +
    '<input name="follow" type="datetime-local" value="' +
    esc(r.follow) +
    '"></label><label>' +
    t('Заметка', 'Қайд') +
    '<textarea rows="4" name="note" maxlength="1800">' +
    esc(r.note) +
    '</textarea></label><p id="detailError" role="alert"></p>' +
    save() +
    '</form>'
  if (r.floor && r.block) {
    const jump = document.createElement('button')
    jump.type = 'button'
    jump.className = 'secondary'
    jump.textContent = t('Показать в шахматке', 'Дар ҷадвал дидан') + ' →'
    jump.onclick = () => {
      drawer.close()
      tab = 'stock'
      block = r.block
      chosen.clear()
      multi = false
      roomFilter = stockFilter = ''
      focusUnit = r
      render()
    }
    drawer.querySelector('.summary').append(jump)
  }
  $('#close').onclick = () => drawer.close()
  drawer.querySelector('form').onsubmit = (e) => {
    e.preventDefault()
    moveLead(r, Object.fromEntries(new FormData(e.target)))
  }
  drawer.showModal()
  drawer.scrollTop = 0
}
function stats() {
  const a = board.analytics,
    total = a.visits || 0
  $('#tools').innerHTML =
    '<select id="period">' +
    opts([1, 7, 30], period, (i) => (i === 1 ? t('24 часа', '24 соат') : i + t(' дней', ' рӯз'))) +
    '</select>'
  $('#period').onchange = (e) => {
    period = +e.target.value
    load()
  }
  $('#content').innerHTML =
    kpi([
      [num(total), t('Визиты', 'Боздидҳо')],
      [time(total ? a.time / total : 0), t('Среднее время', 'Вақти миёна')],
      [num(a.picks || 0), t('Выборы квартир', 'Интихоби хонаҳо')],
      [num(a.tours || 0), t('Просмотры 3D', 'Намоиши 3D')],
      [num(a.offers || 0), t('Расчёты PDF', 'Ҳисобҳои PDF')],
    ]) +
    '<div class="splitTwo"><section class="panel pad"><h2>' +
    t('Какие разделы смотрят', 'Бахшҳои дидашуда') +
    '</h2>' +
    [...sections]
      .sort((i, j) => (a.sections[j] || 0) - (a.sections[i] || 0))
      .map((s) => {
        const n = a.sections[s] || 0
        return (
          '<div class="plot"><span>' +
          label(s) +
          '</span><div><b style="width:' +
          (100 * n) / (total || 1) +
          '%"></b></div><strong>' +
          num(n) +
          '</strong></div>'
        )
      })
      .join('') +
    '</section><div><section class="panel pad"><h2>' +
    t('Клики по ссылкам @nav_xona', 'Пахши пайвандҳои @nav_xona') +
    '</h2><div class="socialStats">' +
    ['instagram', 'tiktok']
      .map(
        (key) =>
          '<div>' +
          icon(key) +
          (key === 'instagram' ? 'Instagram' : 'TikTok') +
          '<strong>' +
          num(a[key] || 0) +
          '</strong></div>'
      )
      .join('') +
    '</div></section><section class="panel pad"><h2>' +
    t('Переходы из соцсетей', 'Гузариш аз шабакаҳои иҷтимоӣ') +
    '</h2><p>' +
    t(
      'Скопируйте ссылку для профиля или публикации. Здесь появятся открытия сайта по этой ссылке.',
      'Пайвандро барои профил ё нашр нусха гиред. Шумораи боздидҳо аз ин пайванд дар ин ҷо нишон дода мешавад.'
    ) +
    '</p><div class="socialStats">' +
    ['instagram', 'tiktok']
      .map(
        (k) =>
          '<div>' +
          icon(k) +
          (k === 'instagram' ? 'Instagram' : 'TikTok') +
          '<strong>' +
          num(a['from_' + k] || 0) +
          '</strong><button class="secondary" data-channel="' +
          k +
          '">' +
          t('Ссылка', 'Пайванд') +
          '</button></div>'
      )
      .join('') +
    '</div></section><section class="panel pad"><h2>' +
    t('Как читать данные', 'Шарҳи маълумот') +
    '</h2><p>' +
    t(
      'Одно открытие страницы — один визит. Раздел учитывается один раз за открытие, время — только на видимой вкладке. Счётчики суммируются по часам и по ЖК. Мы не связываем их с заявками.',
      'Ҳар кушодани саҳифа як боздид аст. Ҳар бахш як бор ҳисоб мешавад. Вақти танҳо саҳифаи намоён ба ҳисоб меравад. Рақамҳо аз рӯи соат ва маҷмаа ҷамъ мешаванд ва ба дархостҳо пайваст намешаванд.'
    ) +
    '</p><p>' +
    t(
      'Интерес в карточке зависит от цели обращения и этапа. Менеджер может изменить оценку.',
      'Сатҳи таваҷҷуҳ аз мақсад ва марҳилаи дархост вобаста аст. Менеҷер метавонад онро тағйир диҳад.'
    ) +
    '</p></section></div></div>'
  all('[data-channel]').forEach(
    (b) =>
      (b.onclick = async () => {
        const url = new URL('/', location.origin)
        url.searchParams.set('project', pid)
        url.searchParams.set('utm_source', b.dataset.channel)
        try {
          await navigator.clipboard.writeText(url.href)
          toast(
            ['localhost', '127.0.0.1'].includes(location.hostname)
              ? t(
                  'Скопирована локальная ссылка. Для публикации откройте CRM на домене сайта.',
                  'Пайванди маҳаллӣ нусха шуд. Барои нашр CRM-ро дар домени сомона кушоед.'
                )
              : t('Ссылка скопирована', 'Пайванд нусха шуд')
          )
        } catch {
          window.prompt(t('Скопируйте ссылку', 'Пайвандро нусха гиред'), url.href)
        }
      })
  )
}
function news() {
  const [lat, lon] = inventory.center
  $('#content').innerHTML =
    '<div class="splitTwo"><section class="panel pad"><h2>' +
    t('Отчёт о строительстве', 'Ҳисоботи сохтмон') +
    '</h2><form id="report"><div class="pair"><label>' +
    t('Месяц', 'Моҳ') +
    '<input type="month" name="month" required pattern="20[0-9]{2}-[0-9]{2}" placeholder="2026-12"></label><label>' +
    t('Готовность, %', 'Омодагӣ, %') +
    '<input type="number" min="0" max="100" name="percent"></label></div><label>Русский<textarea rows="4" name="ru" required maxlength="950"></textarea></label><label>Тоҷикӣ<textarea name="tg" rows="4" required maxlength="950"></textarea></label><label>JPG, PNG, WEBP, MP4, WEBM · ≤ 12 МБ<input type="file" name="media" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"></label><button class="primary">' +
    t('Опубликовать', 'Нашр кардан') +
    '</button></form></section><div><section class="panel pad"><h2>' +
    t('Расположение ЖК', 'Ҷойи маҷмаа') +
    '</h2><p>' +
    (inventory.located
      ? t('Координаты сохранены.', 'Нуқта сабт шудааст.')
      : t('Пока отмечен примерный адрес.', 'Ҳоло нуқтаи тахминӣ гузошта шудааст.')) +
    '</p><form id="gps"><div class="pair"><label>' +
    t('Широта', 'Арз') +
    '<input type="number" name="lat" value="' +
    lat +
    '" step="any" required></label><label>' +
    t('Долгота', 'Тӯл') +
    '<input type="number" name="lon" value="' +
    lon +
    '" step="any" required></label></div><a href="https://www.google.com/maps/search/?api=1&query=' +
    lat +
    ',' +
    lon +
    '" target="_blank" rel="noopener noreferrer">' +
    t('Посмотреть на карте', 'Дар харита дидан') +
    ' ↗</a>' +
    save() +
    '</form></section><section class="panel pad"><h2>' +
    t('Публикации', 'Нашрияҳо') +
    '</h2>' +
    inventory.reports
      .map(
        (v) =>
          '<div class="item"><strong>' +
          v.month +
          '</strong><p>' +
          esc(v[lang]) +
          '</p><button class="secondary" data-del="' +
          v.id +
          '">' +
          t('Удалить', 'Ҳазф кардан') +
          '</button></div>'
      )
      .join('') +
    (!inventory.reports.length ? '<p>—</p>' : '') +
    '</section></div></div>'
  $('#gps').onsubmit = (e) => {
    e.preventDefault()
    const f = new FormData(e.target)
    inventoryChange({ type: 'center', lat: +f.get('lat'), lon: +f.get('lon') })
  }
  $('#report').onsubmit = (e) => {
    e.preventDefault()
    const f = new FormData(e.target)
    if (f.get('media').size > 12582912) return failure(Error('size'))
    change('report', f)
  }
  all('[data-del]').forEach(
    (b) =>
      (b.onclick = () => {
        if (confirm(t('Удалить отчёт и файл?', 'Ҳисобот ва файлро ҳазф кунем?')))
          change('remove', { id: b.dataset.del })
      })
  )
}
function log() {
  $('#content').innerHTML =
    '<section class="panel pad"><h2>' +
    t('Последние изменения', 'Тағйироти охирин') +
    '</h2>' +
    board.events
      .map(
        (e) =>
          '<div class="item"><small>' +
          dt(e.created) +
          ' · ' +
          role(e.actor) +
          '</small><p>' +
          esc(
            e.action
              .split(' · ')
              .map((v) => (stages.includes(v) ? label(v) : statuses.includes(v) ? status(v) : names[v] || v))
              .join(' · ')
          ) +
          '</p></div>'
      )
      .join('') +
    (!board.events.length ? '<p>—</p>' : '') +
    '</section>'
}
load()
