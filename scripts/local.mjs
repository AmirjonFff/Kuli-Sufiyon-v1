// Single-computer launcher. The deployment continues to use worker/index.js.
import {createServer} from 'node:http'
import {execFileSync,spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import path from 'node:path'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
if (Number(process.versions.node.split('.')[0])<24) {
  console.error('Please install Node.js 24 LTS or later. https://nodejs.org/')
  process.exit(1)
}
const args=process.argv.slice(2)
const customer=args.includes('--customer')
const port=Number(args.includes('--port') ? args[args.indexOf('--port')+1] : process.env.PORT||5173)
if (!Number.isInteger(port)||port<1||port>65535) throw Error('Invalid port')
const host='127.0.0.1', address='http://'+host+':'+port
execFileSync(process.execPath,['scripts/build.mjs'],{stdio:'inherit'})
const {localApp}=await import('./local-app.mjs')
const app=localApp(path.resolve('.local'),{customer,apiKey:process.env.OPENAI_API_KEY,model:process.env.OPENAI_MODEL})
const server=createServer(async(req,res)=>{
  const reject=code=>{res.writeHead(code);res.end()}
  try {
    // Bind to loopback only, reject other Host values and cross-site requests.
    if (!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host)) return reject(403)
    const origin='http://'+req.headers.host
    if ((req.headers.origin && req.headers.origin!==origin) ||
      ['same-site','cross-site'].includes(req.headers['sec-fetch-site']) && req.headers['sec-fetch-mode']!=='navigate') return reject(403)
    if (!req.url.startsWith('/')||req.url.startsWith('//')) return reject(400)
    const opts={method:req.method,headers:new Headers(req.headers)}
    if (!['GET','HEAD'].includes(req.method)) {
      if (Number(req.headers['content-length'])>21*1024*1024) return reject(413)
      if (!req.headers['content-length']) return reject(411)
      Object.assign(opts,{body:req,duplex:'half'})
    }
    const response=await app.fetch(new Request(origin+req.url,opts))
    const bytes=Buffer.from(await response.arrayBuffer())
    res.writeHead(response.status,{...Object.fromEntries(response.headers),'X-Frame-Options':'DENY','Content-Length':bytes.length})
    res.end(bytes)
  } catch (err) {
    console.error('Local request failed:',err.message)
    if (!res.headersSent) reject(500)
    else res.end()
  }
})
server.on('error',err=>{
  console.error(err.code==='EADDRINUSE'?'Порт занят. Пример запуска на другом порту: node scripts/local.mjs --port 5180':err.message)
  app.close()
  process.exitCode=1
})
server.listen(port,host,()=>{
  console.log('\nКули Суфиён — '+(customer?'покупатель':'локальный администратор'))
  console.log(address+'\nДля остановки нажмите Ctrl+C.\n')
  if (args.includes('--open')&&process.platform==='win32') {
    const child=spawn('rundll32.exe',['url.dll,FileProtocolHandler',address],{detached:true,stdio:'ignore'})
    child.on('error',()=>console.log(address))
    child.unref()
  }
})
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(()=>app.close()))
