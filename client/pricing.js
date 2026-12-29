// Single source for calculator, selected apartment, assistant and contact draft.
// All monetary arithmetic except display is kept in integer dirams.
export const rules=Object.seal({rate:5000,minimum:200000,fraction:0.30,months:30})
export function quote(unit,requested=0,term=rules.months,price=rules.rate){
 const total=Math.round(unit.area*price)
 const fullOnly=total<=rules.minimum
 const min=Math.min(total,Math.max(Math.ceil(total*rules.fraction),rules.minimum))
 const first=Math.min(total,Math.max(min,Math.round(Number(requested)||0)))
 const left=total-first
 const months=left?Math.min(rules.months,Math.max(1,Math.round(Number(term)||1))):0
 const regular=months?Math.round(left*100/months):0
 const last=months?left*100-regular*(months-1):0
 return {total,min,first,left,months,monthly:regular/100,last:last/100,fullOnly}
}
