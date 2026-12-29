import {api,data,statusWords,esc} from './data.js'
import {apartments} from './plans.js'
import {rules} from './pricing.js'
export function office({$,t,state,label,pick,amt,cash,sync,present}){
 const body=$('#officeBody'),notice=$('#officeNote')
 const options=(arr,chosen)=>arr.map(([v,title])=>'<option value="'+esc(v)+'" '+(v===chosen?'selected':'')+'>'+esc(title)+'</option>').join('')
 const sel=(name,arr,v)=>'<div class="selectWrap"><select name="'+name+'">'+options(arr,v)+'</select><i data-i="down">⌄</i></div>'
 const save=()=>'<button class="btn dark">'+t('Сохранить','Сабт')+'</button>'
 let tab=0,leads=[],filter='',find=''
 const tell=(str,err=false)=>{notice.textContent=str;notice.classList.toggle('error',err)}
 function error(e){
  tell(({conflict:t('Запись обновлена. Откройте раздел заново.','Маълумот нав шуд. Бахшро аз нав кушоед.'),month:t('За этот месяц уже есть отчёт.','Ҳисоботи ин моҳ аллакай ҳаст.'),size:t('Файл слишком большой. До 20 МБ.','Ҳаҷми файл аз 20 МБ зиёд аст.'),media:t('Нужен JPG, PNG, WebP, MP4 или WebM до 20 МБ.','JPG, PNG, WebP, MP4 ё WebM то 20 МБ лозим аст.')})[e.message]||t('Не удалось выполнить действие. Обновите страницу.','Амал иҷро нашуд. Саҳифаро нав кунед.'),true)
 }
 async function write(form,url,params){
  const btn=form.querySelector('button')
  btn.disabled=true;tell(t('Сохранение…','Сабт…'))
  try{await api('admin/'+url,params);await sync();await go(tab);tell(t('Сохранено','Сабт шуд'))}
  catch(e){error(e)}
  finally{btn.disabled=false}
 }
 function crm(){
  const stages=[['new',t('Новая','Нав')],['contact',t('Связались','Тамос шуд')],['visit',t('Просмотр','Боздид')],['hold',t('Запрос брони','Дархости банд')],['won',t('Сделка','Фурӯш')],['lost',t('Закрыта','Пӯшида')]]
  body.innerHTML='<div class="crmSearch"><input type="search" value="'+esc(find)+'" placeholder="'+t('Имя или телефон','Ном ё телефон')+'">'+sel('filter',[['',t('Все заявки','Ҳамаи дархостҳо')],...stages],filter)+'</div><p class="subtle">'+t('Этап заявки не меняет наличие квартиры. Бронь оформляется во вкладке «Квартиры».','Марҳилаи дархост ҳолати хонаро тағйир намедиҳад. Барои банд кардан ба «Хонаҳо» гузаред.')+'</p><div id="leadList"></div>'
  function list(){
   const rows=leads.filter(r=>(!filter||filter===r.stage)&&(r.name+' '+r.phone).toLowerCase().includes(find.toLowerCase()))
   $('#leadList').innerHTML=''
   if(!rows.length)$('#leadList').textContent=t('Заявок пока нет.','Ҳоло дархосте нест.')
   for(const row of rows){
    const el=document.createElement('form')
    const a=pick(row.unit)
    const date=new Date(row.created).toLocaleString(state.lang==='ru'?'ru-RU':'tg-TJ',{timeZone:'Asia/Dushanbe'})
    el.innerHTML='<div><b>'+esc(row.name)+'</b> · <a href="tel:'+esc(row.phone)+'">'+esc(row.phone)+'</a><p>'+esc(a?label(a):row.unit)+(row.floor?' · '+t('Этаж ','Ошёнаи ')+row.floor:'')+'</p><p>'+cash(row.price)+' · '+(row.term?t('взнос ','пешпардохт ')+amt(row.upfront)+' · '+row.term+t(' мес.',' моҳ'):t('полная оплата','пардохти пурра'))+'</p><small>'+date+' · '+row.lang.toUpperCase()+'</small></div><label>'+t('Этап','Марҳила')+sel('stage',stages,row.stage)+'</label><label>'+t('Заметка менеджера','Қайди менеҷер')+'<textarea name="note" maxlength="1500">'+esc(row.note)+'</textarea></label>'+save()
    el.onsubmit=e=>{e.preventDefault();write(el,'lead',{id:row.id,updated:row.updated,stage:el.elements.stage.value,note:el.elements.note.value})}
    $('#leadList').append(el)
   }
  }
  $('.crmSearch input').oninput=e=>{find=e.target.value;list()}
  $('.crmSearch select').onchange=e=>{filter=e.target.value;list()}
  list()
 }
 function stock(){
  const rows=apartments.filter(a=>!a.demo).map(a=>[a.id,label(a)])
  const floors=Array.from({length:19},(_,i)=>[i+3,i+3])
  const statuses=['unknown','free','reserved','sold'].map(s=>[s,statusWords(t,s)])
  body.innerHTML='<h3>'+t('Наличие и бронь','Ҳолат ва бандкунӣ')+'</h3><p class="subtle">'+t('Изменяйте статус только после подтверждения. Укажите положение квартиры на плане А или Г и этаж.','Ҳолатро танҳо пас аз тасдиқ иваз кунед. Ҷойи хона дар тарҳи А ё Г ва ошёнаро интихоб кунед.')+'</p><form id="stockEdit"><label>'+t('Квартира','Хона')+sel('unit',rows,state.unit?.id)+'</label><label>'+t('Этаж','Ошёна')+sel('floor',floors,state.floor)+'</label><label>'+t('Статус','Ҳолат')+sel('status',statuses,'unknown')+'</label>'+save()+'</form><div class="statusList"></div>'
  const f=$('#stockEdit'),v=f.elements
  let updated
  function check(){
   const row=data.stock.find(x=>x.unit===v.unit.value&&x.floor===+v.floor.value)
   updated=row?.updated||0;v.status.value=row?.status||'unknown'
  }
  v.unit.onchange=v.floor.onchange=check;check()
  f.onsubmit=e=>{e.preventDefault();write(f,'stock',{unit:v.unit.value,floor:+v.floor.value,status:v.status.value,updated})}
  for(const r of data.stock.filter(x=>x.status!=='unknown'&&pick(x.unit)).sort((a,b)=>a.floor-b.floor)){
   const btn=document.createElement('button')
   btn.innerHTML='<i class="swatch '+r.status+'"></i>'+label(pick(r.unit))+' · '+t('этаж ','ошёнаи ')+r.floor+' · '+statusWords(t,r.status)
   btn.onclick=()=>{v.unit.value=r.unit;v.floor.value=r.floor;check();f.scrollIntoView({block:'center'})}
   $('.statusList').append(btn)
  }
 }
 function rate(){
  body.innerHTML='<h3>'+t('Единая цена за м²','Нархи ягонаи 1 м²')+'</h3><form id="rateEdit"><label>'+t('Сомони за м²','Сомонӣ барои 1 м²')+'<input type="number" name="rate" min="100" max="100000" value="'+rules.rate+'" required></label>'+save()+'</form><p class="subtle">'+t('Обновит расчёты на сайте и предложения PDF. Старые заявки сохранят исходную цену.','Ҳисобҳо дар сомона ва PDF нав мешаванд. Нархи дархостҳои пешина боқӣ мемонад.')+'</p>'
  $('#rateEdit').onsubmit=e=>{e.preventDefault();const f=e.target;if(confirm(t('Изменить цену за м² на всём сайте?','Нархи 1 м² дар тамоми сомона нав шавад?')))write(f,'rate',{rate:+f.elements.rate.value})}
 }
 function reports(){
  body.innerHTML='<form id="newsEdit"><label>'+t('Месяц','Моҳ')+'<input type="month" name="month" required></label><label>'+t('Готовность, % · необязательно','Омодагӣ, % · ихтиёрӣ')+'<input type="number" name="percent" min="0" max="100"></label><label>Русский<textarea name="ru" maxlength="800" required></textarea></label><label>Тоҷикӣ<textarea name="tg" maxlength="800" required></textarea></label><label>'+t('Фото или видео до 20 МБ','Акс ё видео то 20 МБ')+'<input type="file" name="media" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"></label><button class="btn dark">'+t('Опубликовать отчёт','Нашри ҳисобот')+'</button></form><div class="statusList"></div>'
  $('#newsEdit').onsubmit=e=>{e.preventDefault();const p=new FormData(e.target);if(p.get('media').size>20971520)return error(Error('size'));write(e.target,'report',p)}
  for(const r of data.reports){
   const row=document.createElement('div')
   row.innerHTML='<p>'+r.month+' · '+esc(r[state.lang])+'</p><button>'+t('Удалить отчёт','Ҳазфи ҳисобот')+'</button>'
   row.querySelector('button').onclick=()=>{if(confirm(t('Удалить отчёт вместе с файлом?','Ҳисобот бо файл ҳазф шавад?')))write(row,'remove',{id:r.id})}
   $('.statusList').append(row)
  }
 }
 async function go(to){
  tab=to;tell('')
  $('#officeTabs').innerHTML=[t('Заявки','Дархостҳо'),t('Квартиры','Хонаҳо'),t('Цена','Нарх'),t('Стройка','Сохтмон')].map((l,i)=>'<button data-tab="'+i+'" aria-pressed="'+(tab===i)+'">'+l+'</button>').join('')
  if(tab===0){
   body.textContent=t('Загрузка…','Боргирӣ…')
   try{leads=(await api('admin/leads')).leads;if(tab===0)crm()}catch(e){body.replaceChildren();error(e)}
  }else [null,stock,rate,reports][tab]()
 }
 $('#officeTabs').onclick=e=>{if(e.target.dataset.tab)go(+e.target.dataset.tab)}
 $('#openAdmin').onclick=()=>{if(!data.admin)return;present($('#office'));go(0)}
 $('#office').onclose=()=>{leads=[];find='';body.replaceChildren()}
}
