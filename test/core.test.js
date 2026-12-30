import test from 'node:test'
import assert from 'node:assert/strict'
import { projects, quoteFor, priceAt, floors, warmth } from '../client/catalog.js'
import { initialSelection } from '../client/selection.js'
import { drawModel } from '../client/viewer.js'
const { station, guliston } = projects
test('Пустой выбор, разные ЖК и этажность по чертежу', () => {
  assert.equal(initialSelection().unit, null)
  assert.deepEqual(guliston.heights, { D: 16, E: 18, J: 18 })
  assert.equal(floors(guliston, 'D').at(-1), 16)
  assert.equal(floors(guliston, 'J').at(-1), 18)
  assert.equal(floors(station, 'A').at(-1), 21)
  assert.equal(priceAt({}, 'A', 3), null)
  assert.equal(quoteFor(station, { area: 37.9 }, 0, 30, null), null)
  assert.equal(priceAt({ D_3: 7100, D_4: 7150 }, 'D', 4), 7150)
})
test('Взнос, граничная стоимость и сроки рассрочки', () => {
  const q = (a, p = station, term = 30, first = 0) => quoteFor(p, { area: a }, first, term, 5000)
  for (const a of [37.9, 39.2, 40]) {
    assert.equal(q(a).total, a * 5000)
    assert.equal(q(a).first, Math.ceil((q(a).total * 3) / 10))
    assert.equal(q(a).months, 30)
  }
  assert.equal(q(77.5).first, 116250)
  assert.equal(q(37.9).first, 56850)
  assert.equal(q(37.9).monthly, 4421.67)
  assert.equal(q(37.9).last, 4421.57)
  assert.equal(q(166).first, 249000)
  assert.equal(q(120, guliston, 1).months, 24)
  assert.equal(q(120, guliston, 42).months, 36)
  const tiny = q(120, guliston, 36, 599999)
  assert.ok(tiny.last > 0 && Math.round((tiny.monthly * 35 + tiny.last) * 100) === 100)
  assert.equal(q(77.5, station, 36).months, 30)
  assert.equal(q(77.5, station, 30, 800000).left, 0)
  for (const p of Object.values(projects))
    for (const unit of p.apartments)
      for (let m = p.minTerm; m <= p.months; m++) {
        const a = quoteFor(p, unit, 0, m, 6236)
        assert.equal(
          a.first + Math.round((a.monthly * Math.max(0, a.months - 1) + a.last) * 100) / 100,
          a.total
        )
      }
})
function contains({ pts: q }, x, y) {
  let inside = false
  for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) {
    const ax = q[i],
      ay = q[i + 1],
      bx = q[j],
      by = q[j + 1]
    if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) inside = !inside
  }
  return inside
}
test('53 позиции PDF. Метки лежат внутри своих квартир, 3D отрисовывается', () => {
  const old = globalThis.window
  globalThis.window = { devicePixelRatio: 1 }
  try {
    for (const p of Object.values(projects)) {
      const units = p.apartments.filter((a) => !a.demo)
      assert.equal(new Set(units.map((a) => a.id)).size, p === station ? 26 : 27)
      for (const u of units) {
        assert.deepEqual(
          units.filter((a) => a.b === u.b && contains(a, u.x, u.y)).map((a) => a.id),
          [u.id],
          u.id
        )
        const [W, H] = p.sheets[u.b]
        assert.ok(
          u.pts.every((v, i) => v >= 0 && v <= (i % 2 ? H : W)),
          u.id
        )
        let pixels
        const ctx = {
          createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
          putImageData: (img) => (pixels = img.data),
        }
        drawModel({ getBoundingClientRect: () => ({ width: 150, height: 120 }), getContext: () => ctx }, u)
        assert.ok(pixels.filter((v, i) => i % 4 === 3 && v > 0).length > 500, u.id)
      }
    }
  } finally {
    globalThis.window = old
  }
})
test('Старые заявки сохраняют прежнюю оценку', () => {
  assert.equal(warmth(null), 'unknown')
  assert.equal(warmth({ seconds: 12 }), 'cold')
  assert.equal(warmth({ seconds: 112, sections: ['plans'] }), 'warm')
  assert.equal(warmth({ seconds: 112, sections: ['plans', 'finance'], picks: 1, offers: 1 }), 'hot')
})
