const assert = require('node:assert/strict')
const fs = require('node:fs'),
  http = require('node:http'),
  path = require('node:path'),
  { spawn } = require('node:child_process')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
let proc, server, ws
;(async () => {
  server = http.createServer((req, res) => {
    let p = path.join(
      __dirname,
      '../dist',
      decodeURIComponent(req.url.split('?')[0]),
    )
    if (!fs.existsSync(p) || fs.statSync(p).isDirectory())
      p = path.join(__dirname, '../dist/index.html')
    const buildRoot = path.resolve(__dirname, '../dist')
    if (!p.startsWith(buildRoot + path.sep)) {
      res.writeHead(404)
      res.end()
      return
    }
    const ext = path.extname(p)
    res.setHeader(
      'content-type',
      {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.json': 'application/json',
        '.webmanifest': 'application/manifest+json',
        '.png': 'image/png',
        '.svg': 'image/svg+xml',
        '.woff2': 'font/woff2',
      }[ext] || 'text/plain',
    )
    res.end(fs.readFileSync(p))
  })
  await new Promise((r) => server.listen(9338, '127.0.0.1', r))
  proc = spawn(
    process.env.HEJHOLA_CHROME ||
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
    [
      '--headless=new',
      '--remote-debugging-port=9337',
      '--user-data-dir=' +
        path.join(require('node:os').tmpdir(), 'hejhola-browser-' + Date.now()),
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank',
    ],
    { windowsHide: true, stdio: 'ignore' },
  )
  let target
  for (let i = 0; i < 80; i++) {
    try {
      target = (
        await fetch('http://127.0.0.1:9337/json').then((r) => r.json())
      ).find((t) => t.type === 'page')
      if (target) break
    } catch {}
    await wait(200)
  }
  if (!target) throw Error('Browser CDP unavailable')
  ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((r, j) => {
    ws.addEventListener('open', r, { once: true })
    ws.addEventListener('error', j, { once: true })
  })
  let next = 1
  const pending = new Map(),
    handlers = new Map()
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data)
    if (m.id) {
      const p = pending.get(m.id)
      pending.delete(m.id)
      if (m.error) p?.reject(Error(m.error.message))
      else p?.resolve(m.result)
    } else for (const h of handlers.get(m.method) || []) h(m.params)
  })
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = next++
      pending.set(id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params }))
    })
  const on = (method, f) =>
    handlers.set(method, [...(handlers.get(method) || []), f])
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    })
    if (r.exceptionDetails)
      throw Error(
        r.exceptionDetails.exception?.description || r.exceptionDetails.text,
      )
    return r.result.value
  }
  const nav = async (url) => {
    await send('Page.navigate', { url })
    await wait(950)
  }
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Network.enable')
  const external = []
  on('Network.requestWillBeSent', (p) => {
    if (
      /^https?:/.test(p.request.url) &&
      !p.request.url.startsWith('http://127.0.0.1:9338')
    )
      external.push(p.request.url)
  })
  const errors = []
  on('Runtime.exceptionThrown', (p) => errors.push(p.exceptionDetails.text))
  on('Network.loadingFailed', (p) => console.log('LOAD_FAILED', p.errorText))
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  })
  const shot = async (name) =>
    fs.writeFileSync(
      path.join(require('node:os').tmpdir(), 'hejhola-' + name + '.png'),
      Buffer.from((await send('Page.captureScreenshot')).data, 'base64'),
    )
  const click = async (text) => {
    await ev(
      `[...document.querySelectorAll('button')].find(b=>b.innerText.trim()===${JSON.stringify(text)})?.click()`,
    )
    await wait(100)
  }
  const input = async (selector, value) => {
    await ev(
      `{const i=document.querySelector(${JSON.stringify(selector)});if(!i)throw Error('Missing input');Object.getOwnPropertyDescriptor(i.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set.call(i,${JSON.stringify(value)});i.dispatchEvent(new Event('input',{bubbles:true}));}`,
    )
    await wait(70)
  }
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  })
  await nav('http://127.0.0.1:9338/?demo=off')
  await shot('login-desktop')
  await nav('http://127.0.0.1:9338/?demo=es')
  await shot('home-desktop')
  assert.match(await ev('document.body.innerText'), /Luca/)
  await ev("document.fonts.load('900 16px Nunito')")
  assert.equal(await ev("document.fonts.check('900 16px Nunito')"), true)
  await ev("document.querySelector('.journey-review a').click()")
  await wait(700)
  assert.match(await ev('document.body.innerText'), /Show answer/)
  await ev("document.querySelector('.round-quit').click()")
  await wait(500)
  assert.match(await ev('document.body.innerText'), /Hola, Luca/)
  assert.equal(external.length, 0, 'No demo network requests')
  await ev(
    "localStorage.setItem('hejhola-sound','off');localStorage.setItem('hejhola-voice','off')",
  )
  const routes = [
    '/practice',
    '/packs',
    '/progress',
    '/scoreboard',
    '/duel',
    '/settings',
    '/flashcards',
    '/games/choice',
    '/games/type',
    '/games/blank',
    '/games/memory',
    '/games/scramble',
    '/games/blitz',
    '/games/falling',
    '/games/hangman',
    '/games/hear',
    '/games/dictation',
    '/games/tricky',
    '/games/starred',
    '/games/articles',
    '/games/builder',
    '/games/boss',
    '/games/rain',
  ]
  for (const route of routes) {
    await nav('http://127.0.0.1:9338' + route)
    const result = await ev(
      "({route:location.pathname,text:document.querySelector('main').innerText.slice(0,180),width:innerWidth,scroll:document.documentElement.scrollWidth})",
    )
    assert.ok(result.text.length > 15, 'Blank ' + route)
    assert.ok(!/Loading\.\.\./.test(result.text), 'Stuck ' + route)
    console.log('ROUTE', JSON.stringify(result))
  }
  await nav('http://127.0.0.1:9338/games/type')
  await shot('type-desktop')
  const prompt = await ev(
    "document.querySelector('.exercise-prompt h1').innerText",
  )
  await input('#practice-answer', 'wrong answer')
  await click('Check answer')
  assert.match(
    await ev('document.querySelector(".answer-feedback").innerText'),
    /A word to revisit/,
  )
  await wait(1700)
  assert.equal(
    await ev('document.querySelector(".exercise-prompt h1").innerText'),
    prompt,
  )
  await shot('feedback-desktop')
  await click('Continue')
  assert.equal(
    await ev(
      "document.querySelector('.round-progress').getAttribute('aria-valuenow')",
    ),
    '1',
  )
  await nav('http://127.0.0.1:9338/packs/does-not-exist')
  assert.match(await ev('document.body.innerText'), /does not exist/)
  await nav('http://127.0.0.1:9338/packs/20000000-0000-4000-8000-000000000001')
  await shot('collection-desktop')
  await click('Edit')
  await input('.word-editor input', 'hej (edited)')
  await click('Save word')
  assert.match(
    await ev('document.body.innerText'),
    /review history is preserved/,
  )
  await click('Import a list')
  await input(
    '#import-list',
    'testord - palabra de prueba\ntestord - palabra de prueba\ninvalid',
  )
  await click('Import words')
  assert.match(
    await ev('document.body.innerText'),
    /1 added · 1 duplicates · 1 invalid/,
  )
  await nav('http://127.0.0.1:9338/settings')
  await ev(
    "{const s=document.querySelector('select');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s,'50');s.dispatchEvent(new Event('change',{bubbles:true}));}",
  )
  await wait(50)
  await click('Save daily goal')
  await nav('http://127.0.0.1:9338/')
  assert.match(await ev('document.body.innerText'), /50 XP/)
  await nav('http://127.0.0.1:9338/flashcards')
  let answers = 0
  while (
    (await ev(
      "!![...document.querySelectorAll('button')].find(b=>b.innerText==='Show answer')",
    )) &&
    answers < 25
  ) {
    await click('Show answer')
    await click('Good')
    answers++
  }
  assert.ok(answers >= 6)
  assert.match(await ev('document.body.innerText'), /Practice completed/)
  await shot('result-desktop')
  await wait(250)
  assert.equal(
    await ev(
      "JSON.parse(localStorage.getItem('hejhola-demo-outbox')||'[]').length",
    ),
    0,
  )
  console.log('FLASHCARDS_COMPLETED', answers)
  await nav('http://127.0.0.1:9338/?demo=sv')
  assert.match(await ev('document.body.innerText'), /Alma/)
  assert.match(await ev('document.body.innerText'), /Swedish/)
  await nav('http://127.0.0.1:9338/?demo=es')
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true,
  })
  await shot('home-mobile')
  for (const route of [
    '/',
    '/practice',
    '/games/type',
    '/packs/20000000-0000-4000-8000-000000000001',
    '/progress',
    '/settings',
  ]) {
    await nav('http://127.0.0.1:9338' + route)
    assert.ok(
      await ev('document.documentElement.scrollWidth <= innerWidth'),
      'Mobile overflow ' + route,
    )
    await shot(
      route === '/games/type'
        ? 'type-mobile'
        : route === '/practice'
          ? 'practice-mobile'
          : 'check-' + route.replace(/\W/g, '_'),
    )
  }
  await send('Emulation.setDeviceMetricsOverride', {
    width: 320,
    height: 680,
    deviceScaleFactor: 1,
    mobile: true,
  })
  for (const route of [
    '/',
    '/practice',
    '/games/type',
    '/packs/20000000-0000-4000-8000-000000000001',
  ]) {
    await nav('http://127.0.0.1:9338' + route)
    assert.ok(
      await ev('document.documentElement.scrollWidth<=innerWidth'),
      '320 overflow ' + route,
    )
  }
  assert.deepEqual(errors, [])
  assert.equal(external.length, 0)
  console.log(
    'BROWSER_OK',
    JSON.stringify({
      routes: routes.length,
      widths: [1440, 390, 320],
      errors,
      externalRequests: external.length,
    }),
  )
  await send('Browser.close')
})()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => {
    ws?.close()
    proc?.kill()
    server?.close()
  })
