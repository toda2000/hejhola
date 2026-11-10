const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const user = { id: '10000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'learner@example.invalid' }
const root = 'http://127.0.0.1:5193'
const language = process.argv[2] || 'es'
assert(['sv','es'].includes(language))
const swedish = language === 'sv'
const order = swedish ? 'Jag skulle vilja ha fyra frallor, tack.' : 'Quiero cuatro marraquetas, por favor.'
const recap = swedish ? order : 'Quiero cuatro marraquetas, por favor'
const cue = swedish ? 'Quisiera cuatro panecillos, por favor.' : 'Jag vill ha fyra frallor, tack'
;(async () => {
  const browser = await chromium.launch({channel:'chrome', headless: true, args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']})
  try {
    const cwd=require('node:path').resolve(__dirname,'..')
    const vite=require('node:child_process').spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5193','--strictPort'],{cwd,env:{...process.env,VITE_SUPABASE_URL:'https://hejhola-test.invalid',VITE_SUPABASE_ANON_KEY:'test-public-key'},windowsHide:true,stdio:'ignore'})
    browser.on('disconnected',()=>vite.kill())
    for(let n=0;n<40;n++){try {if((await fetch(root)).ok)break}catch{} await new Promise(r=>setTimeout(r,200))}
    const ctx = await browser.newContext({ viewport:{width:Number(process.env.HEJ_TEST_WIDTH || 390),height:844}, serviceWorkers:'block' })
    const page = await ctx.newPage()
    const errors = []
    page.on('pageerror',e=>errors.push(e.message))
    const exp = Math.floor(Date.now()/1000)+3600
    const tok = [ {alg:'HS256',typ:'JWT'}, {sub:user.id,exp,aud:'authenticated'} ].map(x=>Buffer.from(JSON.stringify(x)).toString('base64url')).join('.')+'.fake'
    await page.addInitScript(session=>{
      const acquire = navigator.wakeLock.request.bind(navigator.wakeLock)
      navigator.wakeLock.request = async type => {
        if (window.refuseLock) throw new DOMException('Wake lock unavailable', 'NotAllowedError')
        window.observedLock = await acquire(type)
        return window.observedLock
      }
      localStorage.setItem('sb-hejhola-test-auth-token',JSON.stringify(session))
      const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
      navigator.mediaDevices.getUserMedia=async options=>{
        if(window.deny) throw new DOMException('Denied','NotAllowedError')
        const media=await original(options)
        window.micTrack=media.getAudioTracks()[0]
        return media
      }
    }, {access_token:tok,refresh_token:'fake',token_type:'bearer',expires_at:exp,expires_in:3600,user})
    const activities=[]; const db = {user_pack_state:[], learning_progress:[], packs:[],words:[],starred_words:[],profiles:[{id:user.id,target_language:language,display_name:'Test',daily_goal:30}]}
    let failSave=true
    await page.route('**/.netlify/functions/speaking-memory*', route => route.fulfill({json:{phrases:db.words.map(w=>({id:w.id,text:w[language],meaning:w[swedish?'es':'sv']})).slice(0,3)}}))
    await page.route('**/.netlify/functions/speaking-recap', route => {
      const args=route.request().postDataJSON()
      assert.equal(args.language,language)
      assert(args.turns.some(t=>t.speaker==='You' && t.text===order))
      return route.fulfill({json:{success:{quote:order,explanation:swedish?'Pediste pan para el desayuno.':'Du beställde bröd till frukost.',retry:'fixture-retry'},corrections:[]}})
    })
    await page.route('https://hejhola-test.invalid/**',async route=>{
      const req=route.request(), url=new URL(req.url()), table=url.pathname.split('/').at(-1)
      const rows=db[table] || []
      const options={headers:{'access-control-allow-origin':'*','content-range':'0-0/0'}}
      if(req.method()==='POST'){
        if(table==='ai_budget_status') return route.fulfill({...options,json:{remaining_cents:175,limit_cents:200}})
        if(table==='record_learning_activity') { activities.push(req.postDataJSON()); return route.fulfill({...options,status:204,body:''}) }

        if(table==='starred_words' && failSave){ failSave=false; return route.fulfill({...options,status:403,json:{message:'simulated failure'}}) }
        const item=req.postDataJSON(), keys=(url.searchParams.get('on_conflict') || 'user_id,word_id').split(',')
        if(!rows.some(x=>keys.every(k=>x[k]===item[k]))) rows.push({id:'test-'+table+'-'+rows.length,...item})
        return route.fulfill({...options,status:201,body:''})
      }
      let filtered=rows.filter(row=>[...url.searchParams].every(([k,v])=>!v.startsWith('eq.') || row[k]===v.slice(3)))
      if(table==='starred_words') filtered=filtered.map(x=>({...x,words:db.words.find(w=>w.id===x.word_id)}))
      if(table==='packs' && url.searchParams.get('select')?.includes('count')) filtered=filtered.map(x=>({...x,words:[{count:db.words.length}]}))
      return route.fulfill({...options,json:req.headers().accept?.includes('vnd.pgrst.object')?filtered[0]:filtered})
    })
    const scenarios=[]; let calls=0,failCall=true
    await page.route('**/.netlify/functions/bakery*',async route=>{
      calls++; scenarios.push(new URL(route.request().url()).searchParams.get('scenario'))
      assert.equal(new URL(route.request().url()).searchParams.get('language'),language)
      assert.equal(route.request().headers().authorization,'Bearer '+tok)
      if(failCall){failCall=false; return route.fulfill({status:503,json:{error:'Test connection failure'}})}
    const answer=await page.evaluate(async ({offer,scenario,swedish})=>{
        window.partner?.close()
        const peer=new RTCPeerConnection(); window.partner=peer
        const ac=new AudioContext(), osc=ac.createOscillator(), dest=ac.createMediaStreamDestination()
        osc.connect(dest); osc.start()
        peer.ondatachannel=({channel})=>{
          window.baker=channel
          channel.onmessage=({data})=>{if(JSON.parse(data).type==='response.create') {
            const greeting=(swedish ? {free:'Hej! Vad vill du prata om idag?',bakery:'Hej! Vad får det lov att vara?',cafe:'Hej! Vad vill du beställa?',market:'Hej! Vad vill du ha idag?'} : {free:'¡Hola! ¿De qué te gustaría hablar hoy?',bakery:'¡Hola! ¿Qué te doy?',cafe:'¡Hola! ¿Qué te gustaría tomar?',market:'¡Hola! ¿Qué andas buscando?'})[scenario] || (swedish ? 'Hej! Hur har din dag varit?' : '¡Hola! ¿Cómo estuvo tu día?')
            for(const e of [{type:'output_audio_buffer.started'},{type:'response.output_audio_transcript.done',transcript:greeting,response_id:'r1'},{type:'output_audio_buffer.stopped',response_id:'r1'}]) channel.send(JSON.stringify(e))
          }}
        }
        await peer.setRemoteDescription({type:'offer',sdp:offer})
        peer.addTrack(dest.stream.getAudioTracks()[0],dest.stream)
        await peer.setLocalDescription(await peer.createAnswer())
        if(peer.iceGatheringState!=='complete') await new Promise(resolve=>{peer.onicegatheringstatechange=()=>{if(peer.iceGatheringState==='complete') resolve()}})
        return peer.localDescription.sdp
      },{offer:route.request().postData(),scenario:new URL(route.request().url()).searchParams.get('scenario'),swedish})
      return route.fulfill({contentType:'application/sdp',body:answer})
    })
    const click = name=>page.getByRole('button',{name,exact:true}).click()
    const seen = t=>page.getByText(t,{exact:true}).first().waitFor()
    await page.route('**/.netlify/functions/interpreter',route=>{
      const args=route.request().postDataJSON()
      assert.equal(args.pair[0],language)
      return route.fulfill({json:{source:language,translation:swedish ? cue : 'Jag vill ha lite, tack.'}})
    })
    await page.goto(root)
    await page.getByRole('link',{name:'All practice'}).click()
    await page.getByRole('link',{name:/Practice speaking/}).click()
    await page.getByRole('link',{name:/At the bakery/}).click(); await seen(swedish ? 'Buy bread for breakfast' : 'Order bread for teatime')
    assert.equal(calls,0)
    await page.screenshot({path:path.join(require('node:os').tmpdir(),'hejhola-bakery.png')})
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.evaluate(()=>window.deny=true)
    await click('Start conversation')
    await page.getByRole('alert').filter({hasText:'denied'}).waitFor()
    assert.equal(calls,0)
    await page.evaluate(()=>window.deny=false)
    await click('Try again')
    await seen('Test connection failure')
    assert.equal(await page.evaluate(()=>window.micTrack.readyState),'ended')
    await click('Try again')
    await seen('Your turn · mic listening')
    await page.waitForFunction(()=>document.querySelector('audio').currentTime>0)
    await page.waitForFunction(()=>window.observedLock && !window.observedLock.released)
    await page.evaluate(text=>window.baker.send(JSON.stringify({type:'conversation.item.input_audio_transcription.completed',transcript:text})),order)
    await page.locator('blockquote').filter({hasText:order}).waitFor()
    await click('End session'); await seen('Conversation completed · 15 XP')
    await click('Get my recap')
    await seen('You got this across')
    await seen('No clear correction needed in this short exchange.')
    await page.locator('.speaking-recap').scrollIntoViewIfNeeded()
    await page.screenshot({path:path.join(require('node:os').tmpdir(),'hejhola-recap-'+language+'.png'),fullPage:true})
    await click('Say it once more')
    await seen('Your turn · mic listening')
    await page.evaluate(text=>{
      window.baker.send(JSON.stringify({type:'conversation.item.input_audio_transcription.completed',transcript:text}))
      for(const e of [{type:'response.output_audio_transcript.done',transcript:'Bra!',response_id:'retry-answer'},{type:'output_audio_buffer.stopped',response_id:'retry-answer'}]) window.baker.send(JSON.stringify(e))
    },order)
    await seen('Review my retry')
    assert.equal(await page.evaluate(()=>window.micTrack.readyState),'ended')
    assert.equal(activities.length,1,'Retry must not duplicate conversation XP')
    await page.waitForFunction(()=>window.observedLock.released)
    assert.equal(await page.evaluate(()=>window.micTrack.readyState),'ended')
    assert.equal(await page.evaluate(()=>document.querySelector('audio').srcObject),null)
    await seen(recap)
    if(swedish) {
      await click('Translate to Spanish')
      await page.waitForFunction(cue=>document.querySelector('#phrase-meaning').value===cue,cue)
    }
    await click('Save phrase')
    await page.getByRole('alert').filter({hasText:'saving'}).waitFor()
    await click('Save phrase')
    await page.getByRole('link',{name:'Open collection'}).click()
    await page.reload()
    await page.getByText(recap,{exact:true}).first().waitFor()
    assert.equal(db.words[0][language],recap)
    assert.equal(db.words[0][swedish ? 'es' : 'sv'],cue)
    assert.equal(activities.length,1); assert.equal(activities[0].p_payload.content_id,'bakery'); assert.equal(db.user_pack_state[0].active,true); assert.equal(db.packs.length,1); assert.equal(db.words.length,1); assert.equal(db.starred_words.length,1)
    await page.goto(root+'/games/starred')
    await seen(cue)
    await page.getByRole('textbox',{name:swedish ? 'Answer in Swedish' : 'Answer in Spanish'}).fill(recap)
    await click('Check')
    await page.locator('.text-emerald-400').filter({hasText:recap}).waitFor()
    await page.goto(root+'/practice/speaking/cafe')
    await page.evaluate(()=>window.refuseLock=true)
    await click('Start conversation')
    await seen('Your turn · mic listening')
    await page.getByText(/Your phone may dim/).waitFor()
    await page.getByRole('link',{name:'Choose a conversation'}).click()
    await page.getByRole('heading',{name:'Practice speaking',exact:true}).waitFor()
    await page.waitForFunction(()=>window.micTrack.readyState==='ended')
    assert.equal(await page.evaluate(()=>window.micTrack.readyState),'ended')
    await page.getByRole('link',{name:/At the market/}).click()
    await page.clock.install()
    await click('Start conversation')
    await seen('Your turn · mic listening')
    await page.clock.fastForward(180100)
    await seen('A phrase from your conversation')
    assert.equal(await page.evaluate(()=>window.micTrack.readyState),'ended')
    await page.clock.resume()
    for(const [id,role,line] of [['cafe','Barista',swedish ? 'Kan jag få en kaffe med mjölk?' : 'Quiero un café con leche.'],['market','Vendor',swedish ? 'Jag vill ha ett kilo äpplen.' : 'Quisiera medio kilo de paltas.']]) {
      await page.goto(root+'/practice/speaking/'+id)
      await click('Start conversation')
      await seen('Your turn · mic listening')
      await page.locator('blockquote small').filter({hasText:role}).waitFor()
      await page.evaluate(text=>window.baker.send(JSON.stringify({type:'conversation.item.input_audio_transcription.completed',transcript:text})),line)
      await page.locator('blockquote').filter({hasText:line}).waitFor()
      await click('End session')
      await seen('Conversation completed · 15 XP')
      await seen(line)
      await click(swedish ? 'Translate to Spanish' : 'Translate to Swedish')
      await page.waitForFunction(expected=>document.querySelector('#phrase-meaning').value===expected,swedish ? cue : 'Jag vill ha lite, tack.')
      await click('Save phrase')
      await seen('Saved to Speaking practice and starred for review.')
      assert.equal(await page.evaluate(()=>window.micTrack.readyState),'ended')
    }
    const freeLines = swedish ? ['På helgerna spelar vi fotboll.', 'Nästa år vill vi resa till Chile.'] : ['Ayer vi una película chilena.', 'Después salí a caminar.']
    const freeMeanings = swedish ? ['Los fines de semana jugamos al fútbol.', 'El próximo año queremos viajar a Chile.'] : ['Igår såg jag en chilensk film.', 'Sedan gick jag ut på en promenad.']
    let failTranslation=true
    await page.route('**/.netlify/functions/interpreter',route=>{
      const args=route.request().postDataJSON()
      assert.equal(args.pair[0],language)
      const at=freeLines.indexOf(args.text);assert(at>=0)
      if(failTranslation){failTranslation=false;return route.fulfill({status:503,json:{error:'Test translation failure'}})}
      return route.fulfill({json:{source:language,translation:freeMeanings[at]}})
    })
    await page.goto(root+'/practice/speaking/free')
    await page.getByRole('heading',{name:'Free conversation',exact:true}).waitFor()
    await seen((swedish ? 'Swedish' : 'Chilean Spanish')+' · 10 minutes')
    await click('Start conversation')
    await seen('Your turn · mic listening')
    await page.clock.fastForward(180100)
    assert.equal(await page.getByRole('button',{name:'End session',exact:true}).count(),1)
    assert.equal(await page.evaluate(()=>window.micTrack.readyState),'live')
    await page.evaluate(text=>window.baker.send(JSON.stringify({type:'conversation.item.input_audio_transcription.completed',transcript:text})),freeLines.join(' '))
    await page.locator('blockquote').filter({hasText:freeLines[1]}).waitFor()
    await click('End session')
    await seen('Conversation completed · 15 XP')
    assert.equal(await page.evaluate(()=>window.micTrack.readyState),'ended')
    const picker=page.getByLabel('Choose a phrase in '+(swedish?'Swedish':'Spanish'))
    assert.equal(await picker.inputValue(),freeLines[1])
    await click(swedish?'Translate to Spanish':'Translate to Swedish')
    await page.getByRole('alert').filter({hasText:'Could not translate'}).waitFor()
    for(let i=0;i<freeLines.length;i++) {
      await picker.selectOption(freeLines[i])
      assert.equal(await page.getByLabel((swedish?'Spanish':'Swedish')+' meaning').inputValue(),'')
      await click(swedish?'Translate to Spanish':'Translate to Swedish')
      await page.waitForFunction(text=>document.querySelector('#phrase-meaning').value===text,freeMeanings[i])
      await click('Save phrase')
      await seen('Saved to Speaking practice and starred for review.')
      assert(db.words.some(w=>w[language]===freeLines[i]&&w[swedish?'es':'sv']===freeMeanings[i]))
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await page.screenshot({path:path.join(require('node:os').tmpdir(),'hejhola-free-'+language+'.png')})
    await page.getByRole('link',{name:'Open collection'}).click()
    await page.reload()
    for(const line of freeLines) await seen(line)
    assert.equal(activities.at(-1).p_payload.content_id,'free')
    await page.goto(root+'/practice/speaking/free')
    await click('Start conversation')
    await seen('Your turn · mic listening')
    await page.clock.fastForward(600100)
    await seen('A phrase from your conversation')
    assert.equal(await page.evaluate(()=>window.micTrack.readyState),'ended')
    await page.route('**/.netlify/functions/interpreter',route=>route.fulfill({json:{source:language,translation:freeMeanings[0]}}))
    for(const [id,partner] of [['after-work','Tomás'],['lights-out','Dani'],['park-picnic','Camila'],['red-kite','Nico'],['neighbours-plant','Rosa']]) {
      await page.goto(root+'/practice/speaking/story-'+id+'?language='+language)
      await page.getByRole('heading',{name:'Talk to '+partner,exact:true}).first().waitFor()
      await click('Start conversation')
      await seen('Your turn · mic listening')
      await page.locator('blockquote small').filter({hasText:partner}).waitFor()
      await page.evaluate(text=>window.baker.send(JSON.stringify({type:'conversation.item.input_audio_transcription.completed',transcript:text})),freeLines[0])
      await page.locator('blockquote').filter({hasText:freeLines[0]}).waitFor()
      await click('End session')
      await page.locator('.story-keepsake').waitFor()
      await page.getByLabel('Choose a phrase in '+(swedish?'Swedish':'Spanish')).selectOption(freeLines[0])
      await click(swedish?'Translate to Spanish':'Translate to Swedish')
      await page.waitForFunction(text=>document.querySelector('#phrase-meaning').value===text,freeMeanings[0])
      await click('Save phrase')
      await seen('Saved to Speaking practice and starred for review.')
      assert.equal(activities.at(-1).p_payload.content_id,'story-'+id)
      assert.equal(await page.evaluate(()=>window.micTrack.readyState),'ended')
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:path.join(require('node:os').tmpdir(),'hejhola-story-recap-'+language+'.png')})
      await page.getByRole('link',{name:'Open collection'}).click()
      await page.reload()
      await seen(freeLines[0])
    }
    assert(activities.every(e=>e.p_payload.language===language))
    await page.goto(root+'/practice')
    await page.getByRole('link',{name:/Practice speaking/}).waitFor()
    await page.goto(root+'/practice/speaking/market?demo='+language)
    await seen('Go to sign-in')
    assert.equal(await page.getByRole('button',{name:'Start conversation'}).count(),0)
    await page.evaluate(()=>{
      const key='hejhola-demo-data-v1', sample=JSON.parse(localStorage.getItem(key))
      for(const rows of [sample.game_sessions,sample.review_log,sample.srs_state])
        for(const row of rows)
          for(const k of ['due_at','updated_at','created_at','played_at'])
            if(row[k]) row[k]=new Date(Date.parse(row[k])-90*86400000).toISOString()
      localStorage.setItem(key,JSON.stringify(sample))
    })
    await page.goto(root)
    await page.getByRole('link',{name:'Start review',exact:true}).waitFor()
    console.log('90-day gap, Today:',await page.locator('.journey-review').innerText())
    await page.getByRole('link',{name:'Start review',exact:true}).click()
    await page.getByRole('button',{name:'Show answer'}).waitFor()
    console.log('90-day gap, flashcards in round:',await page.locator('.round-progress').getAttribute('aria-valuemax'))
    assert.deepEqual(scenarios,['bakery','bakery','bakery','cafe','market','cafe','market','free','free','story-after-work','story-lights-out','story-park-picnic','story-red-kite','story-neighbours-plant']); assert.equal(activities.length,9); assert.equal(calls,14); assert.deepEqual(errors,[])
    console.log(language, 'PASS: home/Practice entries, all scenarios, language routing, demo guard, denied mic, retry, loopback audio, end, phrase translation, saved language pair after reload, Swedish/Spanish review, XP language, route cleanup.')
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
