import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { randomUUID } from 'node:crypto'
import { MongoMemoryServer, MongoMemoryReplSet } from 'mongodb-memory-server-core'
import { MongoClient } from 'mongodb'
import { JSDOM } from 'jsdom'
import { quoteFor, projects } from '../client/catalog.js'
import { createApp } from '../server/app.js'

let local, client, app, path, admin, manager
const pwd = { admin: randomUUID(), manager: randomUUID() }
const get = (url, cookie = '') => app.inject({ url, headers: { cookie } })
const post = (url, payload, cookie = '') =>
  app.inject({ url: '/api/' + url, method: 'POST', headers: { 'x-ks': '1', cookie }, payload })
const board = async (cookie, project = 'guliston') =>
  (await get('/api/admin/board?project=' + project, cookie)).json()
const state = async (project = 'guliston') => (await get('/api/state?project=' + project)).json()
const change = async (body, cookie = admin) =>
  post('admin/inventory', { project: 'guliston', block: 'D', ...body }, cookie)
async function sign(role) {
  const response = await post('login', { role, password: pwd[role] })
  assert.equal(response.statusCode, 200)
  assert.match(response.headers['set-cookie'], /HttpOnly/i)
  return response.headers['set-cookie'].split(';')[0]
}
before(async () => {
  mkdirSync('.local', { recursive: true })
  path = mkdtempSync(resolve('.local/run-'))
  const instance = {
    dbPath: path,
    args: [...(process.platform === 'win32' ? [] : ['--nounixsocket']), '--wiredTigerCacheSizeGB', '0.25'],
  }
  local = process.env.KS_TEST_REPLICA === '1'
    ? await MongoMemoryReplSet.create({ instanceOpts: [instance], replSet: { count: 1, storageEngine: 'wiredTiger' } })
    : await MongoMemoryServer.create({ instance })
  client = await MongoClient.connect(local.getUri())
  app = await createApp(client.db('isolated_test'), pwd)
  admin = await sign('admin')
  manager = await sign('manager')
})
after(async () => {
  await app?.close()
  await client?.close()
  await local?.stop()
  if (path) rmSync(path, { recursive: true, force: true })
})
test('Сайт и CRM загружаются, данные требуют сеанс', async () => {
  for (const url of ['/', '/admin/', '/admin/admin.js', '/assets/guliston.pdf', '/healthz'])
    assert.equal((await get(url)).statusCode, 200, url)
  assert.equal((await get('/api/admin/board?project=station')).statusCode, 401)
  assert.equal((await post('login', { role: 'admin', password: 'wrong' })).statusCode, 401)
  assert.equal(
    (await app.inject({ method: 'POST', url: '/api/logout', headers: { cookie: manager }, payload: {} }))
      .statusCode,
    403
  )
  assert.equal((await get('/api/state?project=bad')).statusCode, 400)
  assert.deepEqual((await state()).rates, {})
  assert.equal((await board(manager)).role, 'manager')
  assert.equal((await board(admin)).role, 'admin')
})
test('Поэтажные цены, контроль версий, права и разделение объектов', async () => {
  const batch = {
    rev: 0,
    type: 'prices',
    rows: [
      { floor: 3, rate: 5000 },
      { floor: 4, rate: 5100 },
    ],
  }
  assert.equal((await change(batch, manager)).statusCode, 403)
  assert.equal((await change({ ...batch, rows: [{ floor: 17, rate: 5000 }] })).statusCode, 400)
  assert.equal((await change(batch)).statusCode, 200)
  assert.equal((await change(batch)).statusCode, 409)
  assert.deepEqual((await state()).rates, { D_3: 5000, D_4: 5100 })
  assert.deepEqual((await state('station')).rates, {})
  assert.equal(
    (
      await change(
        { rev: 1, type: 'stock', cells: [{ unit: 'D-66.3', floor: 4 }], status: 'reserved' },
        manager
      )
    ).statusCode,
    200
  )
  assert.equal(
    (await change({ rev: 2, type: 'stock', cells: [{ unit: 'D-66.3', floor: 3 }], status: 'free' }, manager))
      .statusCode,
    200
  )
  assert.equal((await change({ rev: 3, type: 'center', lat: 38.55, lon: 68.76 })).statusCode, 200)
  const inv = await state()
  assert.equal(inv.located, true)
  assert.equal(inv.stock.length, 2)
  assert.equal(inv.rev, 4)
})
const lead = {
  id: randomUUID(),
  project: 'guliston',
  name: 'Тест',
  phone: '+992000000001',
  consent: true,
  unit: 'D-66.3',
  floor: 3,
  total: 331500,
  term: 36,
  first: 99450,
  intent: 'viewing',
}
test('Согласие, заявка, новая цена, бронь, дубликат, анонимная аналитика', async () => {
  assert.equal((await post('leads', { ...lead, consent: false })).statusCode, 400)
  assert.equal((await post('leads', { ...lead, floor: 4 })).json().error, 'unavailable')
  assert.equal((await post('leads', { ...lead, total: 300000 })).json().error, 'rate')
  assert.equal((await post('leads', { ...lead, first: 50000 })).statusCode, 409)
  assert.equal((await post('leads', lead)).statusCode, 201)
  assert.equal((await post('leads', lead)).statusCode, 200)
  const b = await board(manager)
  assert.equal(b.count, 1)
  assert.equal(b.rows[0].level, 'hot')
  assert.equal(b.rows[0].quote.total, 331500)
  assert.equal(b.rows[0].intent, 'viewing')
  assert.equal(b.rows[0].stats, undefined)
  assert.equal((await board(manager, 'station')).count, 0)
  assert.ok(!JSON.stringify(await state()).includes(lead.phone))
  const patch = {
    id: lead.id,
    project: 'guliston',
    rev: 0,
    stage: 'visit',
    priority: 'warm',
    owner: 'А',
    note: 'Показ',
    follow: '2027-01-01T10:00',
  }
  assert.equal((await post('admin/lead', patch, manager)).statusCode, 200)
  assert.equal((await post('admin/lead', patch, admin)).statusCode, 409)
  assert.equal((await board(admin)).rows[0].level, 'warm')
  assert.equal((await change({ rev: 4, type: 'prices', rows: [{ floor: 3, rate: 6000 }] })).statusCode, 200)
  assert.equal((await post('leads', { ...lead, id: randomUUID() })).json().error, 'rate')
  assert.equal((await board(admin)).rows[0].quote.rate, 5000)
})
test('Аналитика без идентификаторов и без привязки к заявке', async () => {
  const obj = {
    project: 'station',
    counters: { visits: 1, picks: 2, seconds: 15, plans: 1, project: 1, instagram: 1, from_tiktok: 1 },
  }
  assert.equal((await post('count', { ...obj, id: randomUUID() })).statusCode, 400)
  assert.equal((await post('count', { ...obj, counters: { phone: 1 } })).statusCode, 400)
  assert.equal((await post('count', { ...obj, counters: { instagram: -1 } })).statusCode, 400)
  assert.equal((await post('count', obj)).statusCode, 200)
  assert.equal(
    (await post('count', { project: 'station', counters: { tiktok: 1, seconds: 5 } })).statusCode,
    200
  )
  const { analytics } = await board(manager, 'station')
  assert.equal(analytics.instagram, 1)
  assert.equal(analytics.tiktok, 1)
  assert.equal(analytics.from_tiktok, 1)
  assert.equal(analytics.sections.plans, 1)
  assert.equal(analytics.sections.project, 1)
  assert.equal(analytics.time, 20)
  assert.equal(analytics.visits, 1)
  assert.equal((await board(admin, 'guliston')).analytics.instagram, 0)
})
test('Приём запроса цены и отдельной планировки 88,8 м²', async () => {
  const q = {
    ...lead,
    id: randomUUID(),
    floor: null,
    total: null,
    first: null,
    term: null,
    intent: 'price',
  }
  assert.equal((await post('leads', q)).statusCode, 400)
  assert.equal((await post('leads', { ...q, floor: 6 })).statusCode, 201)
  assert.equal((await post('leads', { ...q, id: randomUUID(), unit: 'request-88' })).statusCode, 201)
  assert.equal(
    (await post('leads', { ...q, id: randomUUID(), unit: 'request-88', project: 'station' })).statusCode,
    400
  )
  assert.equal((await board(admin)).rows[0].level, 'cold')
})
test('Двуязычный отчёт, защита загрузки, медиафайл и частичная выдача', async () => {
  const form = new FormData()
  for (const [k, v] of Object.entries({
    project: 'guliston',
    month: '2026-09',
    percent: '31',
    ru: 'Фундамент',
    tg: 'Таҳкурсӣ',
  }))
    form.append(k, v)
  const file = readFileSync('client/assets/g08.webp')
  form.set('media', new Blob([file], { type: 'image/webp' }), 'photo.webp')
  const r = new Request('http://localhost/', { body: form, method: 'POST' }),
    payload = Buffer.from(await r.arrayBuffer())
  const upload = (cookie) =>
    app.inject({
      method: 'POST',
      url: '/api/admin/report',
      payload,
      headers: { cookie, 'x-ks': '1', 'content-type': r.headers.get('content-type') },
    })
  assert.equal((await upload(manager)).statusCode, 403)
  const response = await upload(admin)
  assert.equal(response.statusCode, 201, response.body)
  const id = response.json().id
  assert.equal((await upload(admin)).statusCode, 409)
  const list = (await state()).reports
  assert.equal(list[0].id, id)
  assert.equal(list[0].bytes, undefined)
  assert.equal((await state('station')).reports.length, 0)
  assert.deepEqual((await get('/api/media/' + id)).rawPayload, file)
  const part = await app.inject({ url: '/api/media/' + id, headers: { range: 'bytes=2-8' } })
  assert.equal(part.statusCode, 206)
  assert.deepEqual(part.rawPayload, file.subarray(2, 9))
  assert.equal((await post('admin/remove', { project: 'guliston', id }, admin)).statusCode, 200)
  assert.equal((await get('/api/media/' + id)).statusCode, 404)
})
test('Интерфейс CRM с тестовым DOM и реальной тестовой БД', async () => {
  const env = new JSDOM(readFileSync('client/admin/index.html', 'utf8'), {
    url: 'http://localhost/admin/?project=station',
  })
  const { window } = env
  const original = globalThis.fetch
  const $ = (s) => window.document.querySelector(s)
  for (const k of ['document', 'history', 'localStorage', 'FormData', 'location'])
    Object.defineProperty(globalThis, k, { value: window[k], configurable: true })
  window.HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  window.HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  globalThis.confirm = () => true
  globalThis.fetch = async (url, init) => {
    const result = await app.inject({
      url,
      method: init.method || 'GET',
      headers: { ...init.headers, cookie: admin },
      payload: init.body,
    })
    return { ok: result.statusCode < 300, json: () => result.json() }
  }
  async function until(fn) {
    for (let i = 0; i < 150; i++) {
      if (fn()) return
      await new Promise((r) => setTimeout(r, 10))
    }
    assert.fail('Интерфейс не обновился. ' + $('#toast').textContent)
  }
  try {
    await import('../client/admin/admin.js')
    await until(() => $('.grid'))
    assert.equal(window.document.querySelectorAll('[data-cell]').length, 228)
    $('#project').value = 'guliston'
    $('#project').dispatchEvent(new window.Event('change'))
    await until(() => !!$('[data-block=D]'))
    assert.equal(window.document.querySelectorAll('[data-cell]').length, 140)
    $('[data-row="16"]').click()
    assert.match($('#selected').textContent, /10 \//)
    $('[data-tab=prices]').click()
    $('#fill input[name=price]').value = 5600
    $('#fill input[name=step]').value = 100
    $('#fill').requestSubmit()
    assert.equal($('[data-f="16"]').value, '6900')
    $('#rates').requestSubmit()
    await until(() => !$('#root').inert)
    assert.equal((await state()).rates.D_16, 6900)
    $('[data-tab=leads]').click()
    const pricedCard = Array.from(window.document.querySelectorAll('.card')).find((b) =>
      b.textContent.includes('331')
    )
    assert.match(pricedCard.textContent, /Интерес/)
    pricedCard.click()
    assert.ok($('#drawer').open)
    $('#drawer select[name=stage]').value = 'won'
    $('#drawer form').requestSubmit()
    await until(() => !$('#root').inert)
    assert.ok($('.won .card'))
    assert.equal((await state()).stock.find((r) => r.unit === 'D-66.3' && r.floor === 3).status, 'sold')
    const priced = Array.from(window.document.querySelectorAll('.card')).find((b) =>
      b.textContent.includes('331')
    )
    priced.click()
    $('.summary button').click()
    assert.match($('[data-cell][aria-pressed=true]').title, /D-66.3/)
    $('[data-cell][aria-pressed=true]').click()
    await until(() => $('[data-quick=reserved]'))
    assert.equal($('[data-quick=sold]').getAttribute('aria-pressed'), 'true')
    assert.match($('.unitLead').textContent, /Тест/)
    $('#close').click()
    $('[data-tab=stats]').click()
    assert.ok($('.plot'))
    assert.match($('.socialStats').textContent, /Instagram.*TikTok/)
    $('[data-tab=news]').click()
    assert.ok($('#gps'))
    $('[data-tab=log]').click()
    assert.ok($('.item'))
    $('#lang').click()
    assert.equal(window.document.documentElement.lang, 'tg')
  } finally {
    globalThis.fetch = original
    env.window.close()
  }
})
test('Канбан и шахматка. Конкурирующие брони, продажа, отказ и снятие брони', async () => {
  const unit = 'D-66.3',
    floor = 7,
    project = 'guliston'
  const q = quoteFor(projects.guliston, { area: 66.3 }, 0, 36, (await state()).rates.D_7)
  const a = {
    ...lead,
    id: randomUUID(),
    floor,
    total: q?.total,
    first: q?.first,
    term: q?.months,
    intent: 'reserve',
  }
  const b = { ...a, id: randomUUID(), phone: '+992000000002' }
  for (const item of [a, b]) assert.equal((await post('leads', item)).statusCode, 201)
  const move = (id, rev, stage, stockRev) =>
    post('admin/lead', { id, rev, stage, project, stockRev }, manager)
  const list = async () => (await get('/api/admin/unit?project=guliston&unit=D-66.3&floor=7', admin)).json()
  const cell = async () => (await state()).stock.find((r) => r.unit === unit && r.floor === floor)
  const rev = (await state()).rev
  const results = await Promise.all([move(a.id, 0, 'hold', rev), move(b.id, 0, 'hold', rev)])
  assert.deepEqual(results.map((r) => r.statusCode).sort(), [200, 409])
  const owner = (await list()).linked
  const other = owner === a.id ? b.id : a.id
  assert.equal((await cell()).status, 'reserved')
  assert.ok(!JSON.stringify(await state()).includes(owner))
  assert.equal((await move(other, 0, 'won', rev + 1)).statusCode, 409)
  assert.equal((await post('leads', { ...a, id: randomUUID() })).statusCode, 409)
  const edit = async (status, leadRev, leadId = owner) =>
    change(
      { type: 'stock', rev: (await state()).rev, cells: [{ unit, floor }], status, leadRev, leadId },
      manager
    )
  assert.equal((await edit('sold', 1, other)).statusCode, 409)
  assert.equal((await edit('sold', 1)).statusCode, 200)
  assert.equal((await cell()).status, 'sold')
  assert.equal((await list()).rows.find((r) => r._id === owner).stage, 'won')
  assert.equal((await post('leads', { ...a, id: randomUUID() })).json().error, 'unavailable')
  assert.equal((await edit('free', 2)).statusCode, 200)
  assert.equal((await list()).rows.find((r) => r._id === owner).stage, 'contact')
  assert.equal((await cell()).status, 'free')
  assert.equal((await edit('reserved', 0, other)).statusCode, 200)
  assert.equal((await list()).rows.find((r) => r._id === other).stage, 'hold')
  assert.equal((await move(other, 1, 'lost', (await state()).rev)).statusCode, 200)
  assert.equal((await cell()).status, 'free')
  assert.equal((await list()).linked, undefined)
})
test('Выход закрывает доступ к CRM', async () => {
  await post('logout', {}, manager)
  assert.equal((await get('/api/admin/board?project=station', manager)).statusCode, 401)
})
