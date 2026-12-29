// Local-only preview. No production bindings or visitor data are loaded.
import {createServer} from 'node:http'
import {bindings} from './mock.mjs'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const env=bindings()
const port=Number(process.env.PORT||process.argv[process.argv.indexOf('--port')+1])||5173
let last='',worker
function rebuild(){
 const now=fs.readdirSync('client',{recursive:true}).map(n=>fs.statSync('client/'+n).mtimeMs).join('-')+fs.statSync('worker/index.js').mtimeMs
 if(now===last)return worker
 execFileSync(process.execPath,['scripts/build.mjs'])
 worker=import(pathToFileURL(path.resolve('dist/server/index.js')).href+'?v='+Date.now()).then(x=>x.default)
 last=now
 return worker
}
await rebuild()
createServer(async(req,res)=>{
 try{
 const headers=new Headers(req.headers)
 headers.set('oai-authenticated-user-id','local-preview')
 headers.set('oai-authenticated-user-email',env.ADMIN_EMAIL)
 const opts={method:req.method,headers}
 if(!['GET','HEAD'].includes(req.method))Object.assign(opts,{body:req,duplex:'half'})
 const response=await (await rebuild()).fetch(new Request('http://'+req.headers.host+req.url,opts),env)
 res.writeHead(response.status,Object.fromEntries(response.headers))
 res.end(Buffer.from(await response.arrayBuffer()))
 }catch(e){console.error(e);res.writeHead(500);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('Preview running on port '+port))
