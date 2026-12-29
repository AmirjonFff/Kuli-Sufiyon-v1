import assert from 'node:assert/strict'
import {apartments,sheets,layouts} from './client/plans.js'
import {quote} from './client/pricing.js'
import {existsSync,readFileSync} from 'node:fs'
for (const match of readFileSync('client/index.html','utf8').matchAll(/(?:src|href)="(assets\/[^"]+)"/g))
  assert(existsSync('client/'+match[1]),match[1])
for(const file of ['mapA.png','mapG.png','block-A.pdf','block-G.pdf','living.webp','bed.webp','kitchen.webp'])
  assert(existsSync('client/assets/'+file),file)
const inside=({pts},x,y)=>{
 let odd=false
 for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
  const [a,b]=[pts[i],pts[i+1]],[c,d]=[pts[j],pts[j+1]]
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)odd=!odd
 }
 return odd
}
assert.equal(apartments.length,26)
assert.equal(new Set(apartments.map(a=>a.id)).size,26)
for (const [block,count,total] of [['A',12,9038],['G',14,10121]]){
 const flats=apartments.filter(a=>a.b===block)
 assert.equal(flats.length,count)
 assert.equal(flats.reduce((n,a)=>n+Math.round(10*a.area),0),total)
 for(const unit of flats){
  assert.deepEqual(flats.filter(a=>inside(a,unit.x,unit.y)).map(v=>v.id),[unit.id])
  assert(unit.pts.every((v,i)=>v>=0&&v<=sheets[block][i%2]))
  assert(layouts.find(a=>a.b===block&&a.area===unit.area))
 }
}
for(const [n,areas] of [[1,[37.9,38.2,39.2,52.8,55.5,75.1]],[2,[77.5,97.3]],[3,[88,97.7,107.9,111.3]]])
 assert.deepEqual([...new Set(apartments.filter(a=>a.n===n).map(a=>a.area))],areas)
let checked=0
for (const unit of apartments){
 const price=Math.round(unit.area*5000)
 for(let months=1;months<=30;months++){
  for(const deposit of [0,199500,200000,235000,price-500,price,600000]){
   const q=quote(unit,deposit,months)
   assert.equal(q.total,price)
   assert.equal(q.fullOnly,price<=200000)
   assert.equal(q.first,Math.min(price,Math.max(deposit,200000)))
   assert.equal(q.left,price-q.first)
   assert.equal(q.months,q.left?months:0)
   assert.equal(q.first*100+Math.round(100*q.monthly)*(months-1)+Math.round(100*q.last),price*100)
   checked++
  }
 }
}
assert.equal(quote({area:77.5}).monthly,6250)
assert.equal(quote({area:37.9}).total,189500)
assert.equal(quote({area:111.3}).last,11883.43)
assert.equal(quote({area:150}).min,225000)
console.log('OK · 26 apartment labels, 12 sizes, assets and '+checked+' payment cases')
import {initialSelection,chooseUnit,browse} from './client/selection.js'
for(const b of Object.keys(sheets)){
 for(const filter of [0,1,2,3]){
  const fresh=initialSelection()
  assert.equal(fresh.unit,null)
  browse(fresh,b,filter)
  assert.equal(fresh.unit,null)
  assert.equal(fresh.filter,filter)
  assert.equal(fresh.blockId,b)
  for(const flat of apartments){
   const state={...fresh}
   chooseUnit(state,flat)
   assert.equal(state.blockId,flat.b)
   assert.equal(state.filter,filter===flat.n?filter:0)
   assert.equal(state.unit,flat)
   state.deposit=210000
   state.months=14
   browse(state,flat.b,flat.n)
   assert.equal(state.unit,flat)
   assert.equal(state.deposit,210000)
   browse(state,flat.b,flat.n%3+1)
   assert.equal(state.unit,null)
   assert.equal(state.deposit,0)
   assert.equal(state.months,30)
   chooseUnit(state,flat)
   browse(state,flat.b==='G'?'A':'G',0)
   assert.equal(state.unit,null)
   chooseUnit(state,flat)
   chooseUnit(state,null)
   assert.equal(state.unit,null)
  }
 }
}
console.log('OK · empty selection, reset, switching drawings, filters and calculator')
