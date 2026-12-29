import {data,status,statusWords,heights,matches} from './data.js'
import {rules} from './pricing.js'
import {downloadOffer} from './offer.js'
import {drawModel} from './viewer.js'

export function market({$,all,state,choose,changeView,updateSelected,sq,t,room,side,block,amt,cash,bill,pick,period}){
 const floorTitle=n=>n?t('Этаж ','Ошёнаи ')+n:t('Типовой этаж','Ошёнаи намунавӣ')
 const preview=b=>b==='B'||b==='V'
 const form=$('#finderForm')
 const levelOptions=b=>'<option value="">'+floorTitle(null)+'</option>'+Array.from({length:heights[b]-3},(_,i)=>'<option value="'+(i+3)+'">'+floorTitle(i+3)+'</option>').join('')
 function stock(){
  const {blockId:b,unit:a,floor,example}=state
  const fake=preview(b)
  $('#stockNote').textContent=[
   fake?t('Блок '+(b==='B'?'Б':'В')+' показан для примера. Точный план ещё не предоставлен.','Тарҳи ин блок намунавӣ аст. Нақшаи дақиқ ҳоло дастрас нест.'):'',
   example?t('Цвета без подтверждённых данных показаны для примера.','Рангҳо бе маълумоти тасдиқшуда намунавӣ мебошанд.'):floor?t('Типовая планировка. Цветные статусы обновляет отдел продаж.','Тарҳи намунавӣ. Ҳолатҳоро шуъбаи фурӯш нав мекунад.'):t('Выберите этаж, чтобы проверить наличие.','Барои дидани ҳолати хонаҳо ошёнаро интихоб кунед.')
  ].filter(Boolean).join(' ')
  $('#showDemo').checked=!!example
  $('#floorTitle').textContent=floorTitle(floor)
  $('#pdf').hidden=fake
  $('#legend').innerHTML=['free','reserved','sold','unknown'].map(s=>'<span><i class="swatch '+s+'"></i>'+statusWords(t,s)+'</span>').join('')
  for(const select of [$('#stockFloor'),$('#calcFloor')]){
   select.innerHTML=levelOptions(b);select.value=floor||''
  }
  $('#levelCalc').hidden=!a
  if(a){
   $('#calcAvailability').textContent=a.demo?t('Пример планировки. Продажи не подтверждены.','Тарҳи намунавӣ. Фурӯш тасдиқ нашудааст.'):statusWords(t,status(a,floor))
   $('#pickedLabel').textContent=block(a)+' · '+room(a)+(floor?' · '+floorTitle(floor):'')
  }
  for(const el of all('[data-apt]')){
   const u=pick(el.dataset.apt),s=status(u,floor,example)
   el.dataset.status=s
   el.setAttribute('aria-label',[block(u),room(u),sq(u),side(u),floor?statusWords(t,s):''].filter(Boolean).join(' · '))
  }
  $('#saleTerms').textContent=$('#saleTerms').dataset.l.split('|')[state.lang==='ru'?0:1].replace('5 000',amt(rules.rate))
 }
 function openFloor(b,n){state.floor=n;state.example=false;state.unit=null;state.deposit=0;state.months=30;state.blockId=b;changeView(b,0)}
 $('#showDemo').onchange=e=>{state.example=e.target.checked;if(state.example&&!state.floor)state.floor=3;updateSelected()}
 for(const el of [$('#stockFloor'),$('#calcFloor')])el.onchange=e=>{state.floor=+e.target.value||null;if(!state.floor)state.example=false;updateSelected()}
 function find(){
  const n=k=>form.elements.namedItem(k).value
  const months=+n('months'),upfront=+n('upfront'),rows=matches({budget:n('budget')===''?Infinity:+n('budget'),upfront,monthly:n('monthly')===''?Infinity:+n('monthly'),months,rooms:+n('rooms'),freeOnly:form.elements.freeOnly.checked})
  const results=rows.filter(r=>n('upfront')===''||upfront>=r.q.min)
  $('#matches').innerHTML=results.length?'<p>'+t('Подходящих планировок','Тарҳҳои мувофиқ')+' · '+results.length+'</p>': '<p>'+t('Подходящих вариантов нет. Проверьте взнос и срок или отключите фильтр подтверждённых квартир.','Варианти мувофиқ ёфт нашуд. Пешпардохт ва муҳлатро санҷед ё филтри хонаҳои тасдиқшударо хомӯш кунед.')+'</p>'
  for(const {a,q,options} of results){
   const apt=options[0]?.a||a,floor=options[0]?.floors[0]||null
   const b=document.createElement('button')
   b.className='matchRow'
   b.innerHTML='<span><strong>'+block(apt)+' · '+sq(apt)+'</strong><small>'+room(apt)+' · '+(floor?floorTitle(floor):statusWords(t,'unknown'))+'</small></span><span>'+cash(q.total)+'<small>'+(q.left?t('Взнос ','Пешпардохт ')+amt(q.first):t('Полная оплата','Пардохти пурра'))+'</small></span><b>'+(q.left?amt(q.monthly)+t(' в месяц',' дар як моҳ'):t('Без рассрочки','Бе насия'))+'</b><span class="chooseMatch">'+t('Выбрать','Интихоб')+'</span>'
   b.onclick=()=>{state.example=false;state.months=months;choose(apt,{alert:false});state.floor=floor;state.deposit=q.first;updateSelected();$('#finance').scrollIntoView()}
   $('#matches').append(b)
  }
 }
 form.onsubmit=e=>{e.preventDefault();find()}
 form.onreset=()=>$('#matches').replaceChildren()
 form.oninput=()=>$('#matches').replaceChildren()
 $('#offer').onclick=async()=>{
  const a=state.unit
  if(!a)return
  const model=document.createElement('canvas')
  $('#offerError').textContent='';$('#offer').disabled=true
  try{
   model.style.cssText='position:fixed;left:-2000px;top:0;width:760px;height:620px;pointer-events:none'
   document.body.append(model);drawModel(model,a)
   await downloadOffer({unit:a,model,lang:state.lang,quote:bill(),rate:rules.rate,floor:state.floor,availability:statusWords(t,status(a,state.floor)),demo:!!a.demo||!!state.example,buildLabel:block(a),roomLabel:room(a),sideLabel:side(a),photo:$('.slides img')})
  }catch{$('#offerError').textContent=t('Не удалось собрать PDF. Повторите попытку.','PDF омода нашуд. Дубора кӯшиш кунед.')}
  finally{model.remove();$('#offer').disabled=false}
 }
 return {stock,openFloor,refresh(){if($('#matches').children.length)find()}}
}
