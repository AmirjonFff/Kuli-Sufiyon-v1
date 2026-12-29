import fs from 'node:fs'
import path from 'node:path'
const read=f=>fs.readFileSync(f,'utf8')
const types={webp:'image/webp',svg:'image/svg+xml',png:'image/png',pdf:'application/pdf',woff:'font/woff',txt:'text/plain',css:'text/css',js:'text/javascript',html:'text/html'}
const files={}
for(const name of fs.readdirSync('client',{recursive:true})){
 const f=path.join('client',name)
 if(!fs.statSync(f).isFile())continue
 const mime=types[path.extname(f).slice(1)]
 if(!mime)throw Error(f)
 files['/'+name.split(path.sep).join('/')]=[mime,fs.readFileSync(f).toString('base64')]
}
const src=read('worker/index.js').replace('/* SHARED */',()=>(read('client/plans.js')+'\n'+read('client/pricing.js')).replace(/^export /gm,'')).replace('/* EMBED */{}',JSON.stringify(files))
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('dist/.openai',{recursive:true})
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
fs.cpSync('drizzle','dist/.openai/drizzle',{recursive:true})
fs.writeFileSync('dist/server/index.js',src)
console.log(Object.keys(files).length,'assets, Worker size',src.length)
