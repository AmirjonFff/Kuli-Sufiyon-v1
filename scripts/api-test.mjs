import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
import {bindings} from './mock.mjs'
import {matches, data} from '../client/data.js'
import {addExamples,apartments} from '../client/plans.js'
const env=bindings()
const get=async(path,body,role='admin',code=200)=>{
 const headers={'X-KS':'1',Origin:'https://local.invalid'}
 if(role!=='guest'){
 headers['oai-authenticated-user-id']=role
 headers['oai-authenticated-user-email']=role==='admin'?env.ADMIN_EMAIL:'visitor@example.invalid'
 }
 const options={headers}
 if(body){
  options.method='POST'
  if(body instanceof FormData){headers['content-length']='950';options.body=body}
  else {headers['content-type']='application/json';options.body=JSON.stringify(body)}
 }
 const res=await worker.fetch(new Request('https://local.invalid/api/'+path,options),env)
 const raw=await res.text()
 assert.equal(res.status,code,path+' '+raw.slice(0,200))
 return path.startsWith('media/')?raw:JSON.parse(raw)
}
assert.equal((await get('state')).admin,true)
assert.equal((await get('state',null,'guest')).admin,false)
await get('admin/leads',null,'visitor',403)
await get('admin/rate',{rate:100},'guest',403)
await get('admin/stock',{unit:'test',floor:10,status:'free'},'admin',400)
const unit='A-77.5-l',floor=11
const stock={unit,floor,status:'free'}
await get('admin/stock',stock)
const state=await get('state')
data.stock=state.stock
assert.equal(matches({freeOnly:true})[0].options[0].floors[0],11)
await get('admin/stock',{...stock,status:'sold'},'admin',409)
const lead={id:crypto.randomUUID(),name:'TEST',phone:'+992000000001',consent:true,unit,floor,first:200000,total:387500,term:30,lang:'tg'}
await get('leads',{...lead,consent:false},'visitor',400)
await get('leads',{...lead,first:15},'visitor',409)
await get('leads',{...lead,unit:'B-77.5-l'},'visitor',400)
for(let i=0;i<2;i++)await get('leads',lead,'visitor',201)
const {leads}=await get('admin/leads')
assert.equal(leads.length,1)
await get('admin/lead',{...leads[0],stage:'visit',note:'checked'})
assert.equal((await get('admin/leads')).leads[0].stage,'visit')
await get('admin/stock',{...stock,status:'reserved',updated:state.stock[0].updated})
await get('leads',{...lead,id:crypto.randomUUID()},'visitor',409)
await get('admin/rate',{rate:5600})
assert.equal((await get('state')).rate,5600)
const form=new FormData()
for(const [k,v] of Object.entries({month:'2026-10',ru:'test',tg:'test',percent:12}))form.set(k,v)
form.set('media',new Blob(['sample'],{type:'image/webp'}),'test.webp')
const {id}=await get('admin/report',form,'admin',201)
assert.equal((await get('state')).reports[0].percent,12)
assert.equal(await get('media/'+id),'sample')
await get('admin/remove',{id})
assert.equal((await get('state')).reports.length,0)
await get('assistant',{text:'Салом'},'visitor',503)
addExamples()
assert.equal(apartments.length,52)
assert(matches({monthly:8000,upfront:200000,rooms:3}).some(r=>r.a.area===88))
assert(matches({monthly:7999,upfront:200000,rooms:3}).length===0)
assert(matches({budget:500000}).every(r=>!r.a.demo))
assert(matches({upfront:150000}).length===0)
for(const item of ['/','/assets/evening.webp','/complex.js','/offer.js','/assets/block-A.pdf']){
 const resp=await worker.fetch(new Request('https://local.invalid'+item),env)
 assert.equal(resp.status,200)
}
console.log('OK · 52 shapes including illustrative blocks, filters, roles, lead, duplicate, pricing, holds, reports, media, assets')
