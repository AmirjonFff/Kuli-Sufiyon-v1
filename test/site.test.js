import test from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { readFileSync } from 'node:fs'

test('Гулистон. Клиент выбирает квартиру и этаж, сравнивает цены и меняет язык', async () => {
  const env = new JSDOM(readFileSync('client/index.html', 'utf8'), {
    url: 'http://localhost/?project=guliston',
  })
  const { window } = env
  const $ = (s) => window.document.querySelector(s)
  const old = {}
  const stub = (k, value) => {
    old[k] = Object.getOwnPropertyDescriptor(globalThis, k)
    Object.defineProperty(globalThis, k, { value, configurable: true })
  }
  for (const k of [
    'window',
    'document',
    'location',
    'localStorage',
    'innerHeight',
    'innerWidth',
    'scrollY',
    'devicePixelRatio',
    'FormData',
  ])
    stub(k, window[k])
  class Observer {
    observe() {}
    disconnect() {}
    unobserve() {}
  }
  stub('ResizeObserver', Observer)
  stub('IntersectionObserver', Observer)
  stub('setInterval', () => 0)
  stub('setTimeout', () => 0)
  stub('requestAnimationFrame', () => 0)
  stub('cancelAnimationFrame', () => {})
  stub('matchMedia', () => ({ matches: false, addEventListener() {} }))
  window.HTMLCanvasElement.prototype.getContext = () => ({})
  window.HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  window.HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  window.HTMLElement.prototype.scrollIntoView = () => {}
  const inv = {
    rev: 1,
    rates: { D_3: 5000, D_4: 6000 },
    stock: [{ unit: 'D-66.3', floor: 4, status: 'sold' }],
    reports: [],
  }
  stub('fetch', async (url) => {
    if (url === '/api/count') return { ok: true }
    assert.equal(url, '/api/state?project=guliston')
    return { ok: true, json: async () => inv }
  })
  function select(selector, value) {
    const el = $(selector)
    el.value = value
    el.dispatchEvent(new window.Event('change', { bubbles: true }))
  }
  try {
    await import('../client/app.js')
    await new Promise((r) => setImmediate(r))
    assert.ok($('#netNotice').hidden)
    assert.equal($('#openAdmin, #privacyBox, a[href*="/admin/"]'), null)
    for (const selector of ['#contacts', '#nav']) {
      const ig = $(selector + ' [data-social=instagram]')
      const tt = $(selector + ' [data-social=tiktok]')
      assert.equal(ig.href, 'https://www.instagram.com/nav_xona/')
      assert.equal(tt.href, 'https://www.tiktok.com/@nav_xona')
      for (const el of [ig, tt]) {
        assert.equal(el.target, '_blank')
        assert.ok(el.relList.contains('noreferrer'))
        assert.ok(el.querySelector('svg'))
      }
    }
    $('#contacts [data-openchat=contact]').click()
    assert.equal($('.thread [data-social=instagram]').href, 'https://www.instagram.com/nav_xona/')
    $('#query').value = 'Ваш тик ток'
    $('#talk').requestSubmit()
    assert.equal(window.document.querySelectorAll('.thread [data-social=tiktok]').length, 2)
    $('#chat').close()
    assert.equal($('#unit').value, '')
    assert.equal($('#stockFloor').value, '')
    assert.equal($('#months').min, '24')
    assert.equal($('#months').max, '36')
    select('#unit', 'D-66.3')
    assert.ok(!$('#askPrice').hidden)
    select('#calcFloor', '3')
    assert.equal($('#stockFloor').value, '3')
    assert.equal($('#pickedPrice').textContent, '331 500 сомони')
    assert.equal($('#depositValue').textContent, '99 450 сомони')
    $('#deposit').value = 120000
    $('#deposit').dispatchEvent(new window.Event('input'))
    assert.equal($('#depositValue').textContent, '120 000 сомони')
    $('#autoDeposit').click()
    assert.equal($('#depositValue').textContent, '99 450 сомони')
    assert.match($('#totals').textContent, /36 месяцев/)
    $('#pickInfo [data-openchat], .selection [data-openchat]').click()
    assert.match($('.thread').textContent, /331 500/)
    $('#chat').close()
    $('[data-compare="D-66.3"]').click()
    $('#compareOpen').click()
    assert.match($('#comparePrices').textContent, /331 500/)
    $('#comparison').close()
    select('#stockFloor', '4')
    assert.equal($('#pickedPrice').textContent, '397 800 сомони')
    assert.match($('#calcAvailability').textContent, /Продана/)
    assert.ok($('#finance [data-openchat=lead]').hidden)
    $('#clearCalc').click()
    assert.equal($('#unit').value, '')
    assert.equal($('#calcFloor').value, '')
    $('[data-block=J]').click()
    assert.equal($('#stockFloor').lastElementChild.value, '18')
    $('[data-lang=tg]').click()
    assert.equal($('.socialTitle span').textContent, 'Мо дар шабакаҳои иҷтимоӣ')
    assert.equal($('#finance h2').textContent, 'Ҳисоби насия')
    $('[data-openchat=extra]').click()
    assert.match($('.thread').textContent, /88,8/)
  } finally {
    env.window.close()
    for (const [k, v] of Object.entries(old))
      if (v) Object.defineProperty(globalThis, k, v)
      else delete globalThis[k]
  }
})
