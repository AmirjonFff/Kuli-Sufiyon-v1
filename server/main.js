import { MongoClient } from 'mongodb'
import { createApp } from './app.js'
import { randomBytes } from 'node:crypto'
const demo = process.argv.includes('--demo') && !process.env.RENDER
const cfg = process.env
let uri = cfg.MONGODB_URI,
  secret = cfg.ADMIN_PASSWORD?.trim()
let mongod
if (demo && !uri) {
  const { MongoMemoryServer } = await import('mongodb-memory-server-core')
  const { mkdirSync } = await import('node:fs')
  const { resolve } = await import('node:path')
  const dbPath = resolve('.local/mongo')
  mkdirSync(dbPath, { recursive: true })
  try {
    mongod = await MongoMemoryServer.create({
      instance: {
        dbPath,
        storageEngine: 'wiredTiger',
        args: [
          ...(process.platform === 'win32' ? [] : ['--nounixsocket']),
          '--wiredTigerCacheSizeGB',
          '0.25',
        ],
      },
    })
  } catch (err) {
    console.error(
      /download|ECONNRESET|ETIMEDOUT|ENOTFOUND/i.test(err.name + ' ' + err.message)
        ? 'Не удалось загрузить сервер MongoDB. Проверьте доступ к fastdl.mongodb.org и повторите запуск.'
        : 'Не удалось запустить MongoDB. Проверьте, закрыта ли предыдущая копия сайта и доступна ли папка .local/mongo для записи.'
    )
    process.exit(1)
  }
  uri = mongod.getUri()
}
if (demo && !secret) {
  secret = randomBytes(14).toString('base64url')
  console.log('Local admin password for this run:', secret)
}
if (
  cfg.MANAGER_PASSWORD &&
  (cfg.MANAGER_PASSWORD.trim().length < 12 ||
    cfg.MANAGER_PASSWORD.trim() === secret ||
    cfg.MANAGER_PASSWORD.length > 512)
)
  throw Error('Use a different MANAGER_PASSWORD, 12 to 512 characters')
if (!uri || !secret || secret.length < 12 || secret.length > 512)
  throw Error('Set MONGODB_URI and ADMIN_PASSWORD (12+ characters) in the server environment')
const client = new MongoClient(uri, { maxPoolSize: 10, serverSelectionTimeoutMS: 12000 })
try {
  await client.connect()
} catch {
  console.error('MongoDB connection failed. Check URI, database credentials and network access.')
  process.exit(1)
}
const app = await createApp(client.db(cfg.MONGODB_DB || 'kuli_sufiyon'), {
  admin: secret,
  manager: cfg.MANAGER_PASSWORD?.trim(),
  secure: !!cfg.RENDER || cfg.NODE_ENV === 'production',
  ai: cfg.OPENAI_API_KEY,
  model: cfg.OPENAI_MODEL,
})
const port = Number(cfg.PORT || process.argv[process.argv.indexOf('--port') + 1]) || 5173
await app.listen({ port, host: cfg.RENDER ? '0.0.0.0' : '127.0.0.1' })
console.log('Kuli Sufiyon http://127.0.0.1:' + port + '/')
if (demo) console.log('Кабинет продаж http://127.0.0.1:' + port + '/admin/')
async function stop() {
  await app.close()
  await client.close()
  if (mongod) await mongod.stop()
}
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, stop)
