// Orthographic architectural illustration. World units are illustrative metres,
// independent of the CAD sheets. Textures are cached at the two lighting endpoints.
const TAU = Math.PI * 2,
  rad = TAU / 360,
  ivory = '#f5ead5',
  ink = '#162c2e',
  gold = '#f1cf91'
const { sin, cos, abs, min, max, round } = Math
const clamp = (x, a, b) => max(a, min(b, x))
function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
function paint(g, x, y, w, h, c) {
  g.fillStyle = c
  g.fillRect(x, y, w, h)
}
function disc(g, x, y, rx, ry, c) {
  g.fillStyle = c
  g.beginPath()
  g.ellipse(x, y, rx, ry, 0, 0, TAU)
  g.fill()
}
function path(g, points, fill, stroke, width = 1) {
  g.beginPath()
  for (const [x, y] of points) g.lineTo(x, y)
  if (fill) {
    g.closePath()
    g.fillStyle = fill
    g.fill()
  }
  if (stroke) {
    g.strokeStyle = stroke
    g.lineWidth = width
    g.stroke()
  }
}
function glow(g, x, y, r, inner, outer) {
  const c = g.createRadialGradient(x, y, 0, x, y, r)
  c.addColorStop(0, inner)
  c.addColorStop(1, outer)
  disc(g, x, y, r, r, c)
}
function vertical(g, h, a, b) {
  const c = g.createLinearGradient(0, 0, 0, h)
  c.addColorStop(0, a)
  c.addColorStop(1, b)
  return c
}
function texture(w, h, draw) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d'))
  return el
}
function facade(cols, floors, dark, side) {
  const rand = seeded(442 + cols + floors)
  const u = 44,
    v = 50,
    w = u * cols,
    h = v * floors
  return texture(w, h, (g) => {
    const frame = dark ? '#716858' : '#e0d1b8',
      stone = dark ? '#484440' : '#b8a58e'
    paint(g, 0, 0, w, h, stone)
    for (let i = 0; i < cols; i++) {
      const x = i * u,
        recess = i % 4 === 2 || i % 4 === 1
      paint(g, x, 0, u, h, recess ? (dark ? '#282d32' : '#5e5650') : frame)
      for (let j = 0; j < floors - 2; j++) {
        const y = j * v,
          top = j === 0,
          light = rand() < 0.41,
          patina = rand(),
          curtain = rand()
        const sill = recess ? 1 : 5,
          ww = u - sill * 2
        if (!recess) {
          paint(g, x, y, u, 0.85, stone)
          paint(g, x + 3, y + 2, u - 6, 0.8, dark ? '#8f7960' : '#f0e5d3')
        }
        paint(g, x + sill - 1, y + 3, ww + 2, 44, dark ? '#171d24' : '#463e34')
        paint(g, x + sill, y + 4, ww, 42, dark ? '#18242e' : '#292d31')
        const sky = dark
          ? light
            ? patina < 0.5
              ? '#ffc674'
              : '#fcda96'
            : '#40556d'
          : patina < 0.5
            ? '#83959b'
            : '#9bacae'
        const base = dark ? (light ? '#a65f36' : '#1f2d41') : '#313c43'
        paint(g, x + sill + 2, y + 7, ww - 4, 36, sky)
        paint(g, x + sill + 2, y + 15, ww - 4, 28, base)
        paint(g, x + sill + 2, y + 15, ww - 4, 16, sky + '77')
        if (dark && light) glow(g, x + u / 2, y + 16, 23, '#ffdaa994', '#f99b4500')
        if (curtain < 0.6)
          paint(
            g,
            x + sill + 2,
            y + 7,
            round(ww * (0.15 + curtain * 0.7)),
            36,
            dark && light ? '#ffda9b99' : dark ? '#8b817353' : '#c7c2b6ad'
          )
        const bar = dark ? '#1a202b' : '#363635'
        paint(g, x + u / 2 - 1, y + 6, 2, 38, bar)
        paint(g, x + sill + 1, y + 17, ww - 2, 1.5, bar)
        if (recess) {
          paint(g, x, y + 31, u, 17, dark ? '#101f3066' : '#39444b88')
          paint(g, x, y + 30, u, 2, bar)
          for (let k = 0; k < 6; k++) paint(g, x + (k * u) / 6, y + 30, 1, 17, bar)
          paint(g, x, y + 46, u, 4, top ? frame : stone)
        }
        if (j % 5 === 0 && !top) paint(g, x, y, u, 2, stone)
      }
    }
    // Double-height glazed retail podium with canopies.
    const base = h - 2 * v
    paint(g, 0, base, w, 2 * v, dark ? '#232327' : '#56504a')
    for (let i = 0; i < cols; i++) {
      const x = i * u
      paint(g, x + 4, base + 6, u - 6, 91, dark ? '#af7643' : '#394549')
      paint(g, x + 6, base + 7, u - 9, 38, dark ? '#ffd795' : '#687578')
      paint(g, x + 5, base + 64, u - 8, 33, dark ? '#ffca79' : '#41494c')
      paint(g, x + u / 2, base + 5, 2, 93, '#383433')
      paint(g, x - 1, base + 3, 6, 96, frame)
      paint(g, x + 4, base + 49, u - 3, 14, dark ? '#42311f' : '#493a32')
      paint(g, x + 11, base + 53, u - 17, 2.6, dark ? '#ffdfa7' : ivory)
    }
    for (let i = 0; i <= cols; i += 2) {
      const x = i * u
      paint(g, x - 5, 0, 13, h, dark ? '#544c42' : '#877968')
      paint(g, x - 6, 0, 10, h, frame)
      paint(g, x - 6, 0, 2, h, dark ? '#ac875c' : '#f8ecda')
      if (dark && i % 4 === 0) paint(g, x - 5, 0, 1.7, h - 4, '#f2c384')
    }
    for (const y of [0, base - 6, base + 43, h - 4]) {
      paint(g, 0, y, w, 6, frame)
      paint(g, 0, y + 6, w, 3, '#170e0750')
      paint(g, 0, y, w, 2, dark ? '#d5ac74' : '#fff4dc')
    }
    paint(g, 0, 0, w, h, side ? (dark ? '#07112836' : '#23150844') : dark ? '#0f274514' : '#fbeaaf0c')
    paint(g, 0, 0, w, h, vertical(g, h, '#090e2300', dark ? '#05090b1c' : '#060a1138'))
  })
}
function treeTexture(type, dark) {
  const seed = seeded(72 + type)
  return texture(132, 174, (g) => {
    const hues = [
      ['#304b3b', '#638056', '#9eaf6d'],
      ['#334934', '#788743', '#b7b767'],
      ['#674f2d', '#aa7d39', '#dbb564'],
      ['#243e35', '#507053', '#95a565'],
    ]
    const [a, b, c] = dark ? ['#102129', '#24423d', '#556147'] : hues[type]
    paint(g, 61, 75, 10, 99, dark ? '#151b20' : '#694d34')
    paint(g, 63, 71, 3, 100, dark ? '#393229' : '#99734b')
    path(
      g,
      [
        [35, 83],
        [66, 132],
        [89, 100],
      ],
      null,
      dark ? '#1c2522' : '#674a33',
      5
    )
    const n = type === 3 ? 35 : 54
    for (let j = 0; j < n; j++) {
      const v = j / n,
        phi = j * 2.4,
        spread = (type === 3 ? (1 - v) * 0.83 : Math.sqrt(1 - (v * 2 - 1) ** 2)) * (0.55 + 0.45 * seed())
      const x = 66 + cos(phi) * spread * 46,
        y = 103 - 83 * v + sin(phi) * spread * 21,
        r = 12 + seed() * 8
      const fill = g.createRadialGradient(x - 5, y - 7, 1, x, y, r)
      fill.addColorStop(0, v > 0.5 ? c : b)
      fill.addColorStop(0.72, v > 0.5 ? b : a)
      fill.addColorStop(1, a)
      disc(g, x, y, r, r, fill)
      for (let k = 0; k < 12; k++)
        disc(g, x + (seed() - 0.5) * r * 1.6, y + (seed() - 0.75) * r * 1.2, seed() * 3, seed() * 3, c + '70')
    }
  })
}
function layout() {
  const scenery = [],
    random = seeded(55313)
  const plant = (x, y, h = 5 + random() * 4) =>
    scenery.push({ kind: 'tree', x, y, h, t: Math.floor(random() * 4) })
  for (let i = -67; i <= 67; i += 6.5) {
    plant(i, -55 + random() * 2)
    if (abs(i) > 7) plant(i, 54 + random() * 2)
  }
  for (let i = -44; i <= 44; i += 6) {
    plant(-69 + random() * 2, i)
    plant(69 - random() * 2, i)
  }
  for (const s of [-1, 1]) {
    for (let j = -39; j <= 39; j += 9) plant(s * (19 + random() * 3), j, 4 + random() * 4)
    for (let i = -2; i <= 2; i++) plant(s * (40 + i * 7), -7, 4 + random() * 3)
    for (let j = -4; j <= 4; j++) {
      scenery.push({ kind: 'lamp', x: s * 14, y: j * 10, h: 4 })
      if (j % 2) scenery.push({ kind: 'bench', x: s * 11, y: j * 10 + 2 })
    }
    for (let j = 0; j < 26; j++) {
      if (random() < 0.4) continue
      scenery.push({ kind: 'car', x: -60 + j * 4.75, y: s * 47, t: Math.floor(random() * 6) })
    }
  }
  return scenery
}
function ground(dark, trees, blocks) {
  const d = 10,
    w = 152,
    h = 124
  return texture(w * d, h * d, (g) => {
    g.scale(d, d)
    g.translate(w / 2, h / 2)
    const grass = dark ? '#203a39' : '#94a772',
      walk = dark ? '#656462' : '#e3d8bf',
      rd = dark ? '#263138' : '#687073'
    paint(g, -76, -62, 152, 124, dark ? '#263234' : '#d1ccb9')
    paint(g, -75, -61, 150, 122, grass)
    paint(g, -66, -52, 132, 104, rd)
    paint(g, -61, -43, 122, 86, walk)
    for (let i = -60; i < 62; i += 4.75) {
      for (const s of [-1, 1]) {
        paint(g, i - 2.3, s * 47 - 2.7, 0.11, 5.4, '#e8e0cb98')
        paint(g, i, s * 50.7, 2, 0.12, '#faf0c9bb')
      }
    }
    for (let j = -50; j < 51; j += 5) for (const s of [-1, 1]) paint(g, s * 63.5, j, 0.14, 2.4, '#fff4dfaf')
    paint(g, -4, 42, 8, 20, walk)
    for (let j = 0; j < 9; j++) paint(g, -2.6 + j * 0.6, 45, 0.29, 5, dark ? '#bbb8a9' : '#fff4e2')
    for (const s of [-1, 1]) {
      paint(g, s * 19 - 5.6, -42, 11.2, 84, grass)
      paint(g, s * 43 - 17.8, -14, 35.6, 28, grass)
      paint(g, s * 43 - 18, -3, 36, 6, walk)
      paint(g, s * 19 - 6, -3, 12, 6, walk)
      for (let i = -2; i <= 2; i++) paint(g, s * 43 + i * 8 - 0.1, -3, 0.2, 6, '#ab9b8444')
    }
    // Fenced sports court, two play surfaces and a connecting promenade.
    paint(g, -10.5, -17.25, 21, 33, dark ? '#2c464e' : '#4b8083')
    paint(g, -9.3, -16, 18.6, 30.5, dark ? '#663e35' : '#bb694d')
    g.strokeStyle = dark ? '#dfbd8b' : '#e9e4d5'
    g.lineWidth = 0.18
    g.strokeRect(-9, -15.7, 18, 30)
    g.beginPath()
    g.arc(0, -0.7, 3.4, 0, TAU)
    g.stroke()
    path(
      g,
      [
        [-9, -0.7],
        [9, -0.7],
      ],
      null,
      g.strokeStyle,
      0.18
    )
    for (const s of [-1, 1]) {
      const cy = 29 * s
      g.strokeRect(-2.6, -0.7 + 9 * s, 5.2, 6 * s)
      if (s < 0 && blocks.some((b) => b.id === 'D')) continue
      for (const [r, c] of [
        [10, '#458595'],
        [8, '#dfae59'],
        [5.8, '#b76550'],
        [2, '#edc776'],
      ]) {
        disc(g, 0, cy, r, r, c)
      }
    }
    const rand = seeded(117)
    for (let i = 0; i < 42000; i++)
      paint(g, rand() * 152 - 76, rand() * 124 - 62, 0.16, 0.16, rand() > 0.5 ? '#fff7e11a' : '#1c1f1215')
    if (dark) paint(g, -76, -62, 152, 124, '#0614294c')
    for (const b of blocks) {
      const { x, y } = b,
        dx = dark ? 5 : 16,
        dy = dark ? -6 : -21
      path(
        g,
        [
          [x - 17, y + 11],
          [x - 17, y - 11],
          [x - 17 + dx, y - 11 + dy],
          [x + 17 + dx, y - 11 + dy],
          [x + 17 + dx, y + 11 + dy],
          [x + 17, y + 11],
        ],
        dark ? '#02050b68' : '#28292340'
      )
      g.shadowColor = '#14170c8a'
      g.shadowBlur = 34
      paint(g, x - 17.2, y - 11.2, 34.4, 22.4, '#222b2090')
      g.shadowBlur = 0
    }
    for (const o of trees) {
      const { x, y, h, kind } = o
      if (kind === 'tree') {
        g.save()
        g.translate(x + h * 0.25, y - h * 0.32)
        g.rotate(-0.85)
        disc(g, 0, 0, h * 0.68, h * 0.28, '#111d1948')
        g.restore()
        glow(g, x, y, h * 0.56, '#0b1c1895', '#151d1600')
      }
      if (kind === 'lamp' && dark) glow(g, x, y, 7, '#ffc77999', '#ffac4400')
      if (kind === 'car') disc(g, x + 0.3, y, 1.8, 2.7, '#17211d70')
    }
  })
}
export function mountComplex(
  canvas,
  { onPick = () => {}, heights = { A: 22, B: 18, V: 18, G: 22 }, night = false, lang = 'ru' } = {}
) {
  const ctx = canvas.getContext('2d')
  const names = { A: 'А', B: 'Б', V: 'В', G: 'Г', D: 'Д', E: 'Е', J: 'Ж' }
  const blocks = (
    heights.D
      ? [
          ['D', 38, -30],
          ['E', -2, -30],
          ['J', -42, 3],
        ]
      : [
          ['A', -43, 30],
          ['B', -43, -30],
          ['V', 43, -30],
          ['G', 43, 30],
        ]
  ).map(([id, x, y]) => ({ id, x, y, kind: 'block', h: heights[id] * 3, n: heights[id] }))
  const trees = layout().filter((o) => !blocks.some((b) => abs(b.x - o.x) < 18 && abs(b.y - o.y) < 12)),
    objects = [...trees, ...blocks]
  for (const s of heights.D ? [1] : [-1, 1]) objects.push({ kind: 'play', x: 0, y: 29 * s })
  const cache = new Map(),
    get = (key, fn) => {
      if (!cache.has(key)) cache.set(key, fn())
      return cache.get(key)
    }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let W, H, dpr, scale, c, s, tilt, up, ox, oy
  let angle = 0.398,
    goal = 0.49,
    zoom = 0,
    dx = 0,
    dy = 0,
    hFocus = 0,
    selected = null,
    level = null,
    hover = null
  let light = night ? 1 : 0,
    targetLight = light,
    previous = 0,
    frame = 0,
    motion = 0,
    drag = null,
    dead = false
  let hits = [],
    dotLabels = []
  const proj = (x, y, z = 0) => [ox + (x * c - y * s) * scale, oy + ((x * s + y * c) * tilt - z * up) * scale]
  const depth = (o) => o.x * s + o.y * c
  const rect = (x, y, z, w, h) => [
    proj(x - w / 2, y - h / 2, z),
    proj(x + w / 2, y - h / 2, z),
    proj(x + w / 2, y + h / 2, z),
    proj(x - w / 2, y + h / 2, z),
  ]
  function plane(p, q, r, img) {
    ctx.save()
    ctx.transform(
      (q[0] - p[0]) / img.width,
      (q[1] - p[1]) / img.width,
      (r[0] - p[0]) / img.height,
      (r[1] - p[1]) / img.height,
      p[0],
      p[1]
    )
    ctx.drawImage(img, 0, 0)
    ctx.restore()
  }
  function sides(x, y, z, w, l, h, top, front, right) {
    const hi = rect(x, y, z + h, w, l),
      lo = rect(x, y, z, w, l)
    for (const [a, b, col] of [c > 0 ? [3, 2, front] : [1, 0, front], s > 0 ? [2, 1, right] : [0, 3, right]]) {
      path(ctx, [hi[a], hi[b], lo[b], lo[a]], col)
    }
    path(ctx, hi, top)
  }
  function blendPlane(p, q, r, key, make) {
    if (light < 1)
      plane(
        p,
        q,
        r,
        get(key + 'D', () => make(false))
      )
    if (light > 0) {
      ctx.globalAlpha = light
      plane(
        p,
        q,
        r,
        get(key + 'N', () => make(true))
      )
      ctx.globalAlpha = 1
    }
  }
  function drawTower(o) {
    const { x, y, id, h, n } = o,
      dim = light > 0.55
    const lo = rect(x, y, 0, 34, 22),
      hi = rect(x, y, h, 34, 22)
    const active = selected === o,
      pickFloor = active && level
    if (active || hover?.o === o) {
      const base = rect(x, y, 0.2, 36, 24)
      path(ctx, base, active ? '#dbb060' : '#fff6da', gold, 1)
    }
    for (const [a, b, cols] of [c > 0 ? [3, 2, 12] : [1, 0, 12], s > 0 ? [2, 1, 8] : [0, 3, 8]]) {
      const p = hi[a],
        q = hi[b],
        r = lo[a],
        v = lo[b]
      if (abs(p[0] - q[0]) < 0.25) continue
      const pts = [p, q, v, r]
      path(ctx, pts, dim ? '#393840' : '#ac9c87')
      blendPlane(p, q, r, n + '-' + cols, (d) => facade(cols, n, d, cols === 8))
      if (selected && !active) path(ctx, pts, dim ? '#16263845' : '#e6e2d455')
      if (active || hover?.o === o) path(ctx, [r, p, q, v], null, active ? gold : '#fff7e2', 1.5)
      const marked = hover?.o === o && active ? hover.floor : null
      for (const f of [...new Set([pickFloor, marked])]) {
        if (!f) continue
        const dz = (r[1] - p[1]) / n,
          k = dz * (f - 1)
        const pt = (e, d) => [e[0], e[1] - d]
        path(
          ctx,
          [pt(r, k), pt(v, k), pt(v, k + dz), pt(r, k + dz)],
          f === pickFloor ? '#25ca83bd' : '#fff5b573',
          f === pickFloor ? '#b5fae0' : gold,
          1
        )
      }
      hits.push({ o, p, q, r, pts })
    }
    path(ctx, hi, dim ? '#21363b' : '#385959', dim ? '#ecb66d' : ivory, max(1, scale * 0.38))
    hits.push({ o, pts: hi })
    // Parapet, rooftop staircases and photovoltaic arrays.
    const roof = []
    for (const a of [-1, 1])
      for (const b of [-1, 1]) roof.push({ x: x + a * 10.9, y: y + b * 5.5, solar: true })
    roof.push({ x, y: y - 4 }, { x, y: y + 5 })
    roof.sort((a, b) => depth(a) - depth(b))
    for (const item of roof) {
      const { x, y, solar } = item
      if (solar) {
        sides(x, y, h, 8, 5, 0.6, dim ? '#1a253a' : '#36465c', '#263143', '#24304a')
        for (let i = -3; i <= 3; i += 1.5)
          path(ctx, [proj(x + i, y - 2.5, h + 0.6), proj(x + i, y + 2.5, h + 0.6)], null, '#afcde07a', 0.55)
        path(ctx, [proj(x - 4, y, h + 0.6), proj(x + 4, y, h + 0.6)], null, '#bdd2e191', 0.6)
      } else {
        sides(
          x,
          y,
          h,
          7.8,
          5.7,
          2.9,
          dim ? '#4a4840' : '#ede4ce',
          dim ? '#76624a' : '#ddceb5',
          dim ? '#473e38' : '#ad9e89'
        )
        path(ctx, rect(x, y, h + 3, 6.5, 4.5), dim ? '#273439' : '#7c8a83')
        for (let i = -1; i <= 1; i++)
          sides(x + i * 1.8, y, h + 3, 1.3, 2.5, 0.36, dim ? '#565554' : '#d2cbb3', '#676962', '#51544f')
      }
    }
    const edge = hi.reduce((a, b) => (a[1] < b[1] ? a : b))
    dotLabels.push({ o, base: proj(x, y, h + 1), x: proj(x, y)[0], y: edge[1] - 21, active })
  }
  function sceneObject(o) {
    const { x, y, h, t, kind } = o
    const [u, v] = proj(x, y),
      dim = light > 0.55
    if (kind === 'block') return drawTower(o)
    if (kind === 'tree') {
      const size = scale * h
      for (const dark of [false, true]) {
        if (dark ? !light : light === 1) continue
        ctx.globalAlpha = dark ? light : 1
        ctx.drawImage(
          get('tree' + t + dark, () => treeTexture(t, dark)),
          u - size * 0.38,
          v - size,
          size * 0.76,
          size
        )
      }
      ctx.globalAlpha = 1
    } else if (kind === 'car') {
      const tone = ['#b1b4b3', '#ddd4c4', '#843b31', '#e9e3d1', '#36424a', '#242d2f'][t]
      sides(x, y, 0.08, 1.95, 4.45, 0.86, dim ? '#43434a' : tone, '#3b3f43', '#363739')
      sides(x, y, 0.94, 1.85, 2.6, 0.63, dim ? '#263042' : tone, '#273538', '#182126')
    } else if (kind === 'lamp') {
      const [p, q] = proj(x, y, h)
      path(
        ctx,
        [
          [u, v],
          [p, q],
        ],
        null,
        '#3d4743',
        max(0.65, scale * 0.13)
      )
      if (light) {
        ctx.globalAlpha = light
        glow(ctx, p, q, scale * 3, '#ffd88eb0', '#ff9a3e00')
        ctx.globalAlpha = 1
      }
      disc(ctx, p, q, scale * 0.57, scale * 0.34, light > 0.2 ? '#fff2be' : '#efe3ca')
    } else if (kind === 'bench') {
      sides(x, y, 0.25, 1, 3, 0.55, '#c89053', '#734e35', '#976045')
    } else if (kind === 'play') {
      for (const dx of [-3, 3]) {
        for (const i of [-1, 1])
          path(ctx, [proj(dx + i, y, 0.2), proj(dx + i, y, 3.5)], null, '#36494a', scale * 0.3)
        sides(dx, y, 1, 2.5, 2.5, 0.4, '#ebb04f', '#e09539', '#945428')
        sides(dx, y, 3.4, 3, 2.4, 0.5, '#e38d4d', '#a1523a', '#723f30')
      }
      path(ctx, [proj(-3, y, 1.4), proj(3, y, 1.4)], null, '#31758c', scale * 0.65)
    }
  }
  function label(marker) {
    const { o, x, y, active, base } = marker
    const picked = active && level,
      txt = names[o.id] + (picked ? ' · ' + level : '')
    const w = picked ? 62 : 34,
      r = 16
    const px = clamp(x, w / 2 + 5, W - w / 2 - 5),
      py = clamp(y, r + 4, H - r - 5)
    if (selected && !active && (x < 0 || x > W || y < 0 || y > H)) return
    path(ctx, [base, [px, py]], null, ink, 2.4)
    path(ctx, [base, [px, py]], null, gold, 1.15)
    const selectedColor = active || hover?.o === o
    ctx.save()
    ctx.shadowColor = '#071b2138'
    ctx.shadowBlur = 6
    ctx.shadowOffsetY = 2
    ctx.beginPath()
    ctx.roundRect(px - w / 2, py - r, w, r * 2, r)
    ctx.fillStyle = selectedColor ? gold : ink
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.shadowOffsetY = 0
    ctx.strokeStyle = selectedColor ? ink : gold
    ctx.lineWidth = 1.2
    ctx.stroke()
    ctx.fillStyle = selectedColor ? ink : '#fff7e5'
    ctx.font = 'bold 14px Inter, Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(txt, px, py + 0.6)
    ctx.restore()
    hits.push({
      o,
      pts: [
        [px - w / 2 - 4, py - 21],
        [px + w / 2 + 4, py - 21],
        [px + w / 2 + 4, py + 21],
        [px - w / 2 - 4, py + 21],
      ],
    })
  }
  function render() {
    if (!W || !H) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    c = cos(angle)
    s = sin(angle)
    const elev = (33 - 14 * zoom) * rad
    tilt = sin(elev)
    up = cos(elev)
    const groundMax = (76 * abs(s) + 62 * abs(c)) * tilt + 2 * up
    const high = max(
      groundMax,
      ...blocks.map((b) => (17 * abs(s) + 11 * abs(c) - depth(b)) * tilt + (b.h + 1) * up)
    )
    const overview = min((W - 16) / (152 * abs(c) + 124 * abs(s) + 3), (H - 61) / (high + groundMax))
    const zoomed = min((W - 38) / 57, (H - 80) / (max(54, hFocus) * up + 43 * tilt))
    scale = max(0.25, overview * (1 - zoom) + zoomed * zoom)
    ox = W / 2 - (dx * c - dy * s) * scale
    oy =
      H / 2 +
      14 +
      ((high - groundMax) * 0.5 * (1 - zoom) + hFocus * up * zoom * 0.5 - (dx * s + dy * c) * tilt) * scale
    const bg = vertical(ctx, H, '#f6f5ee', '#dedfd3')
    paint(ctx, 0, 0, W, H, bg)
    if (light) {
      ctx.globalAlpha = light
      paint(ctx, 0, 0, W, H, vertical(ctx, H, '#162e41', '#091823'))
      ctx.globalAlpha = 1
    }
    hits = []
    dotLabels = []
    const lo = rect(0, 0, -2, 152, 124),
      hi = rect(0, 0, 0, 152, 124)
    if (zoom < 0.96) {
      ctx.save()
      ctx.shadowColor = '#101c2050'
      ctx.shadowBlur = scale * 6
      ctx.shadowOffsetY = scale * 2
      path(ctx, lo, ink)
      ctx.restore()
    }
    sides(
      0,
      0,
      -2,
      152,
      124,
      2,
      light > 0.5 ? '#213637' : '#ccc3ac',
      light > 0.5 ? '#27373b' : '#b1a995',
      light > 0.5 ? '#101d24' : '#908773'
    )
    blendPlane(hi[0], hi[1], hi[3], 'site', (d) => ground(d, trees, blocks))
    objects.sort((a, b) => depth(a) - depth(b))
    for (const item of objects) {
      if (
        selected &&
        zoom > 0.74 &&
        item.kind === 'block' &&
        item !== selected &&
        depth(item) > depth(selected)
      ) {
        // Cut away the obstructing near tower when orbiting a chosen floor.
        const [cx] = proj(item.x, item.y),
          [fx] = proj(selected.x, selected.y)
        const distance = abs(cx - fx) / (scale * (34 * abs(c) + 22 * abs(s)))
        if (distance < 1.1) {
          const pts = rect(item.x, item.y, 0.1, 34, 22)
          path(ctx, pts, '#12353045', '#ffe6ad', 1)
          continue
        }
      }
      sceneObject(item)
    }
    dotLabels.sort((a, b) => Number(a.active) - Number(b.active))
    for (const marker of dotLabels) label(marker)
  }
  function hit(x, y) {
    for (let i = hits.length - 1; i >= 0; i--) {
      const item = hits[i],
        { pts, p, q, r, o } = item
      let inside = false
      for (let j = 0, k = pts.length - 1; j < pts.length; k = j++) {
        const [a, b] = pts[j],
          [u, v] = pts[k]
        if (b > y !== v > y && x < ((u - a) * (y - b)) / (v - b) + a) inside = !inside
      }
      if (inside) {
        let floor = null
        if (o === selected && p && zoom > 0.4) {
          const top = p[1] + ((x - p[0]) * (q[1] - p[1])) / (q[0] - p[0])
          floor = clamp(Math.ceil(o.n * (1 - (y - top) / (r[1] - p[1]))), 1, o.n)
        }
        return { o, floor }
      }
    }
    return null
  }
  function animate(t) {
    frame = 0
    if (dead) return
    const dt = clamp(t - previous || 16, 5, 48)
    previous = t
    let changed = false
    const step = (v, to, k = 120) => {
      if (reduce.matches || abs(to - v) < 0.001) return to
      changed = true
      return v + (to - v) * (1 - Math.exp(-dt / k))
    }
    if (!drag && abs(motion) > 0.00004 && !reduce.matches) {
      goal += motion * dt
      motion *= Math.exp(-dt / 180)
      changed = true
    }
    angle = drag ? goal : step(angle, goal)
    light = step(light, targetLight, 175)
    zoom = step(zoom, selected ? 1 : 0)
    dx = step(dx, selected?.x || 0)
    dy = step(dy, selected?.y || 0)
    if (selected) hFocus = selected.h
    render()
    if (changed) schedule()
  }
  function schedule() {
    if (!dead && !frame) frame = requestAnimationFrame(animate)
  }
  function size() {
    W = canvas.clientWidth
    H = canvas.clientHeight
    if (!(W && H)) return
    dpr = min(devicePixelRatio || 1, 2, 2100 / max(W, H))
    canvas.width = round(W * dpr)
    canvas.height = round(H * dpr)
    schedule()
  }
  function focus(id, floor = null) {
    const next = blocks.find((b) => b.id === id) || null
    if (next !== selected) {
      const aim = next ? Math.sign(next.x) : 0.49
      const side =
        next && next.y < 0 ? Math.sign(next.x) * (Math.PI - 0.42) : next ? Math.sign(aim) * 0.42 : aim
      goal = angle + Math.atan2(sin(side - angle), cos(side - angle))
    }
    selected = next
    level = next && floor ? clamp(round(floor), 1, next.n) : null
    hover = null
    motion = 0
    schedule()
  }
  const point = (e) => {
    const b = canvas.getBoundingClientRect()
    return [e.clientX - b.left, e.clientY - b.top]
  }
  function start(e) {
    if (!e.isPrimary || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    const [x, y] = point(e)
    drag = { x, y, last: x, t: e.timeStamp, moved: false }
    motion = 0
    goal = angle
    hover = null
    canvas.style.cursor = 'grabbing'
    schedule()
  }
  function move(e) {
    const [x, y] = point(e)
    if (!drag) {
      const h = hit(x, y)
      canvas.style.cursor = h ? 'pointer' : 'grab'
      if (hover?.o !== h?.o || hover?.floor !== h?.floor) {
        hover = h
        schedule()
      }
      return
    }
    if (!e.isPrimary) return
    if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) < 4) return
    drag.moved = true
    const delta = ((drag.last - x) * 4.6) / max(330, W)
    motion = clamp(delta / max(9, e.timeStamp - drag.t), -0.006, 0.006)
    goal += delta
    drag.t = e.timeStamp
    drag.last = x
    schedule()
  }
  function end(e) {
    if (!drag || !e.isPrimary) return
    const old = drag
    drag = null
    canvas.style.cursor = 'grab'
    if (e.timeStamp - old.t > 70 || e.type !== 'pointerup') motion = 0
    if (!old.moved && e.type === 'pointerup') {
      const target = hit(...point(e)),
        id = target?.o.id || null,
        floor = target?.floor || null
      focus(id, floor)
      onPick(id, floor)
    }
    schedule()
  }
  const events = {
    pointerdown: start,
    pointermove: move,
    pointerup: end,
    pointercancel: end,
    lostpointercapture: end,
    pointerleave: () => {
      if (!drag) {
        hover = null
        schedule()
      }
    },
  }
  for (const [type, fn] of Object.entries(events)) canvas.addEventListener(type, fn)
  const observer = new ResizeObserver(size)
  observer.observe(canvas)
  canvas.style.touchAction = 'pan-y'
  canvas.style.cursor = 'grab'
  size()
  return {
    focus,
    setNight(value) {
      targetLight = value ? 1 : 0
      schedule()
    },
    setLang(value) {
      lang = value
      schedule()
    },
    rotate(delta) {
      motion = 0
      goal += Number(delta) || 0
      hover = null
      schedule()
    },
    destroy() {
      dead = true
      observer.disconnect()
      cancelAnimationFrame(frame)
      cache.clear()
      for (const [type, fn] of Object.entries(events)) canvas.removeEventListener(type, fn)
    },
  }
}
