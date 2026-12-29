import {rules,quote} from './pricing.js'
import {apartments} from './plans.js'
export const heights={A:22,B:18,V:18,G:22}
export const names={A:'А',B:'Б',V:'В',G:'Г'}
export const fromBlock=b=>({A:'A',G:'G',B:'A',V:'G'})[b]
export const data={admin:false,ai:false,reports:[],stock:[],online:false}
export async function api(url,body){
 const form=body instanceof FormData
 const options=body?{method:'POST',headers:{'X-KS':'1',...(form?{}:{'Content-Type':'application/json'})},body:form?body:JSON.stringify(body)}:{}
 const r=await fetch('/api/'+url,{...options,cache:'no-store',signal:AbortSignal.timeout(form?90000:25000)})
 const j=await r.json()
 if(!r.ok)throw Error(j.error||'server')
 return j
}
export async function loadState(){
 const result=await api('state')
 Object.assign(data,result,{online:true})
 rules.rate=data.rate
}
export const statusWords=(t,s)=>({unknown:t('Наличие уточняется','Дастрасӣ санҷида мешавад'),free:t('Свободна','Озод'),sold:t('Продана','Фурӯхта шуд'),reserved:t('Забронирована','Банд шудааст')})[s]||''
export function status(a,floor,demo=false){
 if(!floor||!a)return 'unknown'
 const row=data.stock.find(r=>r.unit===a.id&&r.floor===floor)
 if(row)return row.status
 if(!demo)return 'unknown'
 const i=apartments.indexOf(a)
 return ['free','reserved','free','free','sold','free','unknown'][(i*3+floor)%7]
}
export function matches({budget=Infinity,upfront=0,monthly=Infinity,months=30,rooms=0,freeOnly=false}){
 const results=[]
 for(const a of apartments){
  if(a.demo||rooms&&rooms!==a.n)continue
  const floors=data.stock.filter(s=>s.unit===a.id&&s.status==='free').map(row=>row.floor).sort((x,y)=>x-y)
  if(freeOnly&&!floors.length)continue
  const q=quote(a,upfront,months)
  if(q.total>budget||upfront&&upfront<q.min||Math.max(q.monthly,q.last)>monthly)continue
  if(!upfront&&monthly!==Infinity&&q.fullOnly)continue
  const row=results.find(row=>row.a.b===a.b&&row.a.area===a.area)
  if(row){if(floors.length)row.options.push({a,floors});continue}
  results.push({a,q,options:floors.length?[{a,floors}]:[]})
 }
 return results.sort((a,b)=>a.q.total-b.q.total)
}
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
