// Only built-in modules here. A previous npm installation might have stopped midway.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

function stop(message) {
  console.error('\n' + message)
  process.exit(1)
}

const [major, minor] = process.versions.node.split('.').map(Number)
if (!(major === 26 || (major === 24 && minor >= 15))) {
  stop('Нужен Node.js 24.15+ в серии 24 или версия 26.x. Установите с https://nodejs.org/ и запустите снова.')
}

function installed() {
  try {
    const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'))
    for (const [folder, pkg] of Object.entries(lock.packages)) {
      if (!folder || pkg.optional) continue
      const manifest = JSON.parse(readFileSync(resolve(folder, 'package.json'), 'utf8'))
      if (manifest.version !== pkg.version) return false
    }
    // A package.json alone does not guarantee the module files were extracted.
    const check = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        "await import('mongodb'); await import('mongodb-memory-server-core'); await import('./server/app.js')",
      ],
      { stdio: 'ignore', timeout: 30000 }
    )
    return check.status === 0
  } catch {
    return false
  }
}

if (!installed()) {
  const npm = process.env.npm_execpath
  if (!npm) stop('Запустите START-Windows.cmd или выполните npm run dev в папке проекта.')
  const bundled = existsSync('npm-local/_cacache/content-v2')
  console.log(bundled ? 'Установка пакетов из архива…' : 'Установка пакетов npm…')
  const args = [
    npm,
    'ci',
    '--include=dev',
    '--ignore-scripts',
    '--no-audit',
    '--no-fund',
    '--no-update-notifier',
    ...(bundled
      ? ['--cache=./npm-local', '--offline']
      : [
          '--prefer-offline',
          '--fetch-retries=4',
          '--fetch-retry-mintimeout=2000',
          '--fetch-retry-maxtimeout=15000',
        ]),
  ]
  const result = spawnSync(process.execPath, args, { stdio: 'inherit' })
  if (result.status !== 0) {
    stop(
      'Установка прервана. Сервер не запущен.\n' +
        'EPERM — закройте программы, использующие эту папку, и распакуйте архив в новую папку.\n' +
        (bundled
          ? 'ENOTCACHED — распакуйте архив целиком вместе с папкой npm-local.'
          : 'ECONNRESET — проверьте соединение командой npm ping и повторите запуск из стабильной сети.')
    )
  }
  if (!installed()) stop('Не все пакеты загружены. Распакуйте полный архив в новую папку и запустите снова.')
}

if (existsSync('.env')) process.loadEnvFile('.env')
process.argv.push('--demo')
process.env.MONGOMS_MAX_RETRIES ??= '5'
if (!process.env.MONGODB_URI) {
  console.log('Запуск локальной MongoDB. При первой загрузке нужен интернет. Дождитесь адреса сайта.')
}
await import('./main.js')
