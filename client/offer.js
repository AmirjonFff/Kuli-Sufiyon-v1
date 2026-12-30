import { gul } from './catalog.js'
// One-page A4 offer. Render with the site's embedded fonts so that Tajik and
// Russian do not depend on the recipient's PDF viewer or installed fonts.
const W = 1200,
  H = 1697
const ink = '#172c2d',
  gold = '#edce93',
  paper = '#ffffff'
const sage = '#516661',
  sand = '#f6f4ee',
  mutedGold = '#85642f'

function offerPDF(jpeg, width, height) {
  const bytes = new TextEncoder()
  const chunks = [],
    offsets = [0]
  let position = 0
  function append(value) {
    const data = typeof value === 'string' ? bytes.encode(value) : value
    position += data.size ?? data.byteLength
    chunks.push(data)
  }
  function object(index, content, stream) {
    offsets[index] = position
    append(index + ' 0 obj\n' + content)
    if (stream) {
      append('\nstream\n')
      append(stream)
      append('\nendstream')
    }
    append('\nendobj\n')
  }
  append('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n')
  object(1, '<< /Type /Catalog /Pages 2 0 R >>')
  object(2, '<< /Type /Pages /Count 1 /Kids [3 0 R] >>')
  object(
    3,
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Art 4 0 R >> >> /Contents 5 0 R /Annots [6 0 R] >>'
  )
  object(
    4,
    '<< /Type /XObject /Subtype /Image /Width ' +
      width +
      ' /Height ' +
      height +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' +
      jpeg.size +
      ' >>',
    jpeg
  )
  const paint = bytes.encode('q\n595.28 0 0 841.89 0 0 cm\n/Art Do\nQ')
  object(5, '<< /Length ' + paint.length + ' >>', paint)
  object(
    6,
    '<< /Type /Annot /Subtype /Link /Rect [330 20 560 62] /Border [0 0 0] /A << /S /URI /URI (tel:+992937309999) >> >>'
  )
  const start = position
  append('xref\n0 7\n0000000000 65535 f \n')
  for (const offset of offsets.slice(1)) append(String(offset).padStart(10, '0') + ' 00000 n \n')
  append('trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n')
  return new Blob(chunks, { type: 'application/pdf' })
}

function renderOffer(
  canvas,
  { unit, model, lang, quote: q, rate, floor, availability, demo, buildLabel, roomLabel, sideLabel, photo }
) {
  const ctx = canvas.getContext('2d', { alpha: false })
  ctx.scale(canvas.width / W, canvas.height / H)
  const t = (ru, tg) => (lang === 'tg' ? tg : ru)
  const amount = (n) =>
    n.toLocaleString('ru-RU', { maximumFractionDigits: 2 }).replace(/[\u00a0\u202f]/g, ' ')
  const currency = t('сомони', 'сомонӣ')
  const money = (n) => amount(n) + ' ' + currency
  const months = (n) =>
    n +
    ' ' +
    t(
      n % 10 === 1 && n !== 11
        ? 'месяц'
        : n % 10 >= 2 && n % 10 <= 4 && Math.floor(n / 10) !== 1
          ? 'месяца'
          : 'месяцев',
      'моҳ'
    )
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function text(s, x, y, size, color, maxWidth, face = 'body', align = 'left') {
    ctx.font =
      (face === 'strong' ? '700 ' : '400 ') +
      size +
      'px ' +
      (face === 'display' ? 'Cormorant, Georgia, serif' : 'Inter, Arial, sans-serif')
    ctx.fillStyle = color
    ctx.textAlign = align
    const width = ctx.measureText(s).width
    if (width > maxWidth) {
      const smaller = Math.floor((size * maxWidth) / width)
      ctx.font = ctx.font.replace(size + 'px', smaller + 'px')
    }
    ctx.fillText(s, x, y, maxWidth)
  }
  const left = 76,
    right = W - left,
    full = right - left
  rect(0, 0, W, H, paper)
  rect(0, 0, W, 352, ink)
  if (photo?.naturalWidth && photo.naturalHeight) {
    const pw = photo.naturalWidth,
      ph = photo.naturalHeight
    const h = Math.min(ph, (pw * 352) / 838),
      w = (h * 838) / 352
    ctx.drawImage(photo, pw - w, (ph - h) * 0.18, w, h, 362, 0, 838, 352)
    const fade = ctx.createLinearGradient(362, 0, W, 0)
    fade.addColorStop(0, ink)
    fade.addColorStop(0.38, 'rgba(23,44,45,.81)')
    fade.addColorStop(1, 'rgba(23,44,45,.05)')
    rect(362, 0, 838, 352, fade)
  }
  ctx.strokeStyle = gold
  ctx.lineWidth = 2.2
  ctx.beginPath()
  for (const [a, b, x, y] of [
    [0, 60, 66, 60],
    [3, 54, 3, 25],
    [3, 25, 17, 17],
    [17, 17, 17, 54],
    [10, 29, 10, 54],
    [23, 54, 23, 9],
    [23, 9, 33, 3],
    [33, 3, 43, 9],
    [43, 9, 43, 54],
    [33, 3, 33, 54],
    [49, 54, 49, 17],
    [49, 17, 63, 25],
    [63, 25, 63, 54],
    [56, 29, 56, 54],
  ]) {
    ctx.moveTo(left + a, 58 + b)
    ctx.lineTo(left + x, 58 + y)
  }
  ctx.stroke()
  text(gul ? 'Кули Суфиён · Гулистон' : 'Кули Суфиён · 9 Вал', 163, 108, 55, paper, 520, 'display')
  text(t('Коммерческое предложение', 'Пешниҳоди тиҷоратӣ'), left, 235, 56, paper, 720, 'display')
  const date = new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Dushanbe',
  }).format(new Date())
  text(t('Расчёт от ', 'Ҳисоб аз ') + date, left, 291, 25, gold, 610)
  const floorText = floor ? t('Этаж ', 'Ошёнаи ') + floor : t('Типовой этаж', 'Ошёнаи намунавӣ')
  const position = [buildLabel, floorText, sideLabel].filter(Boolean).join('   ·   ')
  text(position, left, 448, 25, mutedGold, 525, 'strong')
  text(roomLabel, left, 542, 72, ink, 530, 'display')
  text(amount(unit.area) + ' м²', left, 625, 64, ink, 525, 'strong')
  text(money(rate) + t(' за м²', ' барои як м²'), left, 685, 28, sage, 525)
  rect(left, 727, 510, 2, '#e1e4df')
  const status = availability || t('Наличие уточняется', 'Дастрасӣ бояд санҷида шавад')
  text(status, left, 774, 26, ink, 525, 'strong')
  if (model?.width && model.height) {
    const scale = Math.min(465 / model.width, 345 / model.height)
    const w = model.width * scale,
      h = model.height * scale
    ctx.save()
    ctx.shadowColor = 'rgba(48,41,23,.18)'
    ctx.shadowBlur = 19
    ctx.shadowOffsetY = 12
    ctx.drawImage(model, 881 - w / 2, 567 - h / 2, w, h)
    ctx.restore()
  }
  text(t('3D-планировка', 'Тарҳи 3D'), 881, 774, 23, sage, 450, 'body', 'center')

  rect(left, 839, full, 185, ink)
  rect(600, 879, 1.5, 105, '#4d6260')
  text(t('Стоимость квартиры', 'Нархи хона'), left + 39, 902, 26, gold, 445)
  text(money(q.total), left + 39, 974, 46, paper, 445, 'strong')
  text(
    q.left ? t('Платёж в месяц', 'Пардохти ҳармоҳа') : t('Способ оплаты', 'Тарзи пардохт'),
    640,
    902,
    26,
    gold,
    440
  )
  text(q.left ? money(q.monthly) : t('Полная оплата', 'Пардохти пурра'), 640, 974, 46, paper, 440, 'strong')
  function row(i, label, value) {
    const y = 1097 + 70 * i
    text(label, left, y, 27, sage, 535)
    text(value, right, y, 28, ink, 480, 'strong', 'right')
    rect(left, y + 23, full, 1.5, '#dbe2df')
  }
  if (q.left) {
    row(0, t('Первый взнос', 'Пешпардохт') + (q.first === q.min ? ' · 30%' : ''), money(q.first))
    row(1, t('Остаток в рассрочку', 'Бақияи насия'), money(q.left))
    row(2, t('Срок и ставка', 'Муҳлат ва фоиз'), months(q.months) + '   ·   0%')
    row(3, t('Последний платёж', 'Пардохти охирин'), money(q.last))
  } else {
    row(0, t('Сумма к оплате', 'Маблағи пардохт'), money(q.total))
    row(1, t('Остаток после оплаты', 'Бақия баъд аз пардохт'), money(0))
    text(
      t(
        'Выбрана полная оплата. Ежемесячных платежей нет.',
        'Пардохти пурра интихоб шуд. Пардохти ҳармоҳа нест.'
      ),
      left,
      1279,
      25,
      sage,
      full
    )
  }

  rect(0, 1377, W, 156, sand)
  text(
    demo
      ? t(
          'Демонстрационный вариант. Этаж, статус и планировка требуют подтверждения.',
          'Намунаи намоишӣ. Ошёна, ҳолат ва тарҳ бояд тасдиқ шаванд.'
        )
      : t(
          'Планировка, расстановка мебели и вид здания показаны для примера.',
          'Тарҳ, ҷойгиршавии мебел ва намои бино намунавӣ мебошанд.'
        ),
    left,
    1428,
    23,
    mutedGold,
    full,
    'strong'
  )
  text(
    t(
      'Расчёт предварительный и не является публичной офертой.',
      'Ҳисоб пешакӣ аст ва пешниҳоди оммавӣ нест.'
    ),
    left,
    1467,
    23,
    sage,
    full
  )
  text(
    t(
      'Уточните наличие, цену и график платежей в отделе продаж.',
      'Дастрасӣ, нарх ва ҷадвали пардохтро аз шуъбаи фурӯш пурсед.'
    ),
    left,
    1501,
    23,
    sage,
    full
  )
  rect(0, 1533, W, H - 1533, ink)
  text(t('Отдел продаж', 'Шуъбаи фурӯш'), left, 1606, 31, paper, 510, 'strong')
  text(
    gul
      ? t('Гулистон, пр. Н. Карабаева, у цирка', 'Гулистон, хиёбони Н. Қаробоев, назди Сирк')
      : t('Душанбе, 9 Вал, у железнодорожного вокзала', 'Душанбе, 9 Вал, назди вокзали роҳи оҳан'),
    left,
    1651,
    23,
    '#dfe8e3',
    552
  )
  text('+992 937 30 99 99', right, 1635, 43, gold, 458, 'strong', 'right')
}

export async function downloadOffer(params) {
  if (!params?.unit || !params?.quote) throw new Error('Missing apartment or quote')
  const canvas = document.createElement('canvas')
  canvas.width = 1800
  canvas.height = 2546
  try {
    if (document.fonts?.load) {
      await Promise.allSettled(
        ['400 55px Cormorant', '400 25px Inter', '700 27px Inter'].map((font) =>
          document.fonts.load(font, 'Кули Суфиён 0123456789')
        )
      )
    }
    if (params.photo?.decode) await params.photo.decode().catch(() => {})
    renderOffer(canvas, params)
    const jpeg = await new Promise((resolve, reject) =>
      canvas.toBlob(
        (data) => (data ? resolve(data) : reject(new Error('Could not encode the offer'))),
        'image/jpeg',
        0.95
      )
    )
    const file = offerPDF(jpeg, canvas.width, canvas.height)
    const href = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = href
    a.download = 'Kuli-Sufiyon-' + params.unit.area + 'm2-' + (params.lang === 'tg' ? 'TJ' : 'RU') + '.pdf'
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(href), 60000)
  } finally {
    canvas.width = canvas.height = 0
  }
}
