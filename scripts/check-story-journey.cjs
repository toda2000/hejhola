const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { mkdirSync } = require('node:fs')
const path = require('node:path')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const repo = path.resolve(__dirname, '..')
const root = process.argv[2] || 'http://127.0.0.1:5195'
;(async () => {
  const server = !process.argv[2] && spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5195', '--strictPort'], { cwd: repo, windowsHide: true, stdio: 'ignore' })
  let browser
  try {
    for (let i=0;i<60;i++) { try { if ((await fetch(root)).ok) break } catch {} await new Promise(r=>setTimeout(r,100)) }
    browser = await chromium.launch({ channel: 'chrome', headless: true })
    const captures = path.join(repo,'.impeccable','review')
    mkdirSync(captures,{recursive:true})
    for (const language of ['es','sv']) {
      const context = await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
      const page = await context.newPage()
      const errors=[];page.on('pageerror',e=>errors.push(e.message))
      let paid=0;await page.route('**/.netlify/functions/**',r=>{paid++;return r.abort()})
      await page.goto(root+'/?demo='+language)
      await page.getByRole('heading',{name:'Step into a story.'}).waitFor()
      await page.locator('.journey-invitation .button').waitFor()
      const first=await page.locator('.journey-invitation h3').textContent()
      await page.reload()
      await page.locator('.journey-invitation .button').waitFor()
      assert.equal(await page.locator('.journey-invitation h3').textContent(),first)
      await page.getByLabel('Reading level').selectOption('A little harder')
      assert.notEqual(await page.locator('.journey-invitation h3').textContent(),first)
      await page.getByLabel('Reading level').selectOption('Easy')
      assert.equal(await page.locator('.journey-invitation h3').textContent(),first)
      await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))))
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      assert((await page.locator('.journey-invitation .button').boundingBox()).y < 844)
      await page.screenshot({path:path.join(captures,'mobile-'+language+'.png'),fullPage:true})
      await page.setViewportSize({width:1440,height:1000})
      await page.screenshot({path:path.join(captures,'desktop-'+language+'.png'),fullPage:true})
      await page.setViewportSize({width:390,height:844})
      await page.getByRole('link',{name:'Choose another story',exact:true}).click()
      await page.getByRole('link',{name:language==='sv'?/Efter jobbet/:/Después del trabajo/}).click()
      await page.locator('.story-text').nth(5).scrollIntoViewIfNeeded()
      await page.waitForFunction(()=>JSON.parse(localStorage.getItem('hejhola-demo-data-v1')).learning_progress.some(r=>r.content_id==='after-work'&&r.position>=5))
      await page.goto(root+'/')
      await page.getByRole('link',{name:'Continue reading',exact:true}).click()
      await page.waitForFunction(()=>scrollY>200)
      await page.getByRole('button',{name:'Finish story · 15 XP'}).click()
      await page.getByRole('link',{name:'Talk to Tomás',exact:true}).waitFor()
      await page.goto(root+'/')
      await page.getByRole('link',{name:'Continue · Talk to Tomás',exact:true}).click()
      assert(new URL(page.url()).searchParams.get('language')===language)
      await page.getByRole('heading',{name:'Talk to Tomás',exact:true}).first().waitFor()
      await page.getByText('Go to sign-in',{exact:true}).waitFor()
      assert.equal(paid,0)
      await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))))
      await page.screenshot({path:path.join(captures,'conversation-'+language+'.png'),fullPage:true})
      // Complete only this fictional demo conversation to exercise rotation.
      await page.evaluate(language=>{
        const key='hejhola-demo-data-v1',db=JSON.parse(localStorage.getItem(key))
        const user=db.learning_progress.find(r=>r.content_id==='after-work'&&r.language===language).user_id
        const stamp=new Date().toISOString()
        db.learning_progress.push({user_id:user,kind:'speaking',content_id:'story-after-work',language,position:2,completed_at:stamp,updated_at:stamp})
        localStorage.setItem(key,JSON.stringify(db))
      },language)
      await page.goto(root+'/')
      await page.locator('.journey-invitation .button').waitFor()
      assert.notEqual(await page.locator('.journey-invitation h3').textContent(),language==='sv'?'Efter jobbet':'Después del trabajo')
      assert.deepEqual(errors,[])
      await context.close()
      console.log(language,'PASS: desktop/mobile, difficulty, stable selection, reading resume, story handoff, language, explicit voice gate, next story after completion')
    }
    if (process.argv[2]) {
      for (const language of ['sv','es']) for (const id of ['after-work','the-bag','last-roll','one-more-lemon','lights-out','old-photo','umbrella','last-bus','park-picnic','red-kite','neighbours-plant','wrong-cake','journey-book','repaired-radio']) {
        const response = await fetch(root+'/.netlify/functions/bakery?scenario=story-'+id+'&language='+language,
          {method:'POST',headers:{'content-type':'application/sdp'},body:'v=0'})
        assert.equal(response.status,401,language+': '+id+' must exist and require sign-in')
      }
      console.log('PASS: all 28 deployed story voice routes exist and require sign-in')
    }
  } finally { await browser?.close();if (server) server.kill() }
})().catch(e=>{console.error(e);process.exitCode=1})
