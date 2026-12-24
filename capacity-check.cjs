// Browser acceptance check: larger roster, planner/worker handoff and max-size simulation.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
const root=process.env.PUBLIC_URL||pathToFileURL(process.cwd()+'/dist/').href
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-zygote','--single-process']}:{} )
try{
 for(const width of [375,1280]){
  const context=await browser.newContext({viewport:{width,height:812}}),errors=[]
  const p=await context.newPage();p.setDefaultTimeout(180000);p.on('pageerror',e=>errors.push(e.message))
  await p.goto(new URL(process.env.PUBLIC_URL?'./':'index.html',root).href)
  await p.locator('[data-new]').first().click()
  for(const [k,v] of [['families','45'],['minutes','120'],['rcap','5'],['ccap','10']])await p.locator('#'+k).fill(v)
  const rota='id,skill,available\n'+Array.from({length:15},(_,i)=>`V${i+1},both,yes`).join('\n')
  await p.locator('#csv').setInputFiles({name:'large-rota.csv',mimeType:'text/csv',buffer:Buffer.from(rota)})
  await p.waitForSelector('#options button')
  assert.match(await p.innerText('#count'),/15 available/)
  const largest=p.locator('#options button').filter({hasText:'5 registration / 10 collection'});await largest.click()
  assert.match(await p.innerText('#sheet'),/Desk limits: 5 registration, 10 collection/)
  assert.match(await p.locator('#lab').getAttribute('href'),/rcap=5&ccap=10/)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.locator('#lab').click();await p.waitForSelector('#results')
  for(const [k,v] of [['reg','5'],['col','10'],['rcap','5'],['ccap','10']])assert.equal(await p.locator(`[name="${k}"]`).inputValue(),v)
  assert.match(await p.innerText('#nowPlan'),/5 registration . 10 collection/)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.locator('#seek').fill('15');assert.match(await p.innerText('#counts'),/arrived/)
  // The complete maximum case is run once, on desktop. The same graphical code is exercised above at mobile width.
  if(width===1280){
   await p.locator('[name="families"]').fill('500');await p.locator('[name="minutes"]').fill('720')
   const start=Date.now();await p.locator('#settings button.primary').click();await p.waitForSelector('#results')
   const seconds=(Date.now()-start)/1000
   assert.match(await p.innerText('#status'),/500 families · 15 volunteers · 720 min shift/)
   assert.match(await p.innerText('#nowPlan'),/5 registration . 10 collection/)
   await p.locator('#seek').fill('360');assert.match(await p.innerText('#counts'),/arrived/)
   if(process.env.CAPACITY_SCREENSHOT)await p.locator('#scene').screenshot({path:process.env.CAPACITY_SCREENSHOT})
   console.log('Max scenario 500 families / 720 min / 15 staff in',seconds,'s (4000 trials per split, both cutoffs)')
  }
  assert.deepEqual(errors,[]);console.log(width,'expanded-capacity checks passed');await context.close()
 }
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
