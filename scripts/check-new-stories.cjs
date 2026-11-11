const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { mkdirSync } = require('node:fs')
const path = require('node:path')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const repo = path.resolve(__dirname, '..')
const root = process.argv[2] || 'http://127.0.0.1:5196'
const additions = [
  {id:'wrong-cake',partner:'Valentina',sv:'Fel tårta',es:'La torta equivocada',word:{sv:'en tårta',es:'una torta'},meaning:{sv:'una torta',es:'en tårta'},lines:8,scenes:1},
  {id:'journey-book',partner:'Elena',sv:'En bok för resan',es:'Un libro para el viaje',word:{sv:'en tjock bok.',es:'un libro grueso.'},meaning:{sv:'un libro grueso',es:'en tjock bok'},lines:8,scenes:1},
  {id:'repaired-radio',partner:'Esteban',sv:'Radion som fick liv igen',es:'La radio volvió a sonar',word:{sv:'en gammal radio.',es:'una radio antigua.'},meaning:{sv:'una radio antigua',es:'en gammal radio'},lines:10,scenes:1},
  {id:'park-picnic',partner:'Camila',sv:'En plats i skuggan',es:'Un lugar a la sombra',word:{sv:'två smörgåsar',es:'dos sándwiches'},meaning:{sv:'dos sándwiches',es:'två smörgåsar'},lines:8},
  {id:'red-kite',partner:'Nico',sv:'Den röda draken',es:'El volantín rojo',word:{sv:'en röd drake',es:'un volantín'},meaning:{sv:'un volantín rojo',es:'en drake (att flyga med)'},lines:8},
  {id:'neighbours-plant',partner:'Rosa',sv:'Grannens växt',es:'La planta de la vecina',word:{sv:'vattna',es:'regar'},meaning:{sv:'regar',es:'vattna'},lines:10},
]
;(async()=>{
  const server = !process.argv[2] && spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5196','--strictPort'],{cwd:repo,windowsHide:true,stdio:'ignore'})
  let browser
  try {
    for(let i=0;i<60;i++){try{if((await fetch(root)).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
    browser = await chromium.launch({channel:'chrome',headless:true})
    const captures=path.join(repo,'.impeccable','review','new-stories');mkdirSync(captures,{recursive:true})
    for(const language of ['sv','es']){
      const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
      const page=await context.newPage(),errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      let paid=0;await page.route('**/.netlify/functions/**',r=>{paid++;return r.abort()})
      const db=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('hejhola-demo-data-v1')))
      await page.goto(root+'/practice/stories?demo='+language)
      await page.locator('.story-library li').first().waitFor()
      assert.equal(await page.locator('.story-library li').count(),14)
      await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
      await page.screenshot({path:path.join(captures,'library-mobile-'+language+'.png'),fullPage:true})
      await page.setViewportSize({width:1440,height:1000})
      await page.screenshot({path:path.join(captures,'library-desktop-'+language+'.png'),fullPage:true})
      await page.setViewportSize({width:390,height:844})
      for(const story of additions){
        await page.getByRole('link',{name:new RegExp(story[language])}).click()
        await page.getByRole('heading',{name:story[language],exact:true}).waitFor()
        assert.equal(await page.locator('.story-text').count(),story.lines)
        await page.getByRole('button',{name:story.word[language],exact:true}).click()
        assert.equal(await page.locator('.story-lookup p span').textContent(),story.meaning[language])
        await page.getByRole('button',{name:'Save for practice',exact:true}).click()
        await page.getByRole('link',{name:'Saved · View in Words',exact:true}).click()
        await page.reload()
        const savedText=story.word[language].replace(/^[^\p{L}]+|[^\p{L}]+$/gu,'')
        await page.getByText(savedText,{exact:true}).first().waitFor()
        const data=await db()
        const collection=data.packs.find(p=>p.slug.startsWith('stories-'))
        const saved=data.words.find(w=>w.pack_id===collection?.id&&w[language]===savedText)
        assert(saved,'Saved word is present after reloading Words')
        assert(data.starred_words.some(s=>s.word_id===saved.id))
        assert(saved.sv_example&&saved.es_example)
        await page.goto(root+'/practice/stories/'+story.id+'?language='+language)
        await page.getByRole('button',{name:'Translate sentence',exact:true}).first().click()
        assert((await page.locator('.story-lookup p span').textContent()).length>20)
        await page.getByRole('button',{name:'Save for practice',exact:true}).click()
        await page.getByRole('link',{name:'Saved · View in Words',exact:true}).waitFor()
        await page.evaluate(()=>Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode()})))
        assert.equal(await page.locator('.story-scene').count(),story.scenes ?? 2)
        await page.locator('.story-scene').last().scrollIntoViewIfNeeded()
        await page.screenshot({path:path.join(captures,story.id+'-'+language+'.png')})
        await page.getByRole('button',{name:'Finish story · 15 XP',exact:true}).click()
        await page.getByRole('link',{name:'Talk to '+story.partner,exact:true}).click()
        await page.getByRole('heading',{name:'Talk to '+story.partner,exact:true}).first().waitFor()
        assert.equal(new URL(page.url()).searchParams.get('language'),language)
        await page.getByText('Go to sign-in',{exact:true}).waitFor()
        await page.locator('.story-conversation-art').evaluate(i=>i.decode())
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        assert((await db()).learning_progress.some(r=>r.kind==='story'&&r.content_id===story.id&&r.language===language&&r.completed_at))
        await page.goto(root+'/practice/stories?language='+language)
        await page.getByRole('link',{name:new RegExp(story[language]+' Completed')}).waitFor()
      }
      assert.equal(paid,0,'Reading, lookups and discovery do not call paid APIs')
      assert.deepEqual(errors,[])
      await context.close()
      console.log(language,'PASS:',additions.length,'readers, all images, word/sentence translations, word save/reload/source context, completion, character handoffs, no paid reading requests')
    }
  } finally { await browser?.close();if(server)server.kill() }
})().catch(e=>{console.error(e);process.exitCode=1})
