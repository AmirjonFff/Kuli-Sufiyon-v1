// Orthographic mesh renderer with a depth buffer. Runs without WebGL, including
// devices on which a browser disables hardware graphics acceleration.
const pi = Math.PI,
  tau = 2 * pi,
  min = Math.min,
  max = Math.max,
  abs = Math.abs
const meshes = new Map(),
  rgb = new Map()
function color(hex, k = 1) {
  const key = hex + '-' + k
  if (rgb.has(key)) return rgb.get(key)
  const h = parseInt(hex, 16)
  const val =
    (255 << 24) |
    (min(255, Math.round((h & 255) * k)) << 16) |
    (min(255, Math.round(((h >> 8) & 255) * k)) << 8) |
    min(255, Math.round((h >> 16) * k))
  rgb.set(key, val)
  return val
}
function mesh(u) {
  if (meshes.has(u.id)) return meshes.get(u.id)
  const poly = u.outline,
    out = []
  const X = poly.filter((_, i) => i % 2 === 0),
    Y = poly.filter((_, i) => i % 2 === 1)
  const cx = (min(...X) + max(...X)) / 2,
    cy = (min(...Y) + max(...Y)) / 2
  function face(p, c) {
    out.push([p.map(([x, y, z]) => [(x - cx) * (u.flip ? -1 : 1), y - cy, z - 8]), c])
  }
  function box(x, y, w, d, z, h, c, bev = 0) {
    const a = x - w / 2,
      b = y - d / 2,
      l = a + w,
      t = b + d,
      v = z + h
    if (w <= 0 || d <= 0) return
    const ring = [
      [a, b],
      [l, b],
      [l, t],
      [a, t],
    ]
    const light = [0.86, 0.7, 0.78, 0.95]
    const roof = [
      [a + bev, b + bev],
      [l - bev, b + bev],
      [l - bev, t - bev],
      [a + bev, t - bev],
    ]
    for (let i = 0; i < 4; i++) {
      let j = (i + 1) % 4
      face(
        [
          [...ring[i], z],
          [...ring[j], z],
          [...ring[j], v - bev],
          [...ring[i], v - bev],
        ],
        color(c, light[i])
      )
      if (bev)
        face(
          [
            [...ring[i], v - bev],
            [...ring[j], v - bev],
            [...roof[j], v],
            [...roof[i], v],
          ],
          color(c, [1.03, 0.84, 0.93, 1.1][i])
        )
    }
    face(
      roof.map((p) => [...p, v]),
      color(c)
    )
  }
  function round(x, y, r, z, h, c) {
    const p = Array.from({ length: 12 }, (_, i) => [
      x + r * Math.cos((i * pi) / 6),
      y + r * Math.sin((i * pi) / 6),
    ])
    p.forEach((a, i) => {
      const b = p[(i + 1) % 12]
      face(
        [
          [...a, z],
          [...b, z],
          [...b, z + h],
          [...a, z + h],
        ],
        color(c, 0.68 + ((i + 3) % 12) * 0.025)
      )
    })
    face(
      p.map((a) => [...a, z + h]),
      color(c)
    )
  }
  const wood = '966443',
    cream = 'f9f1df',
    white = 'fffdf5',
    steel = '3a494c',
    walnut = '694532',
    fog = 'c0c5bf'
  const diagonal = X.some((x, i) => x !== X[(i + 1) % X.length] && Y[i] !== Y[(i + 1) % Y.length])
  if (diagonal) {
    const base = X.map((x, i) => [x, Y[i], 0])
    // Split a concave plan into convex horizontal strips for the depth rasterizer.
    const cuts = [...new Set(Y)].sort((a, b) => a - b)
    for (let i = 1; i < cuts.length; i++) {
      const y0 = cuts[i - 1],
        y1 = cuts[i],
        at = (y0 + y1) / 2
      const edges = []
      base.forEach(([x, y], j) => {
        const [u, v] = base[(j + 1) % base.length]
        if (y > at !== v > at) edges.push((h) => x + ((u - x) * (h - y)) / (v - y))
      })
      edges.sort((a, b) => a(at) - b(at))
      for (let j = 0; j < edges.length; j += 2) {
        const a = edges[j],
          b = edges[j + 1]
        for (let h = y0; h < y1; h += 6) {
          const end = Math.min(h + 6, y1)
          face(
            [
              [a(h), h, 0],
              [b(h), h, 0],
              [b(end), end, 0],
              [a(end), end, 0],
            ],
            color(['ddc4a3', 'e3cdac', 'e3c8a7', 'dcc2a0'][Math.floor(h / 6) % 4])
          )
        }
      }
    }
    base.forEach(([x, y], i) => {
      let [u, v] = base[(i + 1) % base.length]
      face(
        [
          [x, y, -6],
          [u, v, -6],
          [u, v, 0],
          [x, y, 0],
        ],
        color('98816b')
      )
    })
  }
  const ys = Array.from(new Set(Y)).sort((a, b) => a - b)
  for (let j = 1; !diagonal && j < ys.length; j++) {
    const lo = ys[j - 1],
      hi = ys[j],
      mid = (lo + hi) / 2
    const hits = X.filter((x, i) => Y[i] < mid !== Y[(i + 1) % Y.length] < mid).sort((a, b) => a - b)
    for (let k = 0; k < hits.length; k += 2) {
      const a = hits[k],
        b = hits[k + 1]
      box((a + b) / 2, mid, b - a, hi - lo, -6, 6, '98816b')
      let plank = 0
      for (let x = a; x < b; x += 5.6) {
        let w = min(b - x, 5.6)
        box(
          x + w / 2,
          mid,
          w - 0.13,
          hi - lo,
          0,
          0.18,
          ['dbc3a2', 'e3cdac', 'e3c8a7', 'dcc2a0', 'e6d0b3'][plank++ % 5]
        )
        for (let y = lo + ((plank * 23) % 55); y < hi; y += 66) box(x + w / 2, y, w, 0.18, 0.18, 0.06, 'c3ad8a')
      }
    }
  }
  function wall(x, y, x1, y1, outer = false) {
    if (x !== x1 && y !== y1) {
      const len = Math.hypot(x1 - x, y1 - y),
        wx = (2 * (y - y1)) / len,
        wy = (2 * (x1 - x)) / len,
        h = outer ? 24 : 19
      const rim = [
        [x + wx, y + wy],
        [x1 + wx, y1 + wy],
        [x1 - wx, y1 - wy],
        [x - wx, y - wy],
      ]
      rim.forEach(([a, b], i) => {
        const [c, d] = rim[(i + 1) % 4]
        face(
          [
            [a, b, 0],
            [c, d, 0],
            [c, d, h],
            [a, b, h],
          ],
          color(i % 2 ? 'ae9a80' : 'e7ddc9')
        )
      })
      face(
        rim.map(([x, y]) => [x, y, h]),
        color('625442')
      )
      return
    }
    const horizontal = y === y1,
      w = horizontal ? abs(x1 - x) : abs(y1 - y),
      thick = outer ? 4.4 : 3
    if (w < 0.5) return
    const tx = min(x, x1),
      ty = min(y, y1)
    function piece(a, l, z, h, c, t = thick) {
      box(
        tx + (horizontal ? a + l / 2 : 0),
        ty + (horizontal ? 0 : a + l / 2),
        horizontal ? l : t,
        horizontal ? t : l,
        z,
        h,
        c,
        0.15
      )
    }
    function solid(a, len) {
      piece(a, len, 0, outer ? 24 : 19, outer ? 'e7ddc9' : 'f4eee2')
      piece(a, len, outer ? 24 : 19, 1.1, outer ? '625442' : 'ad9c86')
    }
    piece(0, w, 0.25, 0.14, 'b8a385', thick + 4)
    const windows =
      outer &&
      w >= 60 &&
      (y === min(...Y) ||
        (y === max(...Y) && horizontal) ||
        (x === min(...X) && !horizontal) ||
        (x === max(...X) && !horizontal && w > 120))
    if (!windows) {
      solid(-thick / 2, w + thick)
      return
    }
    const count = Math.ceil(w / 92),
      step = w / count,
      span = step * 0.58
    for (let i = 0; i < count; i++) {
      let start = step * i,
        margin = (step - span) / 2
      solid(start - 1, margin + 1)
      solid(start + margin + span, margin + 1)
      piece(start + margin, span, 0, 4, cream)
      piece(start + margin, span, 4, 19, 'aabfc2', 1)
      for (let p = 0; p <= 2; p++) piece(start + margin + (span * p) / 2, 1.2, 4, 21, steel, 2.2)
      piece(start + margin, span, 24, 1, steel, 2)
    }
  }
  X.forEach((x, i) => {
    let j = (i + 1) % X.length
    wall(x, Y[i], X[j], Y[j], true)
  })
  u.walls.forEach((w) => wall(...w))
  function plant(x, y) {
    round(x, y, 5, 0.25, 9, 'bc9875')
    round(x, y, 4.3, 9, 1, '654c36')
    for (let i = 0; i < 7; i++)
      round(
        x + Math.cos(i * 4) * 4,
        y + Math.sin(i * 4) * 4,
        3.3,
        9,
        i + 3,
        ['547055', '637f50', '344f3d'][i % 3]
      )
  }
  for (const [type, x, y, a, b, s] of u.fixtures) {
    const rot = ['b', 'd'].includes(type) ? a || 0 : type === 'k' ? b : 0,
      scale = ['b', 'd'].includes(type) ? b || 1 : 1
    function at(X, Y, W, D, Z, H, col, e = 0) {
      const h = rot % 2,
        dx = [X, -Y, -X, Y][rot],
        dy = [Y, X, -Y, -X][rot]
      box(x + dx * scale, y + dy * scale, (h ? D : W) * scale, (h ? W : D) * scale, Z, H, col, e)
    }
    if (type === 'p') plant(x, y)
    if (type === 'c') at(0, 0, a, b, 0.25, 24, wood, 0.5)
    if (type === 'b') {
      at(0, 2, 56, 58, 0.26, 0.3, 'bcb097')
      at(0, 0, 43, 51, 0.6, 6.5, walnut, 1)
      at(0, -25, 48, 3, 0.6, 23, '987d60', 0.9)
      at(0, 0, 42, 49, 7.1, 5.4, white, 1.3)
      at(0, 7, 44, 34, 12.3, 2.9, 'f0e8d7', 1.4)
      at(0, 13, 44.5, 12, 15.2, 0.75, '7b8874', 0.28)
      for (let i of [-1, 1]) {
        at(10 * i, -15, 18, 11, 12.6, 4, white, 1.6)
        at(27 * i, -18, 10, 11, 0.5, 10, wood, 0.6)
        at(27 * i, -18, 5, 5, 10.6, 4, cream, 0.8)
      }
    }
    if (type === 'd') {
      for (let i of [-1, 1])
        for (let j of [-1, 1]) {
          at(i * 9, j * 17, 12, 11, 0.3, 9, '866245', 1.2)
          at(i * 9, j * 17, 11, 10, 9.4, 1.8, 'e8d8bb', 0.8)
          at(i * 9, j * 22, 12, 2.5, 9.4, 8, '785139', 0.4)
        }
      at(0, 0, 27, 13, 0.3, 15, walnut)
      at(0, 0, 39, 21, 15.3, 2.1, 'bb885c', 0.8)
      at(0, 0, 6, 6, 17.6, 4, '768566', 1)
    }
    if (type === 's') {
      at(0, 0, a, b, 0.25, 0.25, 'bcc7c6')
      if (b > 35) {
        at(0, -b / 2 + 10, a - 2, 16, 0.6, 9, white, 1)
        at(0, -b / 2 + 10, a - 7, 11, 9.7, 0.55, 'b8d7dc', 0.22)
      }
      at(a / 2 - 8, b / 2 - 7, 13, 10, 0.6, 10, white, 1)
      at(a / 2 - 8, b / 2 - 7, 8, 6, 10.8, 0.3, 'adbfbd')
      if (a > 30) at(-a / 2 + 8, b / 2 - 7, 10, 12, 0.6, 8, white, 2)
    }
    if (type === 'l') {
      at(0, 0, a * 0.85, b * 0.82, 0.3, 0.6, 'ac9f86')
      at(0, 0, a * 0.8, b * 0.78, 0.97, 0.1, 'd5c8ae')
      at(a / 2 - 14, 0, 22, b * 0.8, 1.1, 9, 'c8b494', 1.2)
      at(a / 2 - 5, 0, 5, b * 0.81, 10, 11, cream, 1.4)
      for (let i = -1; i < 2; i++) at(a / 2 - 16, i * b * 0.253, 16, b * 0.25 - 1, 10, 3, cream, 1)
      at(a / 2 - 24, b * 0.31, 34, 16, 1.1, 12, cream, 1.2)
      at(a / 2 - 13, -b * 0.27, 8, 10, 13, 5, '778568', 1)
      at(-a / 2 + 5, 0, 8, b * 0.56, 0.9, 10, walnut, 0.5)
      at(-a / 2 + 4, 0, 2, b * 0.48, 11, 19, '273433')
      round(x - 5, y - 6, 10, 1.2, 8, wood)
      round(x - 5, y - 6, 11, 9.2, 1.1, 'a6784f')
      round(x - 5, y - 6, 3, 10.4, 3, white)
    }
    if (type === 'k') {
      at(0, 0, a, 15, 0.3, 18, wood)
      at(0, 0, a + 0.4, 16, 18.4, 2, 'f3eee2', 0.5)
      at(a * 0.24, 0, 14, 13, 20.5, 0.45, steel)
      at(-a * 0.22, 0, 15, 11, 20.5, 0.5, '8d9a9a')
      at(-a * 0.22, 0, 12, 9, 21, 0.3, fog)
      at(-a * 0.22, -5, 2, 2, 21, 6, steel)
    }
  }
  const model = { out, w: max(...X) - min(...X), h: max(...Y) - min(...Y) }
  meshes.set(u.id, model)
  return model
}
function surface(canvas, quality) {
  const { width: w, height: h } = canvas.getBoundingClientRect()
  if (!w || !h) return
  const ratio = min(window.devicePixelRatio || 1, quality / w, quality / h)
  const W = Math.round(w * ratio),
    H = Math.round(h * ratio)
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W
    canvas.height = H
  }
  return [canvas.getContext('2d'), W, H]
}
export function drawModel(canvas, unit, yaw = -0.45, pitch = 0.97, zoom = 1, quality = 1250) {
  const target = surface(canvas, quality)
  if (!target) return
  const [g, W, H] = target,
    m = mesh(unit)
  const cr = Math.cos(yaw),
    sr = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch)
  const k =
    0.9 *
    zoom *
    min(W / (m.w * abs(cr) + m.h * abs(sr) + 10), H / ((m.w * abs(sr) + m.h * abs(cr)) * sp + cp * 37 + 6))
  const img = g.createImageData(W, H),
    pix = new Uint32Array(img.data.buffer),
    zbuf = new Float32Array(W * H).fill(-1e7)
  const pts = []
  for (const [face, paint] of m.out) {
    let lo = H,
      hi = 0
    for (let i = 0; i < face.length; i++) {
      const [x, y, z] = face[i],
        a = x * cr - y * sr,
        b = x * sr + y * cr,
        s = H * 0.5 + (b * sp - z * cp) * k
      pts[i] = [W * 0.5 + a * k, s, b * cp + z * sp]
      lo = min(lo, s)
      hi = max(hi, s)
    }
    for (let row = max(0, Math.ceil(lo)); row < min(H, hi); row++) {
      let left = 1e7,
        right = -1e7,
        zl = 0,
        zr = 0
      for (let i = 0, j = face.length - 1; i < face.length; j = i++) {
        const p = pts[i],
          q = pts[j]
        if (p[1] > row === q[1] > row) continue
        const t = (row - p[1]) / (q[1] - p[1]),
          x = p[0] + t * (q[0] - p[0]),
          z = p[2] + t * (q[2] - p[2])
        if (x < left) {
          left = x
          zl = z
        }
        if (x > right) {
          right = x
          zr = z
        }
      }
      if (right <= left) continue
      const dz = (zr - zl) / (right - left),
        start = max(0, Math.ceil(left)),
        end = min(W, Math.ceil(right))
      let z = zl + (start - left) * dz,
        index = row * W + start
      for (let col = start; col < end; col++, index++, z += dz)
        if (z >= zbuf[index]) {
          zbuf[index] = z
          pix[index] = paint
        }
    }
  }
  g.putImageData(img, 0, 0)
}
// Ray projection onto the inside of a sphere. Cache texture coordinates on
// zoom / pitch changes and shift longitude for fast horizontal dragging.
const photos = new Map()
function loadPhoto(key) {
  if (!photos.has(key))
    photos.set(
      key,
      new Promise((resolve, reject) => {
        const img = new Image()
        img.onload = () => {
          const el = document.createElement('canvas'),
            w = (el.width = img.width),
            h = (el.height = img.height)
          const ctx = el.getContext('2d')
          ctx.drawImage(img, 0, 0)
          const data = new Uint32Array(ctx.getImageData(0, 0, w, h).data.buffer)
          resolve({ data, w, h })
        }
        img.onerror = reject
        img.src = './assets/' + key + '.webp'
      })
    )
  return photos.get(key)
}
// Interpolate channel pairs with fixed point weights for a sharp, smooth panorama.
function blend(a, b, f) {
  const inv = 256 - f
  return (
    0xff000000 |
    ((((a & 0xff00ff) * inv + (b & 0xff00ff) * f) >>> 8) & 0xff00ff) |
    ((((a & 0xff00) * inv + (b & 0xff00) * f) >>> 8) & 0xff00)
  )
}
export class Viewer {
  constructor(canvas) {
    this.el = canvas
    this.points = new Map()
    this.key = 'model'
    const up = (e) => {
      if (this.points.delete(e.pointerId)) this.schedule()
    }
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId)
      this.points.set(e.pointerId, [e.clientX, e.clientY])
      this.intro = null
      this.spin = false
      this.onchange?.()
    }
    canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = up
    canvas.onpointermove = (e) => {
      const old = this.points.get(e.pointerId)
      if (!old) return
      const pos = [e.clientX, e.clientY]
      this.points.set(e.pointerId, pos)
      if (this.points.size === 2) {
        const other = [...this.points.values()].find((p) => p !== pos)
        const dist = (p) => Math.hypot(p[0] - other[0], p[1] - other[1])
        this.scale(dist(pos) / max(1, dist(old)))
      } else this.move((pos[0] - old[0]) / (canvas.clientWidth || 1), (pos[1] - old[1]) / canvas.clientHeight)
    }
    canvas.onwheel = (e) => {
      e.preventDefault()
      this.scale(Math.exp(-e.deltaY * 0.001))
    }
    canvas.onkeydown = (e) => {
      if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', '+', '-', '='].includes(e.key)) {
        e.preventDefault()
        this.move(
          e.key === 'ArrowLeft' ? 0.055 : e.key === 'ArrowRight' ? -0.055 : 0,
          e.key === 'ArrowUp' ? 0.06 : e.key === 'ArrowDown' ? -0.06 : 0
        )
        if (['+', '-', '='].includes(e.key)) this.scale(e.key === '-' ? 0.88 : 1.14)
      }
    }
    new ResizeObserver(() => this.schedule()).observe(canvas)
  }
  async show(unit, key = 'model') {
    this.open = true
    this.unit = unit
    this.key = key
    this.photo = null
    this.uv = null
    this.el.classList.toggle('cutaway', key === 'model')
    this.el.style.opacity = '0'
    this.reset()
    if (key !== 'model') {
      try {
        const photo = await loadPhoto(key)
        if (this.key !== key) return
        this.photo = photo
      } catch {
        if (this.open && this.key === key && unit) this.show(unit)
        return
      }
    }
    if (!this.open) return
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const delta = key === 'model' ? 0.38 : 0.21
      this.intro = { start: performance.now(), end: this.yaw, delta }
      this.yaw -= delta
      this.schedule()
    }
    this.render()
    this.el.style.opacity = '1'
    this.onchange?.()
  }
  reset() {
    this.intro = null
    this.yaw = this.key === 'model' ? -0.42 : 0
    this.pitch = this.key === 'model' ? 0.99 : -0.06
    this.zoom = 1
    this.schedule()
  }
  move(x, y) {
    this.intro = null
    const model = this.key === 'model'
    this.yaw -= x * (model ? 4.8 : 1.8 / this.zoom)
    this.pitch = model
      ? max(0.35, min(1.56, this.pitch + y * 1.9))
      : max(-0.88, min(0.88, this.pitch + (y * 1.6) / this.zoom))
    this.schedule()
  }
  scale(f) {
    this.intro = null
    this.zoom = max(this.key === 'model' ? 0.65 : 0.78, min(2.2, this.zoom * f))
    this.schedule()
  }
  close() {
    this.open = false
    this.spin = false
    this.unit = null
    this.photo = null
    this.uv = null
    this.points.clear()
  }
  schedule() {
    if (!this.frame)
      this.frame = requestAnimationFrame((t) => {
        this.frame = null
        if (!this.open) return
        if (this.intro) {
          const { start, end, delta } = this.intro
          const remaining = max(0, min(1, 1 - (t - start) / 1300))
          this.yaw = end - delta * remaining ** 3
          if (remaining > 0) this.schedule()
          else this.intro = null
        }
        if (this.spin) {
          this.yaw += min(45, t - (this.time || t)) * (this.key === 'model' ? 0.00036 : 0.00017)
          this.time = t
          this.schedule()
        }
        this.render()
      })
  }
  render() {
    if (!this.open) return
    const active = this.spin || this.intro || this.points.size > 0
    if (this.key === 'model') {
      drawModel(this.el, this.unit, this.yaw, this.pitch, this.zoom, active ? 860 : 1450)
      return
    }
    if (!this.photo) return
    const target = surface(this.el, active ? 930 : 1600)
    if (!target) return
    const [g, W, H] = target,
      { w, h, data } = this.photo
    const key = [W, H, this.pitch, this.zoom].join('_')
    if (this.uv?.key !== key) {
      const stride = 4,
        cols = Math.ceil(W / stride) + 1,
        rows = Math.ceil(H / stride) + 1
      const u = new Float32Array(cols * rows),
        v = new Float32Array(cols * rows)
      const cp = Math.cos(this.pitch),
        sp = Math.sin(this.pitch),
        f = max(H * 0.61, W * 0.39) * this.zoom
      for (let j = 0; j < rows; j++) {
        const y = (H / 2 - j * stride) / f,
          forward = cp - y * sp,
          up = sp + y * cp
        for (let i = 0; i < cols; i++) {
          const p = j * cols + i,
            x = (i * stride - W / 2) / f
          u[p] = w * (0.5 + Math.atan2(x, forward) / tau)
          v[p] = max(0, min(h - 1, h * (0.5 - Math.atan2(up, Math.sqrt(x * x + forward * forward)) / pi)))
        }
      }
      const image = g.createImageData(W, H)
      this.uv = { key, u, v, cols, image, dest: new Uint32Array(image.data.buffer) }
    }
    const shift = (((this.yaw % tau) / tau + 1) % 1) * w
    const { u, v, cols, image, dest } = this.uv
    for (let j = 0; j < H; j++) {
      const t = (j % 4) * 0.25
      let p = (j >> 2) * cols,
        a = u[p] * (1 - t) + u[p + cols] * t,
        b = v[p] * (1 - t) + v[p + cols] * t
      for (let i = 0; i < W; i += 4) {
        p++
        const l = u[p] * (1 - t) + u[p + cols] * t,
          m = v[p] * (1 - t) + v[p + cols] * t,
          dx = (l - a) * 0.25,
          dy = (m - b) * 0.25
        let x = a + shift,
          y = b
        for (let c = 0; c < 4 && i + c < W; c++, x += dx, y += dy) {
          const x0 = x | 0,
            y0 = y | 0,
            col = x0 % w,
            first = y0 * w + col
          const right = first + (col === w - 1 ? 1 - w : 1),
            step = y0 === h - 1 ? 0 : w
          const fx = ((x - x0) * 256) | 0,
            fy = ((y - y0) * 256) | 0
          dest[j * W + i + c] = blend(
            blend(data[first], data[right], fx),
            blend(data[first + step], data[right + step], fx),
            fy
          )
        }
        a = l
        b = m
      }
    }
    g.putImageData(image, 0, 0)
  }
}
