import {mountComplex} from './complex.js'
import {heights,names,esc,data} from './data.js'

const places=[
 [38.556816,68.799613,'Вокзал Душанбе-1','Вокзали Душанбе-1','Железнодорожный вокзал','Вокзали роҳи оҳан','https://www.tutu.ru/poezda/station/map/6600000/'],
 [38.557844,68.800228,'Остановка «Вокзал»','Истгоҳи «Вокзал»','Городской транспорт','Нақлиёти шаҳрӣ','https://tj.near-place.com/vokzal-dushanbe'],
 [38.558281,68.795841,'Школа №100','Мактаби №100','ул. М. Назаршоева, 17/4','кӯч. М. Назаршоев, 17/4','https://yandex.tj/maps/10318/dushanbe/house/YkEYcQ5lQUEGQF1ifXl0eX5rZA%3D%3D/inside/'],
 [38.559042,68.803270,'Железнодорожная больница','Беморхонаи роҳи оҳан','ул. М. Назаршоева, 43','кӯч. М. Назаршоев, 43','https://yandex.com/maps/10318/dushanbe/house/YkEYfgdjS0IHQF1ifXl0eHxnZg%3D%3D/inside/'],
 [38.561574,68.800054,'ТЦ «Садбарг»','Маркази савдои «Садбарг»','проспект Рудаки, 10','хиёбони Рӯдакӣ, 10','https://yandex.tj/maps/10318/dushanbe/house/YkEYfgdgSUADQF1ifXl3cHlkYA%3D%3D/inside/'],
 [38.555556,68.803056,'Парк Шохмансур','Боғи ноҳияи Шоҳмансур','За железной дорогой','Паси роҳи оҳан','https://ru.wikipedia.org/wiki/Парк_района_Шохмансур']
]
export function explore({$,all,t,state,pressed,openFloor}){
 let tower=null,floor=null,dark=false,band=1,active=0,report=0,phase=0
 const viewer=mountComplex($('#district'),{heights,lang:state.lang,onPick:(b,n)=>{tower=b;floor=n;showTower()}})
 function showTower(){
  const available=tower&&floor>2&&floor<heights[tower]
  $('#estateTitle').textContent=tower?t('Блок ','Блоки ')+names[tower]+' · '+heights[tower]+t(' этажей',' ошёна'):t('Выберите корпус','Биноро интихоб кунед')
  $('#towers').innerHTML=['A','B','V','G'].map(id=>'<button data-tower="'+id+'" aria-pressed="'+(id===tower)+'">'+names[id]+'</button>').join('')
  $('#levelGroup').hidden=!tower
  if(tower){
   $('#level').innerHTML='<option value="">'+t('Выбрать этаж','Интихоби ошёна')+'</option>'+Array.from({length:heights[tower]},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+t(' этаж',' ошёна')+'</option>').join('')
   $('#level').value=floor||''
  }
  $('#levelHint').textContent=!floor?'':floor<3?t('Магазины и сервисы','Мағозаҳо ва хизматрасонӣ'):floor===heights[tower]?t('Пентхаусы. Планировки уточняйте у менеджера.','Пентҳаусҳо. Тарҳҳоро аз менеҷер пурсед.'):['B','V'].includes(tower)?t('Демонстрационная планировка','Тарҳи намунавӣ'):t('Пример типового этажа','Намунаи ошёнаи маъмулӣ')
  $('#floorGo').disabled=!!floor&&!available
  $('#floorGo').textContent=available?t('Открыть план этажа','Кушодани тарҳи ошёна'):t('К планировкам','Ба тарҳҳо')
 }
 function lighting(on){
  dark=on;viewer.setNight(on)
  pressed($('#day'),!on);pressed($('#night'),on)
  $('#estate').classList.toggle('isNight',on)
 }
 $('#day').onclick=()=>lighting(false)
 $('#night').onclick=()=>lighting(true)
 $('#left3').onclick=()=>viewer.rotate(-Math.PI/4)
 $('#right3').onclick=()=>viewer.rotate(Math.PI/4)
 function focus(b,n){tower=b;floor=n;viewer.focus(b,n);showTower()}
 $('#home3').onclick=()=>focus(null,null)
 $('#towers').onclick=e=>{if(e.target.dataset.tower)focus(e.target.dataset.tower,null)}
 $('#level').onchange=e=>focus(tower,+e.target.value||null)
 $('#floorGo').onclick=()=>{if(tower)openFloor(tower,floor);$('#plans').scrollIntoView()}
 $('#viewGo').onclick=()=>{showView(floor?(floor<7?0:floor<14?1:2):1);$('#outlook').scrollIntoView()}
 const frame=$('#viewFrame')
 function showView(n){
  band=n
  all('[data-view]').forEach(el=>pressed(el,+el.dataset.view===band))
  all('.viewPhoto').forEach((el,i)=>el.classList.toggle('current',i===n))
 }
 all('[data-view]').forEach(b=>b.onclick=()=>showView(+b.dataset.view))
 let from=null,pos=50
 frame.onpointerdown=e=>{frame.setPointerCapture(e.pointerId);from={x:e.clientX,pos}}
 frame.onpointermove=e=>{
  if(!from)return
  pos=Math.max(0,Math.min(100,from.pos+(from.x-e.clientX)*110/frame.clientWidth))
  frame.style.setProperty('--pan',pos+'%')
 }
 frame.onpointercancel=frame.onpointerup=()=>from=null
 function near(i){
  active=i
  const [lat,lon,,,ru,tg,url]=places[i]
  all('[data-place]').forEach(el=>pressed(el,+el.dataset.place===i))
  $('#placeAddress').innerHTML=t(ru,tg)+' · <a target="_blank" rel="noopener noreferrer" href="'+url+'">'+t('Источник','Манбаъ')+'</a>'
  $('#goMap').href='https://www.google.com/maps/search/?api=1&query='+lat+','+lon
 }
 function map(){
  $('#nearby').innerHTML=places.map((p,i)=>'<button data-place="'+i+'"><b>'+(i+1)+'</b>'+t(p[2],p[3])+'</button>').join('')
  $('#pins').innerHTML=places.map(([lat,lon,ru,tg],i)=>'<button title="'+t(ru,tg)+'" aria-label="'+t(ru,tg)+'" data-place="'+i+'" style="left:'+((lon-68.7945)/.0104*100)+'%;top:'+((38.5627-lat)/.0084*100)+'%">'+(i+1)+'</button>').join('')
  near(active)
 }
 $('#neighborhood').onclick=e=>{const b=e.target.closest('[data-place]');if(b)near(+b.dataset.place)}
 const examples=[
  ['26','Площадка и фундамент','Майдон ва таҳкурсӣ','Подготовка участка и устройство основания для корпусов.','Омодасозии майдон ва сохтани таҳкурсии биноҳо.'],
  ['17','Каркас и фасады','Сохтор ва намои бино','Возведение этажей, наружных стен и монтаж фасадов.','Сохтмони ошёнаҳо, деворҳои берунӣ ва насби рӯйпӯш.'],
  ['10','Инженерные сети','Шабакаҳои муҳандисӣ','Подключение воды, отопления, электроснабжения и лифтов.','Пайвасткунии об, гармӣ, барқ ва лифтҳо.'],
  ['21','Благоустройство','Ободонӣ','Озеленение двора и обустройство площадок.','Сабзкорӣ ва ободонии майдончаҳои ҳавлӣ.']
 ]
 function reports(){
  const list=data.reports,preview=!list.length
  if(report>=list.length)report=0
  const row=list[report],img=examples[phase]
  const media=row?.kind?'<'+(row.kind.startsWith('video/')?'video controls preload="metadata"':'img alt=""')+' src="/api/media/'+row.id+'">'+(row.kind.startsWith('video/')?'</video>':''):'<img loading="lazy" src="assets/'+(preview?img[0]:'10')+'.webp" alt=""><span>'+t('Визуализация','Тасвири намунавӣ')+'</span>'
  const period=(date)=>new Intl.DateTimeFormat(state.lang==='ru'?'ru':'tg',{year:'numeric',month:'long',timeZone:'UTC'}).format(new Date(date+'-01T00:00:00Z'))
  const options=preview?examples.map(item=>t(item[1],item[2])):list.map(r=>period(r.month))
  $('#reports').innerHTML='<div class="reportMedia">'+media+'</div><div class="reportBody"><div class="kicker">'+(preview?t('Пример этапов','Намунаи марҳилаҳо'):period(row.month))+'</div><h3>'+(preview?t(img[1],img[2]):row.percent===null?t('Отчёт за месяц','Ҳисоботи моҳона'):row.percent+'% '+t('готовности','омодагӣ'))+'</h3>'+
  (row&&row.percent!==null?'<progress max="100" value="'+row.percent+'"></progress>':'')+'<p>'+esc(preview?t(img[3],img[4]):row[state.lang])+'</p><div class="reportTabs">'+options.map((v,i)=>'<button data-report="'+i+'" aria-pressed="'+(i===(preview?phase:report))+'">'+v+'</button>').join('')+'</div>'+(preview?'<p class="subtle">'+t('Отчёты со стройки пока не опубликованы. Здесь показана общая последовательность работ.','Ҳисоботи сохтмон ҳоло нашр нашудааст. Дар ин ҷо тартиби умумии корҳо нишон дода шудааст.')+'</p>':'')+'</div>'
 }
 $('#reports').onclick=e=>{if(e.target.dataset.report!=null){if(data.reports.length)report=+e.target.dataset.report;else phase=+e.target.dataset.report;reports()}}
 function translate(){viewer.setLang(state.lang);showTower();lighting(dark);showView(band);map();reports()}
 return {translate,reports}
}
