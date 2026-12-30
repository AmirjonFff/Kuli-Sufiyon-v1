import { project, gul } from './catalog.js'
import { mountComplex } from './complex.js'
import { heights, names, esc, data } from './data.js'

const places = gul
  ? [
      [
        38.557611,
        68.763717,
        'Государственный цирк',
        'Сирки давлатӣ',
        'пр. Н. Карабаева, 2',
        'х. Н. Қаробоев, 2',
        'https://yandex.tj/maps/10318/dushanbe/house/YkEYcQFjTkQAQF1ifXl0dnpiZA%3D%3D/',
      ],
      [
        38.555805,
        68.76255,
        'Кафе «7я»',
        'Қаҳвахонаи «7я»',
        'пр. Н. Карабаева, 4',
        'х. Н. Қаробоев, 4',
        'https://yandex.tj/maps/10318/dushanbe/house/YkEYcQFiTEAHQF1ifXl0dHRjYA%3D%3D/',
      ],
      [
        38.554598,
        68.761454,
        'Детский магазин',
        'Мағозаи кӯдакона',
        'пр. Н. Карабаева, 9',
        'х. Н. Қаробоев, 9',
        'https://yandex.tj/maps/10318/dushanbe/house/YkEYcQFhTUADQF1ifXl0dXlqbA%3D%3D/',
      ],
      [
        38.549506,
        68.761364,
        'Магазин «Ёвар»',
        'Мағозаи «Ёвар»',
        'пр. Н. Карабаева, 25',
        'х. Н. Қаробоев, 25',
        'https://yandex.tj/maps/10318/dushanbe/house/YkEYcQFhSkMDQF1ifXl1eHljYQ%3D%3D/',
      ],
    ]
  : [
      [
        38.556816,
        68.799613,
        'Вокзал Душанбе-1',
        'Вокзали Душанбе-1',
        'Железнодорожный вокзал',
        'Вокзали роҳи оҳан',
        'https://www.tutu.ru/poezda/station/map/6600000/',
      ],
      [
        38.557844,
        68.800228,
        'Остановка «Вокзал»',
        'Истгоҳи «Вокзал»',
        'Городской транспорт',
        'Нақлиёти шаҳрӣ',
        'https://tj.near-place.com/vokzal-dushanbe',
      ],
      [
        38.558281,
        68.795841,
        'Школа №100',
        'Мактаби №100',
        'ул. М. Назаршоева, 17/4',
        'кӯч. М. Назаршоев, 17/4',
        'https://yandex.tj/maps/10318/dushanbe/house/YkEYcQ5lQUEGQF1ifXl0eX5rZA%3D%3D/inside/',
      ],
      [
        38.559042,
        68.80327,
        'Железнодорожная больница',
        'Беморхонаи роҳи оҳан',
        'ул. М. Назаршоева, 43',
        'кӯч. М. Назаршоев, 43',
        'https://yandex.com/maps/10318/dushanbe/house/YkEYfgdjS0IHQF1ifXl0eHxnZg%3D%3D/inside/',
      ],
      [
        38.561574,
        68.800054,
        'ТЦ «Садбарг»',
        'Маркази савдои «Садбарг»',
        'проспект Рудаки, 10',
        'хиёбони Рӯдакӣ, 10',
        'https://yandex.tj/maps/10318/dushanbe/house/YkEYfgdgSUADQF1ifXl3cHlkYA%3D%3D/inside/',
      ],
      [
        38.555556,
        68.803056,
        'Парк Шохмансур',
        'Боғи ноҳияи Шоҳмансур',
        'За железной дорогой',
        'Паси роҳи оҳан',
        'https://ru.wikipedia.org/wiki/Парк_района_Шохмансур',
      ],
    ]
export function explore({ $, all, t, state, pressed, openFloor }) {
  let tower = null,
    floor = null,
    dark = false,
    band = 1,
    active = 0,
    report = 0
  const viewer = mountComplex($('#district'), {
    heights,
    lang: state.lang,
    onPick: (b, n) => {
      tower = b
      floor = n
      showTower()
    },
  })
  function showTower() {
    const available = tower && floor >= project.first && floor <= heights[tower] - project.top
    $('#estateTitle').textContent = tower
      ? t('Блок ', 'Блоки ') + names[tower] + ' · ' + heights[tower] + t(' этажей', ' ошёна')
      : t('Выберите корпус', 'Биноро интихоб кунед')
    $('#towers').innerHTML = Object.keys(heights)
      .map(
        (id) =>
          '<button data-tower="' + id + '" aria-pressed="' + (id === tower) + '">' + names[id] + '</button>'
      )
      .join('')
    $('#levelGroup').hidden = !tower
    if (tower) {
      $('#level').innerHTML =
        '<option value="">' +
        t('Выбрать этаж', 'Интихоби ошёна') +
        '</option>' +
        Array.from(
          { length: heights[tower] },
          (_, i) => '<option value="' + (i + 1) + '">' + (i + 1) + t(' этаж', ' ошёна') + '</option>'
        ).join('')
      $('#level').value = floor || ''
    }
    $('#levelHint').textContent = !floor
      ? ''
      : floor < 3
        ? t('Магазины и сервисы', 'Мағозаҳо ва хизматрасонӣ')
        : project.top && floor === heights[tower]
          ? t('Пентхаусы. Планировки уточняйте у менеджера.', 'Пентҳаусҳо. Тарҳҳоро аз менеҷер пурсед.')
          : ['B', 'V'].includes(tower)
            ? t('Демонстрационная планировка', 'Тарҳи намунавӣ')
            : t('Пример типового этажа', 'Намунаи ошёнаи маъмулӣ')
    $('#floorGo').disabled = !!floor && !available
    $('#floorGo').textContent = available
      ? t('Открыть план этажа', 'Кушодани тарҳи ошёна')
      : t('К планировкам', 'Ба тарҳҳо')
  }
  function lighting(on) {
    dark = on
    viewer.setNight(on)
    pressed($('#day'), !on)
    pressed($('#night'), on)
    $('#estate').classList.toggle('isNight', on)
  }
  $('#day').onclick = () => lighting(false)
  $('#night').onclick = () => lighting(true)
  $('#left3').onclick = () => viewer.rotate(-Math.PI / 4)
  $('#right3').onclick = () => viewer.rotate(Math.PI / 4)
  function focus(b, n) {
    tower = b
    floor = n
    viewer.focus(b, n)
    showTower()
  }
  $('#home3').onclick = () => focus(null, null)
  $('#towers').onclick = (e) => {
    if (e.target.dataset.tower) focus(e.target.dataset.tower, null)
  }
  $('#level').onchange = (e) => focus(tower, +e.target.value || null)
  $('#floorGo').onclick = () => {
    if (tower) openFloor(tower, floor)
    $('#plans').scrollIntoView()
  }
  $('#viewGo').onclick = () => {
    showView(floor ? (floor < 7 ? 0 : floor < 14 ? 1 : 2) : 1)
    $('#outlook').scrollIntoView()
  }
  const frame = $('#viewFrame')
  function showView(n) {
    band = n
    all('[data-view]').forEach((el) => pressed(el, +el.dataset.view === band))
    all('.viewPhoto').forEach((el, i) => el.classList.toggle('current', i === n))
  }
  all('[data-view]').forEach((b) => (b.onclick = () => showView(+b.dataset.view)))
  let from = null,
    pos = 50
  frame.onpointerdown = (e) => {
    frame.setPointerCapture(e.pointerId)
    from = { x: e.clientX, pos }
  }
  frame.onpointermove = (e) => {
    if (!from) return
    pos = Math.max(0, Math.min(100, from.pos + ((from.x - e.clientX) * 110) / frame.clientWidth))
    frame.style.setProperty('--pan', pos + '%')
  }
  frame.onpointercancel = frame.onpointerup = () => (from = null)
  function distance([lat, lon]) {
    const [a, b] = data.center || project.center
    const m = Math.round(Math.hypot((lat - a) * 111200, (lon - b) * 87000) / 10) * 10
    return m < 10
      ? '< 10 м'
      : m < 1000
        ? '≈ ' + m + ' м'
        : '≈ ' + (m / 1000).toFixed(1).replace('.', ',') + ' км'
  }
  function near(i) {
    active = i
    const [lat, lon, , , ru, tg, url] = places[i]
    all('[data-place]').forEach((el) => pressed(el, +el.dataset.place === i))
    $('#placeAddress').innerHTML =
      t(ru, tg) +
      ' · ' +
      esc(distance(places[i])) +
      ' · <a target="_blank" rel="noopener noreferrer" href="' +
      url +
      '">' +
      t('Источник', 'Манбаъ') +
      '</a>'
    $('#goMap').href = 'https://www.google.com/maps/search/?api=1&query=' + lat + ',' + lon
  }
  function map() {
    $('#nearby').innerHTML = places
      .map(
        (p, i) =>
          '<button data-place="' +
          i +
          '"><b>' +
          (i + 1) +
          '</b>' +
          t(p[2], p[3]) +
          '<small>' +
          esc(distance(p)) +
          '</small></button>'
      )
      .join('')
    const center = data.center || project.center
    const points = [...places, center],
      xs = points.map((p) => p[1]),
      ys = points.map((p) => p[0])
    const pos = (v, arr) => 10 + (80 * (v - Math.min(...arr))) / (Math.max(...arr) - Math.min(...arr))
    $('#pins').innerHTML = points
      .map(([lat, lon, ru, tg], i) => {
        const css = 'style="left:' + pos(lon, xs) + '%;top:' + (100 - pos(lat, ys)) + '%"'
        return i === places.length
          ? '<span class="sitePoint" ' + css + ' title="' + project.name + '">⌂</span>'
          : '<button title="' +
              t(ru, tg) +
              '" aria-label="' +
              t(ru, tg) +
              '" data-place="' +
              i +
              '" ' +
              css +
              '>' +
              (i + 1) +
              '</button>'
      })
      .join('')
    $('#distanceNote').textContent = t(
      'Схема района. Расстояния по прямой от ' +
        (data.located
          ? 'отметки комплекса.'
          : 'примерного места строительства. Точный адрес уточняйте в отделе продаж.'),
      'Нақшаи маҳалла. Масофаҳо бо хати рост аз ' +
        (data.located ? 'нуқтаи маҷмаа.' : 'ҷойи тахминии сохтмон. Суроғаи дақиқро аз шуъбаи фурӯш пурсед.')
    )
    near(active)
  }
  $('#neighborhood').onclick = (e) => {
    const b = e.target.closest('[data-place]')
    if (b) near(+b.dataset.place)
  }
  function reports() {
    const list = data.reports
    $('#reports').hidden = !list.length
    if (!list.length) return
    if ($('#reports video') && !$('#reports video').paused) return
    if (report >= list.length) report = 0
    const row = list[report]
    const media = row.kind
      ? '<' +
        (row.kind.startsWith('video/') ? 'video controls preload="metadata"' : 'img alt=""') +
        ' src="/api/media/' +
        row.id +
        '">' +
        (row.kind.startsWith('video/') ? '</video>' : '')
      : '<img loading="lazy" src="assets/' +
        (gul ? 'g19' : '10') +
        '.webp" alt=""><span>' +
        t('Визуализация', 'Тасвири намунавӣ') +
        '</span>'
    const period = (date) =>
      new Intl.DateTimeFormat(state.lang === 'ru' ? 'ru' : 'tg', {
        year: 'numeric',
        month: 'long',
        timeZone: 'UTC',
      }).format(new Date(date + '-01T00:00:00Z'))
    $('#reports').innerHTML =
      '<div class="reportMedia">' +
      media +
      '</div><div class="reportBody"><div class="kicker">' +
      period(row.month) +
      '</div><h3>' +
      (row.percent === null
        ? t('Отчёт за месяц', 'Ҳисоботи моҳона')
        : row.percent + '% ' + t('готовности', 'омодагӣ')) +
      '</h3>' +
      (row.percent !== null ? '<progress max="100" value="' + row.percent + '"></progress>' : '') +
      '<p>' +
      esc(row[state.lang]) +
      '</p><div class="reportTabs">' +
      list
        .map(
          (v, i) =>
            '<button data-report="' +
            i +
            '" aria-pressed="' +
            (i === report) +
            '">' +
            period(v.month) +
            '</button>'
        )
        .join('') +
      '</div></div>'
  }
  $('#reports').onclick = (e) => {
    if (e.target.dataset.report != null) {
      $('#reports video')?.pause()
      report = +e.target.dataset.report
      reports()
    }
  }
  function translate() {
    viewer.setLang(state.lang)
    showTower()
    lighting(dark)
    showView(band)
    map()
    reports()
  }
  return { translate, reports }
}
