import { project, projectId, gul, names } from './catalog.js'
const $ = (s) => document.querySelector(s)
const label = (sel, v) => {
  $(sel).dataset.l = v
}
export function setupProject() {
  document.body.classList.toggle('guliston', gul)
  $('.menuSocials').append($('#contacts .socialLinks').cloneNode(true))
  const link = (id, ru, tg) =>
    '<a href="?project=' +
    id +
    '" ' +
    (projectId === id ? 'aria-current="page"' : '') +
    ' data-l="' +
    ru +
    '|' +
    tg +
    '"></a>'
  $('.intro').insertAdjacentHTML(
    'afterbegin',
    '<div class="projectPick">' +
      link('station', 'Вокзал', 'Вокзал') +
      link('guliston', 'Гулистон · Цирк', 'Гулистон · Сирк') +
      '</div>'
  )
  const brand = $('.head .brand')
  brand.insertAdjacentHTML(
    'afterend',
    '<a class="swap" href="?project=' +
      (gul ? 'station' : 'guliston') +
      '" data-l="' +
      (gul ? 'К вокзалу|Ба вокзал' : 'Гулистон|Гулистон') +
      '"></a>'
  )
  $('.blockTabs').innerHTML = Object.keys(project.heights)
    .map(
      (id) =>
        '<button data-block="' +
        id +
        '" data-letter="' +
        names[id] +
        '" data-l="Блок ' +
        names[id] +
        '|Блоки ' +
        names[id] +
        '"></button>'
    )
    .join('')
  for (const field of document.querySelectorAll('#compareMonths,#months,[name=months]')) {
    field.min = project.minTerm
    field.max = project.months
    field.defaultValue = project.months
    field.value = project.months
  }
  $('#months').nextElementSibling.innerHTML =
    '<span>' + project.minTerm + '</span><span>' + project.months + '</span>'
  $('#startCalc').insertAdjacentHTML(
    'afterend',
    '<div class="result startCalc" id="askPrice" hidden><h3></h3><p></p><button class="btn gold" data-openchat="lead" data-l="Запросить цену|Дархости нарх"></button></div>'
  )
  $('#stockNote').insertAdjacentHTML(
    'afterend',
    '<p id="netNotice" class="terms" hidden data-l="Нет связи с сервером. Проверьте цену и наличие у менеджера.|Пайвастшавӣ ба сервер қатъ шуд. Нарх ва дастрасиро аз менеҷер пурсед."></p>'
  )
  $('#progress').querySelector('h2').insertAdjacentHTML('afterend', '<div id="phases"></div>')
  $('#neighborhood .terms').id = 'distanceNote'
  label('#district', 'Интерактивный макет корпусов|Макети интерактивии биноҳо')
  $('#district').dataset.a = $('#district').dataset.l
  delete $('#district').dataset.l
  if (!gul) return
  document.querySelector('meta[name=description]').content =
    'Гулистон, Душанбе. Квартиры на проспекте Н. Карабаева рядом с цирком. Дома Д, Е и Ж. Рассрочка 24–36 месяцев.'
  label('.location span', 'Душанбе · проспект Н. Карабаева|Душанбе · хиёбони Н. Қаробоев')
  $('.intro h1').textContent = 'Гулистон'
  label(
    '.intro>p',
    'У цирка, на первом перекрёстке в сторону «Молодёжного»|Назди Сирк, чорроҳаи аввал ба самти «Молодёжный»'
  )
  label(
    'footer .place span',
    'Душанбе, Гулистон. Первый перекрёсток между цирком и «Молодёжным», справа в сторону Душанбинки.|Душанбе, Гулистон. Чорроҳаи аввал байни Сирк ва «Молодёжный», тарафи рости роҳи Душанбинка.'
  )
  $('.numbers strong').textContent = '16–18'
  $('.numbers>div:nth-child(2) strong').innerHTML = '39,6–120 <small>м²</small>'
  label('.numbers>div:last-child span', 'Рассрочка на 24–36 месяцев|Насия ба муҳлати 24–36 моҳ')
  ;['g-hero', 'g19', 'g16', 'g08'].forEach((f, i) => {
    const el = $('.slides').querySelectorAll('img')[i]
    el.src = 'assets/' + f + '.webp'
    el.className = i ? 'printed' : 'current'
  })
  $('.courtyard').src = 'assets/g08.webp'
  $('.aerial').src = 'assets/g16.webp'
  label(
    '#estate .terms',
    'Планы Д, Е и Ж взяты из PDF. На схеме блок Д имеет 16 этажей, Е и Ж — 18. Макет и отделка показаны для примера. Часть площадей есть только на чертеже, наличие уточняйте у менеджера.|Тарҳҳои Д, Е ва Ж аз PDF гирифта шудаанд. Д 16 ошёна, Е ва Ж 18 ошёна доранд. Макет ва ороиш намунавӣ мебошанд. Дастрасии хонаҳои дар нақша бударо аз менеҷер пурсед.'
  )
  label('#project h2', 'Три корпуса в Гулистоне|Се бино дар Гулистон')
  label(
    '.aboutText>p',
    'На нижних этажах запланированы магазины и сервисы, кабинеты семейной медицины, участкового и службы управления домом.|Дар ошёнаҳои поён мағозаҳо, марказҳои хизматрасонӣ, утоқҳои тибби оилавӣ, нозири минтақавӣ ва идораи манзилҳо пешбинӣ шудаанд.'
  )
  label(
    '.accordions details p',
    'В саду предусмотрены прогулочные дорожки, игровые и спортивные площадки. Паркинг занимает два уровня.|Дар боғ роҳравҳо барои сайругашт, майдончаҳои кӯдакона ва варзишӣ пешбинӣ шудаанд. Таваққуфгоҳ ду сатҳ дорад.'
  )
  label(
    '.accordions details:nth-child(2) p',
    'Одно-, двух- и трёхкомнатные квартиры с балконами и двумя–пятью окнами. Предусмотрен раздельный санузел.|Хонаҳои як, ду ва сеҳуҷрагӣ бо балкон ва аз ду то панҷ тиреза. Ҳаммом ва ҳоҷатхона алоҳидаанд.'
  )
  label(
    '#finder .subtle',
    'Подбор по планам Д, Е и Ж. При ограничении бюджета учитываем только этажи с указанной ценой.|Интихоб аз рӯи тарҳҳои Д, Е ва Ж. Барои буҷаи муайян танҳо ошёнаҳои нархдорро месанҷем.'
  )
  label('#neighborhood .kicker', 'Душанбе · Гулистон|Душанбе · Гулистон')
  $('#stockNote').insertAdjacentHTML(
    'afterend',
    '<div class="request88"><span data-l="2-комнатная · 88,8 м² · в объявлении без чертежа|2-ҳуҷрагӣ · 88,8 м² · эълон бе нақша"></span> <button data-openchat="extra" data-l="Запросить план|Дархости нақша"></button></div>'
  )
}
