import { gul } from './catalog.js'

// Orthographic model in metres, sectioned to show assemblies at successive stages.
export function mountPhases(t) {
  const el = document.querySelector('#phases')
  el.innerHTML =
    '<div class="steps"></div><div class="build"><div class="buildView"><canvas></canvas><div><button data-dir="-1">↶</button><span></span><button data-dir="1">↷</button></div></div><article aria-live="polite"></article></div><p class="terms"></p>'
  const canvas = el.querySelector('canvas'),
    ctx = canvas.getContext('2d')
  let step = 0,
    angle = 0.64,
    start,
    frame
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  function draw() {
    const W = canvas.clientWidth,
      H = canvas.clientHeight,
      d = Math.min(2, devicePixelRatio || 1)
    if (!W || !H) return
    canvas.width = W * d
    canvas.height = H * d
    ctx.scale(d, d)
    const count = step === 0 ? 0 : step === 1 ? 5 : 8
    const c = Math.cos(angle),
      s = Math.sin(angle),
      k = Math.min(W / 46, H / (count * 2.65 + 26)),
      base = H * 0.5 + k * count * 1.31
    const project = ([x, y, z]) => [
      W / 2 + (x * c - y * s) * k,
      base + ((x * s + y * c) * 0.47 - z * 0.883) * k,
    ]
    function face(points, color, line = '#1c383627') {
      ctx.beginPath()
      points.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...project(p)))
      ctx.closePath()
      ctx.lineWidth = 0.55
      ctx.fillStyle = color
      ctx.fill()
      ctx.strokeStyle = line
      ctx.stroke()
    }
    const stone = ['#f8f6ed', '#bcc6c6', '#98a9ad'],
      slab = ['#dfded4', '#8d9da0', '#77898c'],
      copper = ['#ffce89', '#c68246', '#905e38'],
      steel = ['#688080', '#39545a', '#213e45'],
      glass = ['#9bc2cb', '#6295aa', '#39647a'],
      leaf = ['#9bb78e', '#609273', '#467560']
    function box(x, y, z, w, l, h, p = stone) {
      const X = x + w,
        Y = y + l,
        Z = z + h,
        a = s > 0 ? X : x,
        b = c > 0 ? Y : y
      face(
        [
          [a, y, z],
          [a, Y, z],
          [a, Y, Z],
          [a, y, Z],
        ],
        p[2]
      )
      face(
        [
          [x, b, z],
          [X, b, z],
          [X, b, Z],
          [x, b, Z],
        ],
        p[1]
      )
      face(
        [
          [x, y, Z],
          [X, y, Z],
          [X, Y, Z],
          [x, Y, Z],
        ],
        p[0]
      )
    }
    box(-16, -13, -1.2, 32, 26, 1, step === 4 ? ['#bfd5a8', '#8aa782', '#799779'] : slab)
    face(
      [
        [-11, -8, 0],
        [11, -8, 0],
        [14 + count, 5, 0],
        [2 + count, 10, 0],
        [-9, 8, 0],
      ],
      '#1e393931'
    )
    box(-11, -8, -0.2, 22, 16, 0.8)
    const trees = [
      [-14, -8],
      [13, -9],
      [14, 6],
      [-13, 9],
      [-9, 11],
      [9, 11],
    ]
    function garden(front) {
      if (step !== 4) return
      for (const [x, y] of trees)
        if (x * s + y * c > 0 === front) {
          box(x, y, 0, 0.28, 0.28, 2, copper)
          box(x - 1, y - 1, 1.55, 2.3, 2.3, 2.7, leaf)
          box(x - 0.65, y - 0.65, 4.25, 1.6, 1.6, 0.9, leaf)
        }
    }
    if (!step) {
      for (let x = -10; x <= 10; x++) box(x, -7, 0.6, 0.06, 14, 0.09, copper)
      for (let y = -7; y <= 7; y++) box(-10, y, 0.69, 20, 0.06, 0.09, steel)
      for (const x of [-9, 0, 9])
        for (const y of [-6, 0, 6]) for (const u of [0, 0.5]) box(x + u, y, 0.7, 0.13, 0.14, 2, copper)
    }
    if (step === 4) {
      box(-2, -13, 0, 4, 26, 0.04)
      box(-16, -2, 0, 32, 4, 0.04)
    }
    garden(false)
    for (let f = 0; f < count; f++) {
      const z = 0.6 + 3 * f
      box(-3, -2, z, 6, 4, 2.8, slab)
      const columns = []
      for (let x = -9; x <= 9; x += 3) for (let y = -6; y <= 6; y += 3) columns.push([x, y])
      columns.sort(([x, y], [X, Y]) => (x - X) * s + (y - Y) * c)
      for (const [x, y] of columns)
        box(x - 0.28, y - 0.28, z, 0.56, 0.56, 2.8, step === 1 && f === 4 ? copper : stone)
      if (step > 1) {
        for (let side of [0, 1]) {
          const end = side ? 6 : 9,
            bound = side ? (s > 0 ? 9 : -9) : c > 0 ? 6 : -6
          for (let i = -end; i < end; i += 3) {
            function panel(x, h, w, l, p) {
              box(side ? bound - 0.15 : x, side ? x : bound - 0.15, z + h, side ? 0.3 : w, side ? w : 0.3, l, p)
            }
            const p = gul ? ['#f7efe2', '#deccb7', '#b69e87'] : stone
            panel(i, 0, 3, 0.64, p)
            panel(i + 0.3, 0.64, 2.4, 1.96, step === 2 ? steel : glass)
            panel(i + 0.28, 2.6, 2.44, 0.2, p)
            if (step >= 3) panel(i + 1.46, 0.64, 0.08, 1.96, steel)
            panel(i - 0.24, 0, 0.48, 2.85, p)
          }
        }
      }
      box(-9.5, -6.5, z + 2.8, 19, 13, 0.2, step === 1 ? slab : stone)
    }
    const roof = 0.6 + count * 3
    if (step >= 3) {
      box(-2, -2, roof, 4, 4, 2, slab)
      for (const x of [-8, 4]) for (let i = -4; i < 4; i += 2) box(x, i, roof, 3.8, 1.85, 0.45, steel)
      box(-4, -5, roof, 0.22, 10, 0.3, copper)
      box(-4, 4, roof, 7, 0.22, 0.3, copper)
    }
    garden(true)
  }
  function turn(by) {
    cancelAnimationFrame(frame)
    const old = angle,
      stamp = performance.now()
    function next(now) {
      const v = reduce.matches ? 1 : Math.min(1, Math.max(0, (now - stamp) / 600))
      angle = old + by * (1 - (1 - v) ** 3)
      draw()
      if (v < 1) frame = requestAnimationFrame(next)
    }
    frame = requestAnimationFrame(next)
  }
  canvas.onpointerdown = (e) => {
    cancelAnimationFrame(frame)
    canvas.setPointerCapture(e.pointerId)
    start = { x: e.clientX, a: angle }
  }
  canvas.onpointermove = (e) => {
    if (start) {
      angle = start.a + (e.clientX - start.x) / 100
      draw()
    }
  }
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      () => {
        start = null
      }
  el.onclick = (e) => {
    if (e.target.dataset.step !== undefined) {
      step = +e.target.dataset.step
      translate()
      turn(0.48)
    }
    if (e.target.dataset.dir) turn((+e.target.dataset.dir * Math.PI) / 4)
  }
  new ResizeObserver(draw).observe(canvas)
  function translate() {
    const rows = [
      [
        t('Фундамент', 'Таҳкурсӣ'),
        t('Стальная арматура и бетон', 'Арматураи пӯлодӣ ва бетон'),
        t(
          'Сначала собирают арматурный каркас. До заливки проверяют шаг стержней и толщину защитного слоя. Прочность бетона оценивают по контрольным образцам.',
          'Аввал қафаси арматураро месозанд. Пеш аз бетонрезӣ фосилаи милаҳо ва ғафсии қабати муҳофизатиро месанҷанд. Мустаҳкамии бетон бо намунаҳо санҷида мешавад.'
        ),
      ],
      [
        t('Каркас', 'Сутунҳо'),
        t('Монолитный железобетон', 'Оҳанубетони яклухт'),
        t(
          'Колонны, стены и перекрытия образуют каркас дома. На каждом уровне сверяют размеры с проектом и проверяют вертикальность опор.',
          'Сутунҳо, деворҳо ва фаршҳо сохтори биноро ташкил мекунанд. Дар ҳар ошёна андозаҳо ва амудии такягоҳҳоро месанҷанд.'
        ),
      ],
      [
        t('Фасад', 'Намои бино'),
        t('Газоблок, алюминий и стеклопакеты', 'Газоблок, алюминий ва шишабандӣ'),
        t(
          'После кладки стен монтируют окна и облицовку. При проверке качества обращают внимание на крепления фасада и герметичность оконных швов.',
          'Пас аз деворчинӣ тирезаҳо ва рӯйпӯшро насб мекунанд. Сифати пайвандҳои намо ва маҳкамии дарзҳои тирезаро месанҷанд.'
        ),
      ],
      [
        t('Коммуникации', 'Шабакаҳо'),
        t('Трубы, медный кабель и солнечные панели', 'Қубурҳо, сими мисин ва панелҳои офтобӣ'),
        t(
          'Прокладывают водоснабжение, электричество и отопление. Перед отделкой проверяют герметичность труб и работу оборудования.',
          'Об, барқ ва гармидиҳиро васл мекунанд. Пеш аз ороиш маҳкамии қубурҳо ва кори таҷҳизотро месанҷанд.'
        ),
      ],
      [
        t('Двор', 'Ҳавлӣ'),
        t('Тротуарная плитка и резиновое покрытие', 'Сафолакҳои роҳрав ва рӯйпӯши резинӣ'),
        t(
          'Во дворе обустраивают дорожки и игровые зоны, высаживают деревья. Проверяют отвод воды с дорожек и крепление игровых конструкций.',
          'Дар ҳавлӣ роҳраву майдончаҳо месозанд ва дарахт мешинонанд. Ҷараёни об ва устувории таҷҳизоти бозиро месанҷанд.'
        ),
      ],
    ]
    const row = rows[step]
    el.querySelector('.steps').innerHTML = rows
      .map(
        ([v], i) =>
          '<button data-step="' +
          i +
          '" aria-pressed="' +
          (i === step) +
          '">0' +
          (i + 1) +
          '  /  ' +
          v +
          '</button>'
      )
      .join('')
    el.querySelector('article').innerHTML =
      '<div class="kicker">' +
      t('Пример этапа', 'Намунаи марҳила') +
      ' · 0' +
      (step + 1) +
      ' / 05</div><h3>' +
      row[0] +
      '</h3><strong>' +
      row[1] +
      '</strong><p>' +
      row[2] +
      '</p>'
    el.querySelector('.buildView span').textContent = t('Поверните модель', 'Макетро гардонед')
    for (const b of el.querySelectorAll('[data-dir]'))
      b.setAttribute(
        'aria-label',
        b.dataset.dir === '1' ? t('Повернуть вправо', 'Ба рост') : t('Повернуть влево', 'Ба чап')
      )
    canvas.setAttribute('aria-label', '3D · ' + row[0])
    el.querySelector('.terms').textContent = t(
      'Условная модель в разрезе. Этапы, материалы и проверки показаны для примера. Уточняйте фактическую готовность и спецификации в отделе продаж.',
      'Макети шартӣ дар буриш. Марҳилаҳо, масолеҳ ва санҷишҳо намунавӣ мебошанд. Омодагии воқеӣ ва хусусиятҳоро аз шуъбаи фурӯш пурсед.'
    )
    draw()
  }
  return { translate }
}
