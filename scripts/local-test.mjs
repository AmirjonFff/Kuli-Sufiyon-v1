import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {localApp} from './local-app.mjs'

const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ks-'))
let app
const call=async(route,body,expected=200)=>{
  const headers={'X-KS':'1','Origin':'http://127.0.0.1:5173','oai-authenticated-user-email':'admin@localhost.invalid'}
  if(body instanceof FormData)headers['content-length']='1500'
  else if(body){headers['content-type']='application/json';body=JSON.stringify(body)}
  const response=await app.fetch(new Request('http://127.0.0.1:5173/api/'+route,{headers,method:body?'POST':'GET',body}))
  const value=await response.json()
  assert.equal(response.status,expected,route+' '+JSON.stringify(value).slice(0,100))
  return value
}
try {
  app=localApp(temp,{customer:true})
  assert.equal((await call('state')).admin,false)
  await call('admin/leads',null,403)
  const lead={id:crypto.randomUUID(),name:'Local Test',phone:'+992000000001',consent:true,unit:'A-77.5-l',floor:10,first:200000,total:387500,term:30,lang:'ru'}
  await call('leads',lead,201)
  app.close()
  app=localApp(temp)
  assert.equal((await call('state')).admin,true)
  assert.equal((await call('admin/leads')).leads[0].price,387500)
  await call('admin/stock',{unit:lead.unit,floor:10,status:'reserved'})
  await call('admin/rate',{rate:5500})
  const report=new FormData()
  report.set('month','2026-12')
  report.set('ru','тест')
  report.set('tg','санҷиш')
  report.set('media',new Blob(['12345678'],{type:'video/mp4'}),'sample.mp4')
  const {id}=await call('admin/report',report,201)
  app.close()
  app=localApp(temp)
  const {rate,stock,reports}=await call('state')
  assert.equal(rate,5500)
  assert.equal(stock[0].status,'reserved')
  assert.equal(reports[0].id,id)
  const media=await app.fetch(new Request('http://127.0.0.1:5173/api/media/'+id,{headers:{Range:'bytes=2-5'}}))
  assert.equal(media.status,206)
  assert.equal(media.headers.get('content-range'),'bytes 2-5/8')
  assert.equal(await media.text(),'3456')
  await call('admin/remove',{id})
  assert.deepEqual(fs.readdirSync(path.join(temp,'progress')),[])
  for (const name of fs.readdirSync('client',{recursive:true})) {
    const file=path.join('client',name)
    if (!fs.statSync(file).isFile()) continue
    const res=await app.fetch(new Request('http://127.0.0.1:5173/'+name.split(path.sep).join('/')))
    assert.equal(res.status,200)
    assert.deepEqual(Buffer.from(await res.arrayBuffer()),fs.readFileSync(file))
  }
  console.log('OK · local access, saved leads, pricing, stock, report, video byte ranges and all browser assets')
} finally {
  app?.close()
  fs.rmSync(temp,{recursive:true,force:true})
}
