import { data, status, api, statusWords, matches } from './data.js'
import { gul, project, projectId } from './catalog.js'
// Bilingual guide with optional server answers. Contact details stay in the form until the visitor submits.
export function createAssistant(ui) {
  const {
    $,
    t,
    sq,
    amt,
    cash,
    room,
    block,
    side,
    label,
    state,
    bill,
    period,
    lines,
    choose,
    tour,
    present,
    dismiss,
    refreshCalc,
  } = ui
  const thread = $('.thread'),
    dialog = $('#chat')
  const ask = () => t('Цена по запросу', 'Нарх бо дархост')
  const socialQuestion =
    /insta|инст[ао]|инсаграм|tik[\s-]*tok|тик[\s-]*ток|nav[\s._-]*xona|соц\s*сет|социальн\S* сет|шабака\S* иҷтимоӣ/i
  function socials() {
    say(t('Мы в соцсетях', 'Мо дар шабакаҳои иҷтимоӣ') + ' · @nav_xona')
    const row = add('chips')
    row.append($('#contacts .socialLinks').cloneNode(true))
    scroll()
  }
  function telegram(message = '') {
    const a = document.createElement('a')
    a.rel = 'noopener noreferrer'
    a.target = '_blank'
    a.href = 'https://t.me/khushdil_bekov' + (message ? '?text=' + encodeURIComponent(message) : '')
    a.textContent = 'Telegram · @khushdil_bekov'
    return a
  }
  const selected = () => state.unit
  const fullLabel = (a) => label(a) + (state.floor ? ' · ' + t('этаж ', 'ошёнаи ') + state.floor : '')
  const available = (a) =>
    a.id === 'request-88' ||
    (!!state.floor && !a.demo && !['reserved', 'sold'].includes(status(a, state.floor, state.example)))
  const prompt = () => t('Чем могу помочь?', 'Чӣ кӯмак расонам?')
  const lead = () => t('Оставить заявку', 'Дархост гузоштан')
  const calculate = () => t('Мой расчёт', 'Ҳисоби ман')
  const plan = () => t('Выбрать квартиру', 'Интихоби хона')
  const walk = () => t('3D-тур', 'Сайри 3D')
  let last = ''
  const scroll = () => {
    thread.scrollTop = thread.scrollHeight
  }
  const add = (cl, msg = '') => {
    const div = document.createElement('div')
    div.className = cl
    div.textContent = msg
    thread.append(div)
    scroll()
    return div
  }
  const say = (text) => add('bubble', text)
  const reply = (text) => add('bubble from', text)
  function chips(options) {
    const div = add('chips')
    for (const [name, fn, style] of options) {
      const btn = document.createElement('button')
      btn.textContent = name
      if (style) btn.className = style
      btn.onclick = () => {
        reply(name)
        fn()
        scroll()
      }
      div.append(btn)
    }
    scroll()
  }
  const go = (section) => {
    dismiss()
    requestAnimationFrame(() => document.getElementById(section).scrollIntoView({ block: 'start' }))
  }
  function options() {
    const common = [
      [t('По бюджету', 'Аз рӯи буҷа'), () => go('finder')],
      [t('Макет домов', 'Макети биноҳо'), () => go('estate')],
      [walk(), () => tour('inside')],
      [t('Условия рассрочки', 'Шартҳои насия'), terms],
    ]
    common.push(['Telegram', () => add('chips').append(telegram())])
    common.push([t('Соцсети', 'Шабакаҳои иҷтимоӣ'), socials])
    if (!selected())
      return chips([
        [plan(), search, 'primary'],
        [t('План этажа', 'Тарҳи ошёна'), () => go('plans')],
        ...common,
        [t('Контакты', 'Тамос'), () => go('contacts')],
      ])
    chips([
      [plan(), search],
      [calculate(), estimate],
      ...common,
      ...(available(selected()) ? [[lead(), begin]] : []),
    ])
  }
  function changes() {
    return [state.unit?.id, state.floor, state.deposit, state.months, bill()?.rate].join('|')
  }
  function estimate() {
    if (!selected()) return search()
    const a = selected(),
      q = bill()
    last = changes()
    if (!q) {
      say(
        fullLabel(a) +
          ' · ' +
          ask() +
          '. ' +
          t(
            'Укажите этаж в калькуляторе или обратитесь в отдел продаж.',
            'Дар ҳисобкунак ошёнаро интихоб кунед ё ба шуъбаи фурӯш муроҷиат кунед.'
          )
      )
      return chips([
        ...(available(a) ? [[lead(), begin, 'primary']] : []),
        ...(!state.floor ? [[t('Выбрать этаж', 'Интихоби ошёна'), () => go('finance'), 'primary']] : []),
        [calculate(), () => go('finance')],
        [plan(), search],
      ])
    }
    const card = add('msgCard')
    card.innerHTML =
      '<b>' +
      fullLabel(a) +
      '</b><p>' +
      statusWords(t, status(a, state.floor, state.example)) +
      '</p><div class="summaryLines">' +
      lines(q) +
      '</div><div class="due">' +
      (q.left ? cash(q.monthly) + t(' в месяц', ' дар як моҳ') : t('Полная оплата', 'Пардохти пурра')) +
      '</div><p>' +
      (q.left
        ? t('Рассрочка без процентов. ', 'Насияи бефоиз. ') +
          (q.last !== q.monthly ? t('Последний платёж — ', 'Пардохти охирин — ') + cash(q.last) + '.' : '')
        : t('Без рассрочки.', 'Бе насия.')) +
      '</p>'
    const opts = [
      [walk(), () => tour('inside')],
      [plan(), search],
    ]
    if (available(a)) opts.unshift([lead(), begin, 'primary'])
    opts.push([t('Расчёт в PDF', 'Ҳисоб дар PDF'), () => go('finance')])
    opts.push([t('Изменить взнос и срок', 'Тағйири маблағ ва муҳлат'), () => go('finance')])
    chips(opts)
  }
  function search() {
    say(
      t(
        'Сколько комнат вам нужно? Можно указать бюджет, например «2 комнаты до 420 000».',
        'Чанд ҳуҷра лозим аст? Метавонед буҷаро низ нависед, масалан «2 ҳуҷра то 420 000».'
      )
    )
    chips(
      [1, 2, 3]
        .map((n) => [room({ n }), () => list(n)])
        .concat([[t('Показать на плане', 'Дар тарҳ дидан'), () => go('plans')]])
    )
  }
  function rowOption({ a, q, floor }, monthly = false) {
    const title = [
      block(a),
      sq(a),
      t('эт. ', 'ош. ') + floor,
      !q ? ask() : monthly && q.left ? cash(q.monthly) + t('/мес.', '/моҳ') : cash(q.total),
    ]
    return [
      title.join(' · '),
      () => {
        choose(a, { alert: false })
        state.example = false
        state.floor = floor
        state.deposit = 0
        state.months = project.months
        ui.updateSelected()
        estimate()
      },
    ]
  }
  function list(n = 0, budget = Infinity, b = '', area = 0) {
    if (gul && area === 88.8) return begin({}, true)
    const set = matches({ rooms: n, budget }).filter(
      ({ a }) => (!b || b === a.b) && (!area || a.area === area)
    )
    if (!set.length) {
      say(
        t(
          'Подтверждённых вариантов нет. При подборе по бюджету учитываются только этажи с ценой.',
          'Варианти тасдиқшуда нест. Барои буҷаи муайян танҳо ошёнаҳои нархдор нишон дода мешаванд.'
        )
      )
      chips([[plan(), search]])
      return
    }
    say(
      t(
        'По одному этажу для каждой планировки. Наличие уточнит менеджер.',
        'Барои ҳар тарҳ як ошёна нишон дода мешавад. Дастрасиро менеҷер тасдиқ мекунад.'
      )
    )
    chips(set.map((r) => rowOption(r)))
  }
  function terms() {
    say(
      t(
        'Цена зависит от блока и этажа. Рассрочка 0% на ' +
          project.minTerm +
          '–' +
          project.months +
          ' мес. Минимальный взнос равен 30% стоимости квартиры и рассчитывается автоматически.',
        'Нарх аз блок ва ошёна вобаста аст. Насияи бефоиз ба ' +
          project.minTerm +
          '–' +
          project.months +
          ' моҳ. Ҳадди ақали пешпардохт 30%-и нархи хона аст ва худкор ҳисоб мешавад.'
      )
    )
    chips([
      [calculate(), estimate],
      [plan(), search],
    ])
  }
  function begin(contact = {}, extra = false) {
    if (!extra && !selected()) return search()
    const a = extra ? { id: 'request-88' } : selected(),
      q = extra ? null : bill()
    const titleLine = extra
      ? t('2-комнатная · 88,8 м² · запрос плана', '2-ҳуҷрагӣ · 88,8 м² · дархости нақша')
      : fullLabel(a)
    if (!extra && !state.floor) {
      say(
        t(
          'Выберите этаж, чтобы проверить наличие квартиры.',
          'Барои санҷиши дастрасии хона ошёнаро интихоб кунед.'
        )
      )
      return chips([[t('Выбрать этаж', 'Интихоби ошёна'), () => go('finance'), 'primary']])
    }
    if (!available(a)) {
      say(
        a.demo
          ? t(
              'Это образец планировки. Заявку можно подготовить по чертежам А и Г.',
              'Ин тарҳ намунавӣ аст. Барои А ва Г дархост омода кардан мумкин аст.'
            )
          : statusWords(t, status(a, state.floor, state.example)) + '.'
      )
      return chips([
        [plan(), search],
        [t('Связаться с менеджером', 'Тамос бо менеҷер'), () => go('contacts')],
      ])
    }
    const snapshot = changes(),
      floor = extra ? null : state.floor
    thread.querySelectorAll('form').forEach((el) => el.closest('.msgCard').remove())
    const div = add('msgCard')
    div.innerHTML =
      '<b>' +
      titleLine +
      '</b><p>' +
      (q ? cash(q.total) : ask()) +
      '</p><form><label>' +
      t('Ваше имя', 'Номи шумо') +
      '<input name="name" autocomplete="given-name" required maxlength="65" placeholder="' +
      t('Как к вам обращаться?', 'Номатон чист?') +
      '"></label><label>' +
      t('Номер телефона', 'Рақами телефон') +
      '<input name="tel" type="tel" autocomplete="tel" inputmode="tel" maxlength="24" placeholder="+992 00 000 00 00" required></label><label>' +
      t('Что вас интересует?', 'Ба чӣ таваҷҷуҳ доред?') +
      '<select name="intent">' +
      (extra ? '<option value="plan">' + t('Получить планировку', 'Гирифтани тарҳ') + '</option>' : '') +
      '<option value="price">' +
      t('Узнать цену и наличие', 'Нарх ва дастрасӣ') +
      '</option>' +
      '<option value="terms">' +
      t('Обсудить рассрочку', 'Муҳокимаи насия') +
      '</option>' +
      '<option value="viewing">' +
      t('Записаться на просмотр', 'Сабт барои боздид') +
      '</option>' +
      '<option value="reserve">' +
      t('Обсудить бронь', 'Муҳокимаи бандкунӣ') +
      '</option>' +
      '</select></label><p class="error" role="alert"></p><button class="btn dark">' +
      t('Подготовить заявку', 'Омода кардани дархост') +
      '</button></form>'
    const form = div.querySelector('form')
    form.elements.namedItem('name').value = contact.name || ''
    form.elements.namedItem('tel').value = contact.phone || ''
    if (contact.intent) form.elements.intent.value = contact.intent
    form.onsubmit = (e) => {
      e.preventDefault()
      const intent = form.elements.intent.value
      const intentLabel = form.elements.intent.selectedOptions[0].textContent
      const name = form.elements.namedItem('name').value.trim()
      if (!extra && snapshot === changes() && !available(a)) {
        div.remove()
        return begin()
      }
      const phone = form.elements.namedItem('tel').value.trim()
      if (snapshot !== changes()) {
        say(
          t(
            'Вы изменили условия. Проверьте новый расчёт перед подготовкой заявки.',
            'Шумо шартҳоро тағйир додед. Пеш аз омода кардани дархост ҳисобро санҷед.'
          )
        )
        estimate()
        begin({ name, phone, intent }, extra)
        return
      }
      let digits = phone.replace(/[^0-9]/g, '')
      if (digits.length === 9) digits = '992' + digits
      if (!name || digits === '992000000000' || !/^992[0-9]{9}$/.test(digits) || /[^0-9()+ -]/.test(phone)) {
        div.querySelector('.error').textContent = t(
          'Введите имя и 9 цифр номера после +992.',
          'Ном ва 9 рақами телефонро баъд аз +992 ворид кунед.'
        )
        return
      }
      const message = [
        t(
          'Здравствуйте! Хочу уточнить наличие квартиры в ЖК «Кули Суфиён».',
          'Салом! Мехоҳам дастрасии хонаро дар маҷмааи «Кули Суфиён» фаҳмам.'
        ),
        project.name,
        titleLine,
        intentLabel,
        ...(q
          ? [
              t('Стоимость — ', 'Нарх — ') + cash(q.total),
              q.left
                ? [
                    t('Первый взнос — ', 'Пешпардохт — ') + cash(q.first),
                    t('Рассрочка 0% на ', 'Насияи бефоиз барои ') + period(q.months),
                    cash(q.monthly) +
                      t(' в месяц', ' дар як моҳ') +
                      (q.last === q.monthly
                        ? ''
                        : '\n' + t('Последний платёж — ', 'Пардохти охирин — ') + cash(q.last)),
                  ].join('\n')
                : t('Полная оплата', 'Пардохти пурра'),
            ]
          : [ask()]),
        name + ' · +' + digits,
      ].join('\n')
      div.replaceChildren()
      const title = document.createElement('strong')
      title.textContent = t('Заявка готова', 'Дархост омода аст')
      const note = document.createElement('p')
      note.textContent = t(
        'Проверьте данные. Передайте заявку в отдел продаж здесь или через Telegram и WhatsApp. Бронь подтверждает менеджер.',
        'Маълумотро санҷед. Дархостро ба шуъбаи фурӯш аз ин ҷо ё тавассути Telegram ва WhatsApp фиристед. Менеҷер бандкуниро тасдиқ мекунад.'
      )
      const draft = document.createElement('textarea')
      draft.readOnly = true
      draft.value = message
      draft.setAttribute('aria-label', title.textContent)
      const actions = document.createElement('div')
      actions.className = 'draftBtns'
      const send = document.createElement('a')
      send.target = '_blank'
      send.rel = 'noopener noreferrer'
      send.className = 'primary'
      send.textContent = t('Открыть WhatsApp', 'Кушодани WhatsApp')
      send.href = 'https://wa.me/992937309999?text=' + encodeURIComponent(message)
      const copy = document.createElement('button')
      copy.textContent = t('Скопировать', 'Нусхабардорӣ')
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(message)
          copy.textContent = t('Скопировано', 'Нусха шуд')
        } catch {
          draft.focus()
          draft.select()
          copy.textContent = t('Скопируйте выделенное', 'Матнро нусха гиред')
        }
      }
      const call = document.createElement('a')
      call.href = 'tel:+992937309999'
      call.textContent = '+992 937 30 99 99'
      const change = document.createElement('button')
      change.textContent = t('Изменить', 'Тағйир додан')
      change.onclick = () => {
        div.remove()
        begin({ name, phone, intent }, extra)
      }
      const submit = document.createElement('button'),
        info = document.createElement('p'),
        consent = document.createElement('label')
      consent.className = 'check'
      consent.innerHTML =
        '<input type="checkbox"><span>' +
        t(
          'Согласен передать имя, телефон и расчёт отделу продаж для связи.',
          'Розӣ ҳастам, ки ном, телефон ва ҳисоб ба шуъбаи фурӯш барои тамос фиристода шаванд.'
        ) +
        '</span>'
      submit.className = 'btn dark sendLead'
      submit.disabled = true
      submit.textContent = t('Отправить в отдел продаж', 'Фиристодан ба шуъбаи фурӯш')
      consent.querySelector('input').onchange = (e) => (submit.disabled = !e.target.checked)
      const token = crypto.randomUUID()
      submit.onclick = async () => {
        if (!consent.querySelector('input').checked) return
        if (snapshot !== changes() || !available(a)) {
          info.textContent = t(
            'Выбор изменился. Подготовьте заявку заново.',
            'Интихоб дигар шуд. Дархостро аз нав омода кунед.'
          )
          scroll()
          return
        }
        submit.disabled = true
        consent.querySelector('input').disabled = true
        try {
          const receipt = await api('leads', {
            project: projectId,
            id: token,
            consent: true,
            name,
            phone: '+' + digits,
            unit: a.id,
            floor,
            total: q?.total,
            first: q?.first,
            term: q?.months,
            lang: state.lang,
            intent,
          })
          div.replaceChildren()
          const done = document.createElement('b')
          done.textContent = t('Заявка принята', 'Дархост қабул шуд') + ' · ' + receipt.id.slice(0, 8)
          info.textContent = t(
            'Менеджер уточнит наличие. Это не подтверждение брони.',
            'Менеҷер дастрасиро месанҷад. Бандкунӣ ҳоло тасдиқ нашудааст.'
          )
          div.append(done, info)
        } catch (err) {
          if (err.message === 'unavailable') {
            div.replaceChildren(info)
            info.textContent = t(
              'Эта квартира уже продана или забронирована. Выберите другой вариант.',
              'Ин хона аллакай фурӯхта ё банд шудааст. Варианти дигарро интихоб кунед.'
            )
            await ui.sync()
            chips([[plan(), search]])
            return
          }
          consent.querySelector('input').disabled = false
          submit.disabled = false
          info.textContent = ['unavailable', 'rate'].includes(err.message)
            ? t(
                'Изменилась цена или статус. Обновите страницу и проверьте выбор.',
                'Нарх ё ҳолат тағйир ёфт. Саҳифаро нав кунед.'
              )
            : t(
                'Заявка не подтверждена. Попробуйте ещё раз или свяжитесь по телефону.',
                'Дархост тасдиқ нашуд. Боз кӯшиш кунед ё занг занед.'
              )
        }
        scroll()
      }
      actions.append(telegram(message), send, copy, call, change)
      div.append(title, note, draft, consent, submit, info, actions)
      scroll()
    }
    scroll()
  }
  function handle(input) {
    const s = input
      .toLowerCase()
      .replaceAll('ё', 'е')
      .replace(/(\d),(\d)/g, '$1.$2')
      .replace(/\s+/g, ' ')
    if (socialQuestion.test(s)) return socials()
    if (/telegram|телеграм/.test(s)) {
      add('chips').append(telegram())
      return
    }
    const size = +(
      s.match(/\b(\d{2,3}(?:\.\d)?)\s*(?:м²|м2|кв\.|метр|м\b)/)?.[1] ||
      s.match(/\b(\d{2,3}\.\d)\b/)?.[1] ||
      s.match(/^(\d{2,3})$/)?.[1] ||
      0
    )
    const budget = s.match(
      /(?:до|то |буҷ[ае]|бюджет|за |зери |^)(?:\s*до)?\s*(\d{3}(?:[ .]?\d{3})?)(?:\s*(тыс|ҳаз|хаз|к\b))?/
    )
    let cap = budget ? Number(budget[1].replace(/\D/g, '')) : Infinity
    if (cap < 1000 && budget?.[2]) cap *= 1000
    if (size && budget?.index === 0 && cap < 1000) cap = Infinity
    const b = s.match(/блок(?:и|е|а)?\s*([агдежagdej])(?:\s|$)/)?.[1]
    const blk = { а: 'A', г: 'G', д: 'D', е: 'E', ж: 'J' }[b] || b?.toUpperCase() || ''
    const n = +(
      s.match(/(?:^|\s)([123])(?!\s*(?:мес|моҳ|мох|м²|м2))(?:$|\s|\-|ком|хон|ҳуҷ|хуч)/)?.[1] ||
      (/тр[её]х|сехона|се ҳуҷ/.test(s)
        ? 3
        : /двух|духона|ду ҳуҷ/.test(s)
          ? 2
          : /однок|якхона|як ҳуҷ/.test(s)
            ? 1
            : 0)
    )
    if (/карта|харита|район|маҳалла/.test(s)) return go('neighborhood')
    if (/стройк|ход строит|рафти сохтмон|отчет/.test(s)) return go('progress')
    if (/из окна|манзара/.test(s)) return go('outlook')
    if (/pdf|пдф/.test(s)) return selected() ? go('finance') : search()
    if (/свободн|доступн|озод|в месяц|ҳар моҳ|дар як моҳ/.test(s)) {
      const month = s.match(/(\d[\d ]{0,7})\s*(?:сомон[иӣ]\s*)?(?:в месяц|ҳар моҳ|дар як моҳ)/)
      const rows = matches({
        rooms: n,
        freeOnly: /свободн|доступн|озод/.test(s),
        monthly: month ? Number(month[1].replace(/ /g, '')) : Infinity,
      })
      if (!rows.length)
        say(
          t(
            'Подтверждённых вариантов по запросу пока нет. Уточните наличие у менеджера.',
            'Ҳоло варианти тасдиқшуда нест. Аз менеҷер пурсед.'
          )
        )
      else
        say(
          t(
            'Варианты при минимальном взносе на ' + project.months + ' месяцев. Наличие уточняется.',
            'Вариантҳо бо пешпардохти ҳадди ақал барои ' + project.months + ' моҳ. Дастрасӣ санҷида мешавад.'
          )
        )
      return chips(
        rows
          .map((r) => rowOption(r, true))
          .concat([[t('Подбор по бюджету', 'Интихоб аз рӯи буҷа'), () => go('finder')]])
      )
    }
    if (/заяв|заказ|брон|дархост|фармоиш|банд кар|забронир/.test(s)) return begin()
    if (/кухн|ошхон/.test(s)) return tour('kitchen')
    if (/спаль|хонаи хоб/.test(s)) return tour('bed')
    if (/гостин|меҳмон|мехмон/.test(s) && (!selected() || selected().n > 1)) return tour('living')
    if (/3d|3д|тур|панорам|сайр/.test(s)) return tour(/план|тарҳ/.test(s) ? 'model' : 'inside')
    const term = +(s.match(/(\d{1,2})\s*(?:мес|моҳ|мох)/)?.[1] || 0)
    if (term && (term > project.months || term < project.minTerm)) return terms()
    if (term) {
      state.months = term
      refreshCalc()
    }
    if (size || n || blk || cap < Infinity) return list(n, cap, blk, size)
    if (/контакт|телефон|номер|тамос|рақам|ракам|звон/.test(s)) {
      say(t('Отдел продаж', 'Шуъбаи фурӯш') + ' · +992 937 30 99 99')
      return chips([
        ...(!selected() || available(selected()) ? [[lead(), begin]] : []),
        [t('Контакты', 'Тамос'), () => go('contacts')],
      ])
    }
    if (/где|адрес|располож|куҷо|кучо|суроға|ҷойгир/.test(s)) {
      say(
        gul
          ? t(
              'Гулистон, проспект Н. Карабаева, первый перекрёсток после цирка в сторону «Молодёжного».',
              'Гулистон, хиёбони Н. Қаробоев, чорроҳаи аввал аз Сирк ба самти «Молодёжный».'
            )
          : t(
              'Душанбе, 9 Вал, рядом с железнодорожным вокзалом.',
              'Душанбе, 9 Вал, дар назди вокзали роҳи оҳан.'
            )
      )
      return options()
    }
    if (/двор|лифт|парков|ҳавл|таваққ|генератор|этаж|ошена|ошёна|о комплекс/.test(s)) {
      say(
        gul
          ? t(
              'Блок Д — 16 этажей, Е и Ж — по 18. Сад, игровые и спортивные площадки, двухуровневый паркинг, два пассажирских и грузовой лифт.',
              'Блоки Д 16 ошёна дорад, Е ва Ж 18 ошёна. Боғ, майдончаҳо, таваққуфгоҳи дусатҳа, ду лифти мусофирбар ва як лифти боркаш.'
            )
          : t(
              'Четыре корпуса высотой 18–22 этажа. Два пассажирских лифта и грузовой, паркинг в два уровня, сад, две детские и одна спортивная площадка.',
              'Чор бинои 18–22-ошёна. Ду лифти мусофирбар ва як лифти боркаш, таваққуфгоҳи дусатҳа, боғ, ду майдончаи кӯдакона ва як майдончаи варзишӣ.'
            )
      )
      return chips([
        [t('О комплексе', 'Дар бораи маҷмаа'), () => go('project')],
        [plan(), search],
      ])
    }
    if (term || /расч|платеж|сумм|сколько|ҳисоб|хисоб|чанд пул|нарх|стоим|цен/.test(s)) return estimate()
    if (/расср|наси|услов|шарт|фи[оа]з|взнос|пешпард/.test(s)) return terms()
    if (/подб|выбр|план|кварт|тарҳ|хона|интихоб/.test(s)) return search()
    say(
      /привет|здрав|салом/.test(s)
        ? prompt()
        : t(
            'Я могу подобрать квартиру по площади и бюджету, открыть 3D-тур или рассчитать оплату.',
            'Метавонам аз рӯи масоҳат ва буҷа хона интихоб кунам, сайри 3D-ро кушоям ё пардохтро ҳисоб кунам.'
          )
    )
    options()
  }
  let history = []
  function clear() {
    history = []
    thread.replaceChildren()
    last = ''
    $('#query').value = ''
  }
  function open(mode) {
    present(dialog)
    if (!thread.children.length)
      say(
        t(
          'Здравствуйте! Я виртуальный помощник «Кули Суфиён». Помогу выбрать квартиру и рассчитать оплату.',
          'Салом! Ман ёвари маҷозии «Кули Суфиён» ҳастам. Дар интихоби хона ва ҳисоби пардохт кӯмак мекунам.'
        )
      )
    if (mode === 'extra') return begin({}, true)
    if (!selected() && last) {
      last = ''
      say(
        t(
          'Выбор сброшен. Могу помочь подобрать другую квартиру.',
          'Интихоб бекор шуд. Метавонам дар интихоби хонаи дигар кӯмак кунам.'
        )
      )
    }
    if (mode === 'contact' && (!selected() || !available(selected()))) {
      say(
        t(
          'Свяжитесь с отделом продаж или выберите квартиру, чтобы подготовить заявку с расчётом.',
          'Бо шуъбаи фурӯш тамос гиред ё барои омода кардани дархост бо ҳисоб хонаеро интихоб кунед.'
        )
      )
      const box = add('chips')
      const phone = document.createElement('a')
      phone.href = 'tel:+992937309999'
      phone.textContent = '+992 937 30 99 99'
      const chat = document.createElement('a')
      chat.href = 'https://wa.me/992937309999'
      chat.target = '_blank'
      chat.rel = 'noopener noreferrer'
      chat.className = 'primary'
      chat.textContent = t('Открыть WhatsApp', 'Кушодани WhatsApp')
      box.append(telegram(), chat, phone)
      socials()
      chips([[plan(), search]])
    } else if (!selected() && mode === 'start') options()
    else if (mode === 'lead' || mode === 'contact') begin()
    else if (mode === 'estimate' || changes() !== last) estimate()
    else options()
    scroll()
  }
  $('#clear').onclick = () => {
    clear()
    open('start')
  }
  $('#talk').onsubmit = async (e) => {
    e.preventDefault()
    const field = $('#query'),
      val = field.value.trim()
    if (!val || field.disabled) return
    field.value = ''
    reply(val)
    if (
      data.ai &&
      $('#useAI').checked &&
      !socialQuestion.test(val) &&
      !/\d(?:[ ()+-]*\d){8,}|@|заказ|заявк|дархост|телеграм|telegram|3d|pdf/i.test(val)
    ) {
      const loading = add('bubble', '…'),
        q = bill()
      field.disabled = true
      try {
        const { answer } = await api('assistant', {
          project: projectId,
          lang: state.lang,
          unit: selected()?.id,
          floor: state.floor,
          first: q?.first,
          months: q?.months,
          text: val,
          history,
        })
        if (!loading.isConnected) return
        loading.textContent = answer
        history = history
          .concat([
            { role: 'user', content: val },
            { role: 'assistant', content: answer },
          ])
          .slice(-6)
        options()
      } catch {
        if (!loading.isConnected) return
        loading.textContent = t(
          'ИИ временно недоступен. Продолжу по данным проекта.',
          'Зеҳни сунъӣ дастрас нест. Аз маълумоти лоиҳа истифода мебарам.'
        )
        handle(val)
      } finally {
        field.disabled = false
      }
    } else handle(val)
    scroll()
  }
  return { open, clear }
}
