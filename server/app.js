import Fastify from 'fastify'
import serve from '@fastify/static'
import cookie from '@fastify/cookie'
import limit from '@fastify/rate-limit'
import multipart from '@fastify/multipart'
import { randomUUID, randomBytes, timingSafeEqual, createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { projects, floors, priceAt, quoteFor, stages, statuses, sections, warmth } from '../client/catalog.js'

const digest = (s) => createHash('sha256').update(s).digest()
const eq = (a, b) => timingSafeEqual(digest(a), digest(b))
const txt = (s, n) => (typeof s === 'string' ? s.trim().slice(0, n) : '')
const validId = (id) => typeof id === 'string' && /^[0-9a-f]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)
const date = () => new Date()
const days = (n) => new Date(Date.now() + n * 86400000)
const protect = (ok, msg = 'invalid', code = 400) => {
  if (!ok) throw Object.assign(Error(msg), { statusCode: code, expected: true })
}
const int = (v, l, h) => Number.isInteger(v) && v >= l && v <= h
const rate = (max) => ({ config: { rateLimit: { max, timeWindow: '1 minute' } } })
const stockKey = (unit, floor) => unit.replaceAll('.', '~') + '_' + floor
const unitAt = (p, id) => p.apartments.find((u) => u.id === id && !u.demo)
const availability = (state, u, f) => state.stock[stockKey(u.id, f)]?.status || 'unknown'
const getProject = (k) => {
  protect(typeof k === 'string' && Object.hasOwn(projects, k))
  return projects[k]
}
const ttl = { expireAfterSeconds: 0 }
const types = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
const maxUpload = 12 * 1024 * 1024
const clientPath = fileURLToPath(new URL('../client/', import.meta.url))
export async function createApp(db, options) {
  const app = Fastify({ logger: false, trustProxy: options.secure ? 1 : false, bodyLimit: 32768 })
  const auth = db.collection('sessions'),
    states = db.collection('inventory'),
    counters = db.collection('page_counters'),
    leads = db.collection('leads'),
    reports = db.collection('reports'),
    journal = db.collection('journal')
  await Promise.all([
    auth.createIndex({ expires: 1 }, ttl),
    counters.createIndex({ expires: 1 }, ttl),
    counters.createIndex({ project: 1, hour: -1 }),
    leads.createIndex({ project: 1, unit: 1, floor: 1 }),
    leads.createIndex({ project: 1, created: -1 }),
    reports.createIndex({ project: 1, month: -1 }, { unique: true }),
    journal.createIndex({ project: 1, created: -1 }),
    ...Object.keys(projects).map((_id) =>
      states.updateOne({ _id }, { $setOnInsert: { rates: {}, stock: {}, rev: 0 } }, { upsert: true })
    ),
  ])
  await app.register(cookie)
  await app.register(limit, { global: false })
  await app.register(multipart, {
    limits: { files: 1, fileSize: maxUpload, fields: 6, parts: 8, fieldSize: 10000 },
  })
  app.setErrorHandler((err, req, res) => {
    const code = err.statusCode || 500
    if (code >= 500) console.error('Request error', req.method, req.routeOptions.url, err.code || err.name)
    res.code(code).send({
      error: err.expected
        ? err.message
        : code === 429
          ? 'limit'
          : code === 413
            ? 'size'
            : code === 415
              ? 'media'
              : 'server',
    })
  })
  app.addHook('onRequest', async (req, res) => {
    res.header(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
    )
    res
      .header('X-Content-Type-Options', 'nosniff')
      .header('Referrer-Policy', 'strict-origin-when-cross-origin')
      .header('X-Frame-Options', 'DENY')
    if (!req.url.startsWith('/api/')) return
    res.header('Cache-Control', 'no-store')
    if (!['GET', 'HEAD'].includes(req.method)) {
      const origin = req.headers.origin
      protect(
        req.headers['x-ks'] === '1' &&
          (!origin || (URL.canParse(origin) && new URL(origin).host === req.headers.host)) &&
          !['cross-site', 'same-site'].includes(req.headers['sec-fetch-site']),
        'origin',
        403
      )
    }
    if (req.url.startsWith('/api/admin/')) await requireStaff(req)
  })
  async function requireStaff(req) {
    const sid = req.cookies.ksid
    protect(sid, 'auth', 401)
    const sess = await auth.findOne({ _id: digest(sid).toString('hex'), expires: { $gt: date() } })
    protect(
      sess && options[sess.role] && eq(sess.version, digest(options[sess.role]).toString('hex')),
      'auth',
      401
    )
    req.staff = sess.role
  }
  const staff = (req, admin = false) => {
    protect(req.staff, 'auth', 401)
    if (admin) protect(req.staff === 'admin', 'access', 403)
  }
  const snapshot = (p) => states.findOne({ _id: p.id })
  const log = (project, actor, action) => journal.insertOne({ project, actor, action, created: date() })
  app.get('/healthz', async () => {
    await db.command({ ping: 1 })
    return { ok: true }
  })
  app.post('/api/login', rate(8), async (req, res) => {
    const role = req.body?.role,
      pass = txt(req.body?.password, 512)
    protect(
      ['admin', 'manager'].includes(role) && options[role]?.length >= 12 && eq(pass, options[role]),
      'login',
      401
    )
    const token = randomBytes(32).toString('base64url')
    await auth.insertOne({
      _id: digest(token).toString('hex'),
      role,
      expires: days(0.5),
      version: digest(options[role]).toString('hex'),
    })
    res.setCookie('ksid', token, {
      path: '/api',
      secure: options.secure,
      httpOnly: true,
      sameSite: 'strict',
      maxAge: 43200,
    })
    return { role }
  })
  app.post('/api/logout', async (req, res) => {
    if (req.cookies.ksid) await auth.deleteOne({ _id: digest(req.cookies.ksid).toString('hex') })
    res.clearCookie('ksid', { path: '/api' })
    return { ok: true }
  })
  app.get('/api/state', async (req) => {
    const p = getProject(req.query.project),
      { rates, stock, rev, center } = await snapshot(p)
    const list = await reports
      .find({ project: p.id }, { projection: { bytes: 0 } })
      .sort({ month: -1 })
      .limit(120)
      .toArray()
    return {
      rates,
      rev,
      stock: Object.values(stock).map(({ unit, floor, status, updated }) => ({
        unit,
        floor,
        status,
        updated,
      })),
      center: center || p.center,
      located: !!center,
      ai: !!options.ai,
      reports: list.map(({ _id, ...r }) => ({ ...r, id: _id })),
    }
  })
  const metrics = [
    'visits',
    'seconds',
    'picks',
    'offers',
    'tours',
    'instagram',
    'tiktok',
    'from_instagram',
    'from_tiktok',
  ]
  const allowed = [...metrics, ...sections]
  app.post('/api/count', rate(180), async (req) => {
    const p = getProject(req.body?.project)
    const values = req.body.counters
    protect(
      values &&
        typeof values === 'object' &&
        !Array.isArray(values) &&
        Object.keys(req.body).length === 2 &&
        Object.keys(values).length > 0 &&
        Object.entries(values).every(
          ([k, v]) =>
            allowed.includes(k) &&
            int(v, 0, k === 'seconds' ? 90 : ['picks', 'offers', 'tours'].includes(k) ? 250 : 1)
        )
    )
    const hour = new Date(Math.floor(Date.now() / 3600000) * 3600000)
    await counters.updateOne(
      { _id: p.id + ':' + hour.getTime() },
      {
        $setOnInsert: { project: p.id, hour, expires: days(31) },
        $inc: Object.fromEntries(Object.entries(values).map(([key, n]) => ['values.' + key, n])),
      },
      { upsert: true }
    )
    return { ok: true }
  })
  async function summaryFor(project, period) {
    const hour = new Date((Math.floor(Date.now() / 3600000) - 24 * period + 1) * 3600000)
    const result = await counters
      .aggregate([
        { $match: { project, hour: { $gte: hour } } },
        { $group: { _id: null, ...Object.fromEntries(allowed.map((k) => [k, { $sum: '$values.' + k }])) } },
      ])
      .next()
    const field = (k) => [k, result?.[k] || 0]
    return {
      ...Object.fromEntries(metrics.map(field)),
      time: result?.seconds || 0,
      sections: Object.fromEntries(sections.map(field)),
    }
  }
  const card = ({ visit, ...r }) => ({
    ...r,
    level:
      r.priority !== 'auto'
        ? r.priority
        : ['hold', 'won'].includes(r.stage) || ['reserve', 'viewing'].includes(r.intent)
          ? 'hot'
          : r.stage === 'visit' || r.intent === 'terms'
            ? 'warm'
            : r.intent
              ? 'cold'
              : warmth(r.stats),
  })
  // Serialise changes per residential complex, including the final availability check.
  // On replica sets (Atlas) linked writes additionally use a MongoDB transaction.
  const topology = await db.command({ hello: 1 })
  const transactions = !!topology.setName || topology.msg === 'isdbgrid'
  const queues = new Map()
  const serial = (handler) => async (req, res) => {
    const key = getProject(req.body?.project).id
    const task = (queues.get(key) || Promise.resolve()).then(() => handler(req, res))
    queues.set(
      key,
      task.catch(() => {})
    )
    return task
  }
  async function writePair(inv, stock, lead, patch) {
    const updateLead = async (session) => {
      const r = await leads.updateOne(
        { _id: lead._id, project: inv._id, rev: lead.rev },
        { $set: patch, $inc: { rev: 1 } },
        { session }
      )
      protect(r.modifiedCount, 'conflict', 409)
    }
    if (!stock) return updateLead()
    const updateStock = async (session) => {
      const r = await states.updateOne(
        { _id: inv._id, rev: inv.rev },
        { $set: { stock }, $inc: { rev: 1 } },
        { session }
      )
      protect(r.modifiedCount, 'conflict', 409)
    }
    if (!lead) return updateStock()
    if (transactions) {
      return db.client.withSession((session) =>
        session.withTransaction(async () => {
          await updateStock(session)
          await updateLead(session)
        })
      )
    }
    await updateStock()
    try {
      await updateLead()
    } catch (error) {
      // Standalone MongoDB has no transactions. Compensate only if our change is still current.
      const current = await leads.findOne({ _id: lead._id })
      if (current?.rev === lead.rev + 1 && current.stage === patch.stage) return
      await states.updateOne(
        { _id: inv._id, rev: inv.rev + 1 },
        { $set: { stock: inv.stock }, $inc: { rev: 1 } }
      )
      throw error
    }
  }
  const linkedStatus = (stage) => (stage === 'hold' ? 'reserved' : stage === 'won' ? 'sold' : null)
  const stageFor = (status) => (status === 'reserved' ? 'hold' : status === 'sold' ? 'won' : 'contact')
  function cellRecord(unit, floor, status, leadId) {
    return { unit, floor, status, updated: Date.now(), ...(leadId ? { leadId } : {}) }
  }
  app.post(
    '/api/leads',
    rate(30),
    serial(async (req, res) => {
      const f = req.body || {},
        p = getProject(f.project),
        name = txt(f.name, 65),
        phone = txt(f.phone, 18)
      const extra = p.id === 'guliston' && f.unit === 'request-88',
        u = extra ? { id: f.unit, n: 2, area: 88.8, b: null } : unitAt(p, f.unit)
      protect(
        validId(f.id) &&
          !!name &&
          /^\+992\d{9}$/.test(phone) &&
          phone !== '+992000000000' &&
          f.consent === true &&
          u
      )
      const floor = f.floor ?? null
      protect(extra ? floor === null : floors(p, u.b).includes(floor), 'floor')
      const duplicate = await leads.findOne({ _id: f.id })
      if (duplicate) {
        protect(duplicate.project === p.id && duplicate.phone === phone, 'duplicate', 409)
        return { id: f.id }
      }
      const inv = await snapshot(p)
      protect(!floor || !['reserved', 'sold'].includes(availability(inv, u, floor)), 'unavailable', 409)
      const q = quoteFor(p, u, f.first, f.term, priceAt(inv.rates, u.b, floor))
      protect(
        q
          ? q.total === f.total && q.first === f.first && q.months === f.term
          : f.total == null && f.first == null && f.term == null,
        'rate',
        409
      )
      const intent = f.intent ?? (extra ? 'plan' : 'price')
      protect(['price', 'plan', 'terms', 'viewing', 'reserve'].includes(intent))
      const entry = {
        _id: f.id,
        project: p.id,
        name,
        phone,
        unit: u.id,
        block: u.b,
        area: u.area,
        rooms: u.n,
        floor,
        quote: q,
        lang: f.lang === 'tg' ? 'tg' : 'ru',
        stage: 'new',
        priority: 'auto',
        note: '',
        owner: '',
        follow: '',
        rev: 0,
        created: date(),
        updated: date(),
        consentAt: date(),
        intent,
      }
      try {
        await leads.insertOne(entry)
      } catch (e) {
        if (e.code !== 11000) throw e
        const original = await leads.findOne({ _id: f.id })
        protect(original?.project === p.id && original.phone === phone, 'duplicate', 409)
        return { id: f.id }
      }
      res.code(201)
      return { id: f.id }
    })
  )
  app.get('/api/admin/board', async (req) => {
    staff(req)
    const p = getProject(req.query.project)
    const period = [1, 7, 30].includes(+req.query.days) ? +req.query.days : 7
    const [rows, events, analytics, interests, count] = await Promise.all([
      leads
        .find({ project: p.id })
        .sort({ created: -1 })
        .skip(int(+req.query.skip, 0, 1000000) ? +req.query.skip : 0)
        .limit(500)
        .toArray(),
      journal.find({ project: p.id }).sort({ created: -1 }).limit(35).toArray(),
      summaryFor(p.id, period),
      leads
        .aggregate([
          { $match: { project: p.id, floor: { $ne: null }, stage: { $ne: 'lost' } } },
          { $group: { _id: { unit: '$unit', floor: '$floor' }, count: { $sum: 1 } } },
        ])
        .toArray(),
      leads.countDocuments({ project: p.id }),
    ])
    return {
      role: req.staff,
      count,
      rows: rows.map(card),
      interests: interests.map(({ _id, count }) => ({ ..._id, count })),
      events,
      analytics,
    }
  })
  app.get('/api/admin/unit', async (req) => {
    const { unit, floor: n } = req.query,
      p = getProject(req.query.project)
    const u = unitAt(p, unit),
      floor = +n
    protect(u && floors(p, u.b).includes(floor))
    const inv = await snapshot(p)
    const rows = await leads.find({ project: p.id, unit, floor }).sort({ created: -1 }).toArray()
    return { rev: inv.rev, linked: inv.stock[stockKey(unit, floor)]?.leadId, rows: rows.map(card) }
  })
  app.post(
    '/api/admin/lead',
    serial(async (req) => {
      staff(req)
      const f = req.body || {},
        p = getProject(f.project)
      protect(validId(f.id) && int(f.rev, 0, 1e8) && stages.includes(f.stage))
      const patch = { stage: f.stage, updated: date() }
      if (f.priority) {
        protect(['auto', 'hot', 'warm', 'cold'].includes(f.priority))
        Object.assign(patch, {
          priority: f.priority,
          note: txt(f.note, 1800),
          owner: txt(f.owner, 100),
          follow: txt(f.follow, 16),
        })
      }
      const inv = await snapshot(p)
      const lead = await leads.findOne({ _id: f.id, project: p.id, rev: f.rev })
      protect(lead, 'conflict', 409)
      const key = stockKey(lead.unit, lead.floor)
      const before = inv.stock[key],
        mine = before?.leadId === lead._id
      let stock,
        next = linkedStatus(f.stage)
      if (f.stage !== lead.stage && (mine || next)) {
        protect(lead.floor && lead.block, 'floor', 409)
        protect(f.stockRev === inv.rev, 'conflict', 409)
        protect(mine || !['reserved', 'sold'].includes(before?.status), 'occupied', 409)
        stock = { ...inv.stock }
        stock[key] = cellRecord(lead.unit, lead.floor, next || 'free', next ? lead._id : null)
      }
      await writePair(inv, stock, lead, patch)
      await log(
        p.id,
        req.staff,
        '#' +
          f.id.slice(0, 8) +
          ' · ' +
          f.stage +
          (stock ? ' · ' + lead.unit + '/' + lead.floor + ' → ' + stock[key].status : '')
      )
      return { ok: true }
    })
  )
  app.post(
    '/api/admin/inventory',
    serial(async (req) => {
      const f = req.body || {},
        p = getProject(f.project)
      staff(req, f.type !== 'stock')
      protect(int(f.rev, 0, 1e8))
      const set = {},
        del = {}
      let summary = ''
      if (f.type === 'center') {
        protect(
          Number.isFinite(f.lat) &&
            Number.isFinite(f.lon) &&
            Math.abs(f.lat - 38.55) < 0.2 &&
            Math.abs(f.lon - 68.77) < 0.2
        )
        set.center = [f.lat, f.lon]
        summary = 'GPS · ' + set.center.join(', ')
      } else {
        protect(
          typeof f.block === 'string' && Object.hasOwn(p.heights, f.block) && !['B', 'V'].includes(f.block)
        )
        const valid = floors(p, f.block)
        if (f.type === 'prices') {
          protect(Array.isArray(f.rows) && f.rows.length && f.rows.length <= valid.length)
          const changes = []
          for (const { floor, rate } of f.rows) {
            protect(valid.includes(floor) && (rate === null || int(rate, 100, 100000)))
            const k = 'rates.' + f.block + '_' + floor
            if (rate === null) del[k] = ''
            else set[k] = rate
            changes.push(floor + ' → ' + (rate || '—'))
          }
          summary = f.block + ' · м² · ' + changes.join(', ')
        } else {
          protect(
            f.type === 'stock' &&
              Array.isArray(f.cells) &&
              f.cells.length &&
              f.cells.length <= 300 &&
              f.cells.every((c) => c && typeof c.unit === 'string') &&
              statuses.includes(f.status)
          )
          const inv = await snapshot(p)
          protect(inv.rev === f.rev, 'conflict', 409)
          const stock = { ...inv.stock }
          const unbound = []
          let lead, patch
          if (f.leadId) protect(f.cells.length === 1 && validId(f.leadId))
          for (const { unit, floor } of f.cells) {
            protect(unitAt(p, unit)?.b === f.block && valid.includes(floor))
            const key = stockKey(unit, floor),
              old = inv.stock[key]
            const blocking = ['reserved', 'sold'].includes(f.status)
            if (old?.leadId) {
              protect(f.cells.length === 1, 'linked', 409)
              protect(!f.leadId || old.leadId === f.leadId, 'occupied', 409)
            }
            const target = old?.leadId || f.leadId
            if (target) {
              protect(old?.leadId || blocking)
              lead = await leads.findOne({ _id: target, project: p.id, unit, floor })
              protect(lead && lead.rev === f.leadRev && lead.stage !== 'lost', 'conflict', 409)
              patch = { stage: stageFor(f.status), updated: date() }
            } else if (blocking) unbound.push({ unit, floor })
            if (f.status === 'unknown') delete stock[key]
            else stock[key] = cellRecord(unit, floor, f.status, blocking ? target : null)
          }
          if (unbound.length) {
            const existing = await leads.findOne(
              { project: p.id, stage: { $ne: 'lost' }, $or: unbound },
              { projection: { _id: 1 } }
            )
            protect(!existing, 'chooseLead', 409)
          }
          await writePair(inv, stock, lead, patch)
          summary =
            f.cells.map((x) => x.unit + '/' + x.floor).join(', ') +
            ' · ' +
            f.status +
            (lead ? ' · #' + lead._id.slice(0, 8) + ' → ' + patch.stage : '')
          await log(p.id, req.staff, summary)
          return { ok: true }
        }
      }
      const r = await states.updateOne(
        { _id: p.id, rev: f.rev },
        {
          $inc: { rev: 1 },
          ...(Object.keys(set).length ? { $set: set } : {}),
          ...(Object.keys(del).length ? { $unset: del } : {}),
        }
      )
      protect(r.modifiedCount, 'conflict', 409)
      await log(p.id, req.staff, summary)
      return { ok: true }
    })
  )
  app.post('/api/admin/report', async (req, res) => {
    staff(req, true)
    const f = {}
    let bytes,
      kind = ''
    for await (const part of req.parts()) {
      if (part.type === 'file') {
        if (!part.filename) {
          part.file.resume()
          continue
        }
        protect(types.includes(part.mimetype), 'media')
        bytes = await part.toBuffer()
        protect(!part.file.truncated && bytes.length > 0, 'size', 413)
        kind = part.mimetype
      } else if (['month', 'ru', 'tg', 'percent', 'project'].includes(part.fieldname))
        f[part.fieldname] = txt(part.value, 950)
    }
    const p = getProject(f.project)
    protect(
      /^20\d\d-(0[1-9]|1[0-2])$/.test(f.month) && f.ru && f.tg && (!f.percent || int(+f.percent, 0, 100))
    )
    const id = randomUUID()
    try {
      await reports.insertOne({
        _id: id,
        project: p.id,
        month: f.month,
        ru: f.ru,
        tg: f.tg,
        percent: f.percent ? +f.percent : null,
        kind,
        bytes,
        created: date(),
      })
    } catch (e) {
      if (e.code === 11000) protect(false, 'month', 409)
      throw e
    }
    await log(p.id, req.staff, '+ ' + f.month)
    res.code(201)
    return { id }
  })
  app.post('/api/admin/remove', async (req) => {
    staff(req, true)
    const { project, id } = req.body || {}
    getProject(project)
    protect(validId(id))
    const row = await reports.findOneAndDelete({ _id: id, project })
    protect(row, 'missing', 404)
    await log(project, req.staff, '− ' + row.month)
    return { ok: true }
  })
  app.get('/api/media/:id', async (req, res) => {
    const row = await reports.findOne({ _id: req.params.id })
    protect(row?.kind, 'missing', 404)
    const b = Buffer.from(row.bytes.buffer)
    res.type(row.kind).header('Accept-Ranges', 'bytes').header('Cache-Control', 'public, max-age=1800')
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
    if (!range) return res.send(b)
    const start = +range[1],
      end = range[2] ? Math.min(b.length - 1, +range[2]) : b.length - 1
    if (start > end)
      return res
        .code(416)
        .header('Content-Range', 'bytes */' + b.length)
        .send()
    return res
      .code(206)
      .header('Content-Range', 'bytes ' + start + '-' + end + '/' + b.length)
      .send(b.subarray(start, end + 1))
  })
  app.post('/api/assistant', rate(6), async (req) => {
    const f = req.body || {},
      p = getProject(f.project),
      message = txt(f.text, 420)
    protect(options.ai && message && !/\d(?:[ ()+-]*\d){8,}|@/.test(message), 'disabled', 503)
    const inv = await snapshot(p),
      u = unitAt(p, f.unit)
    const q =
      u && floors(p, u.b).includes(f.floor)
        ? quoteFor(p, u, f.first, f.months, priceAt(inv.rates, u.b, f.floor))
        : null
    const prompt =
      'Ты консультант по квартирам Кули Суфиён, отвечай кратко только на вопросы о покупке и строго по данным. Язык ' +
      (f.lang === 'tg' ? 'таджикский' : 'русский') +
      '. Адрес ' +
      (p.id === 'station' ? 'Душанбе 9 Вал у вокзала' : 'Душанбе Гулистон проспект Н. Карабаева у цирка') +
      '. Не запрашивай контакты, заявки оформляются через форму. Не обещай сроки или бронь. Рассрочка 0%, первый взнос от 30% стоимости квартиры, считается автоматически. Срок ' +
      p.minTerm +
      '–' +
      p.months +
      ' мес. Без расчета цена по запросу. Площади: ' +
      p.layouts
        .filter((x) => !x.demo)
        .map((a) => a.area)
        .join(', ') +
      '. Квартира и расчёт: ' +
      JSON.stringify({ area: u?.area, quote: q })
    const r = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + options.ai, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: options.model || 'gpt-4.1-mini',
        store: false,
        instructions: prompt,
        input: message,
        max_output_tokens: 360,
      }),
      signal: AbortSignal.timeout(16000),
    })
    const answer = (await r.json()).output
      ?.flatMap((x) => x.content || [])
      .find((x) => x.type === 'output_text')?.text
    protect(answer, 'ai', 503)
    return { answer }
  })
  await app.register(serve, { root: clientPath, redirect: true })
  return app
}
