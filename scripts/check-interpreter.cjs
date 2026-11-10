const assert = require('node:assert/strict')
const {spawn} = require('node:child_process')
const path = require('node:path')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const root='http://localhost:5198'
const wait = ms=>new Promise(r=>setTimeout(r,ms))
const cases=[['¿A qué hora',' nos juntamos mañana?','Vilken tid','Vilken tid ska vi ses i morgon?','es'],
 ['Funkar det',' efter jobbet?','Funkar det','¿Te parece bien después del trabajo?','sv'],
 ['Vid sex',' kanske?','A las seis','¿A las seis, quizás?','sv']]
cases[1][2]='¿Te parece bien'
;(async()=>{
  const vite=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5198','--strictPort'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,VITE_SUPABASE_URL:'https://hejhola-test.invalid',VITE_SUPABASE_ANON_KEY:'test-public-key'},stdio:'ignore',windowsHide:true})
  let page, browser
  try {
    for(let i=0;i<50;i++){try{if((await fetch(root)).ok)break}catch{} await wait(150)}
    browser=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required']}); const ctx=await browser.newContext({viewport:{width:412,height:820},isMobile:true,hasTouch:true}); page=await ctx.newPage()
    const user={id:'10000000-0000-4000-8000-000000000001',aud:'authenticated',role:'authenticated',email:'test@example.invalid'}
    const session={user,access_token:'fixture',refresh_token:'fixture',expires_at:Math.floor(Date.now()/1000)+3600}
    await page.addInitScript(({session,cases})=>{
      localStorage.setItem('sb-hejhola-test-auth-token',JSON.stringify(session))
      window.counts={mic:0, streams:0, commits:0, frames:0}
      window.stamps=[]
      navigator.mediaDevices.getUserMedia=async()=>{
        window.counts.mic++
        const context=new AudioContext(), osc=context.createOscillator(), gain=context.createGain(), dest=context.createMediaStreamDestination()
        gain.gain.value=0; osc.connect(gain); gain.connect(dest); osc.start(); await context.resume()
        window.tone=v=>{gain.gain.value=v}; window.track=dest.stream.getTracks()[0]
        return dest.stream
      }
      window.RTCPeerConnection=class {
        addTransceiver() {}
        async createOffer() { return {type:'offer',sdp:'v=0 test-offer'} }
        async setLocalDescription(offer) { this.localDescription=offer }
        async setRemoteDescription() { setTimeout(()=>this.channel.onopen(),10) }
        close() { this.channel?.close() }
        createDataChannel(){
          window.counts.streams++
          let frames=0, turn=0
          const ws={ readyState:'open', bufferedAmount:0, close(){this.readyState='closed'}, send(raw){
            const e=JSON.parse(raw), id='t'+turn
            if(e.type==='input_audio_buffer.append'){
              frames++; window.counts.frames++
              if(frames===12) emit({type:'conversation.item.input_audio_transcription.delta',item_id:id,delta:cases[turn][0]})
              if(frames===32) emit({type:'conversation.item.input_audio_transcription.delta',item_id:id,delta:cases[turn][1]})
            }else if(e.type==='input_audio_buffer.commit'){
              emit({type:'input_audio_buffer.committed',item_id:id,previous_item_id:'t'+(turn-1)})
              emit({type:'conversation.item.input_audio_transcription.completed',item_id:id,transcript:cases[turn][0]+cases[turn][1]})
              frames=0;turn++;window.counts.commits++
            }
          }}
          function emit(e){setTimeout(()=>ws.onmessage?.({data:JSON.stringify(e)}),10)}
          this.channel=ws;return ws
        }
      }
    },{session,cases})
    const db={profiles:[{id:user.id,target_language:'es',display_name:'Phone test',daily_goal:30}],packs:[],words:[],starred_words:[]}
    await page.route('https://hejhola-test.invalid/**',async route=>{
      const req=route.request(),url=new URL(req.url()),table=url.pathname.split('/').at(-1),rows=db[table] || []
      if(req.method()==='POST'){const data=req.postDataJSON(),keys=(url.searchParams.get('on_conflict')||'user_id,word_id').split(',')
        if(!rows.some(x=>keys.every(k=>x[k]===data[k])))rows.push({id:table+rows.length,...data})
        return route.fulfill({status:201,body:''})}
      const matches=rows.filter(row=>[...url.searchParams].every(([k,v])=>!v.startsWith('eq.')||row[k]===v.slice(3)))
      return route.fulfill({json:req.headers().accept?.includes('vnd.pgrst.object')?matches[0]:matches})
    })
    let stopped=0
    await page.route('**/.netlify/functions/voice-stop', route=>{stopped++;assert.equal(route.request().postDataJSON().ticket,'fixture-stop');return route.fulfill({json:{stopped:true}})})
    const calls=[]
    await page.route('**/.netlify/functions/interpreter',async route=>{
      const args=route.request().postDataJSON();calls.push(args)
      if(args.action==='listen'){assert.match(args.sdp,/^v=0/);return route.fulfill({json:{sdp:'answer',ticket:'fixture-stop'}})}
      await wait(110)
      const c=cases.find(c=>args.text===c[0]||args.text===c[0]+c[1])
      if(!c && args.text!=='jobbet')throw Error('Unknown test input '+args.text)
      return route.fulfill({json:c?{source:c[4],translation:c[args.text===c[0]?2:3]}:{source:'sv',translation:'el trabajo'}})
    })
    await page.goto(root+'/practice/interpreter')
    await page.getByRole('button',{name:'Start conversation',exact:true}).click()
    await page.getByText('Mikrofon på',{exact:true}).waitFor()
    const seats=page.locator('dialog[open] .table-seat')
    const layout=await seats.evaluateAll(els=>els.map(el=>({
      lang:el.lang, top:el.getBoundingClientRect().top, bottom:el.getBoundingClientRect().bottom,
      transform:getComputedStyle(el).transform
    })))
    assert.equal(layout.length,2)
    assert.equal(layout[0].lang,'es')
    assert.equal(layout[1].lang,'sv')
    assert.equal(layout[0].transform,'matrix(-1, 0, 0, -1, 0, 0)')
    assert.equal(layout[1].transform,'none')
    assert(Math.abs(layout[0].bottom-layout[1].top)<2)
    const result=await page.evaluate(async cases=>{
      const sleep=ms=>new Promise(r=>setTimeout(r,ms))
      const timings=[]
      for(const c of cases){
        const start=performance.now()
        const obs=new MutationObserver(()=>{
          if(!timings.some(t=>t[0]===c[0]) && [...document.querySelectorAll('.caption-translation')].some(el=>el.textContent===c[2]))timings.push([c[0],Math.round(performance.now()-start)])
        });obs.observe(document.body,{subtree:true,childList:true,characterData:true})
        window.tone(.08);await sleep(620);window.tone(0);await sleep(400);window.tone(.08);await sleep(850);window.tone(0);await sleep(1550)
        obs.disconnect()
      }
      return {counts:window.counts,timings,overflow:document.documentElement.scrollWidth>innerWidth}
    },cases)
    await seats.nth(0).getByText(cases[2][3],{exact:true}).waitFor()
    await seats.nth(1).getByText(cases[0][3],{exact:true}).waitFor()
    await page.screenshot({path:path.join(require('node:os').tmpdir(),'hejhola-interpreter.png')})
    await page.getByRole('button',{name:'Terminar',exact:true}).click()
    const turn=page.locator('article').filter({hasText:cases[1][3]})
    assert.equal(stopped,1)
    await turn.getByRole('button',{name:'Save phrase'}).click()
    await turn.getByText(/Saved and starred/).waitFor()
    await turn.getByRole('combobox').selectOption('jobbet')
    await turn.getByRole('button',{name:'Save word'}).click()
    await turn.getByText(/jobbet \/ el trabajo/).waitFor()
    assert.deepEqual(db.words.map(w=>[w.sv,w.es]),[[cases[1][0]+cases[1][1],cases[1][3]],['jobbet','el trabajo']])
    assert.equal(db.starred_words.length,2)
    assert.equal(await page.evaluate(()=>window.track.readyState),'ended')
    assert.equal(result.counts.commits,3);assert.equal(result.counts.mic,1);assert.equal(result.counts.streams,1)
    assert.equal(result.timings.length,3);assert.equal(result.overflow,false)
    assert(calls.some(c=>c.text===cases[2][0] && c.context.length>=2))
    await page.getByRole('button',{name:'New conversation',exact:true}).click()
    await page.getByLabel('Your side').selectOption('es')
    await page.getByRole('button',{name:'Start conversation',exact:true}).click()
    await seats.nth(0).getByText('Mikrofon på',{exact:true}).waitFor()
    assert.equal(await seats.nth(1).getAttribute('lang'),'es')
    await seats.nth(1).getByRole('button',{name:'Terminar',exact:true}).click()
    await page.getByText('Mic off · review your conversation').waitFor()
    assert.equal(await page.evaluate(()=>window.track.readyState),'ended')
    console.log('Chrome phone viewport, simulated providers',JSON.stringify(result))
  }finally{
    if(page && page.url().startsWith(root)){await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()}).catch(()=>{});await page.close().catch(()=>{})}
    if(browser)await browser.close()
    vite.kill()
  }
})().catch(e=>{console.error(e);process.exitCode=1})


