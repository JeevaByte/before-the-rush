const {chromium}=require('playwright');
(async()=>{
const assert=require('node:assert/strict')
const root=process.env.PUBLIC_URL || require('node:url').pathToFileURL(process.cwd()+'/dist/').href
for(const width of [375,1280]){
const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-zygote','--single-process']}:{} )
try{
const context=await b.newContext()
const errors=[]
async function page(path){
 const p=await context.newPage();await p.setViewportSize({width,height:812});await p.emulateMedia({reducedMotion:width===375?'reduce':'no-preference'})
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(20000)
 const response=await p.goto(new URL(path,root).href)
 if(root.startsWith('https:'))assert.equal(response.status(),200)
 return p
}
const home=await page(process.env.PUBLIC_URL?'./':'index.html')
await home.waitForSelector('#preview')
assert(await home.isHidden('#results'))
const colours=await home.locator('#tutorial-entry').evaluate(e=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor]);assert.notEqual(colours[0],colours[1])
await home.locator('[data-tutorial]').click();await home.locator('.btr-tut-dialog').waitFor();assert.match(await home.locator('.btr-tut-progress').innerText(),/Step 1 of 8/i)
assert.equal(await home.locator('.btr-tut-dialog').getAttribute('aria-modal'),'false')
for(const id of ['plan','team','team','results','results','brief','results']){
 await home.locator('.btr-tut-next').click();assert.equal(await home.evaluate(()=>location.hash),'#'+id);assert(await home.locator('#'+id).isVisible());assert(await home.locator('#'+id).evaluate(e=>e.classList.contains('btr-tut-target')))
}
// A real tab should remain operable, and Back should navigate to its step.
await home.locator('header nav a[href="#team"]').click();await home.waitForSelector('header nav a[href="#team"][aria-current="location"]');assert(await home.locator('.btr-tut').isVisible())
await home.locator('.btr-tut-back').click();assert.equal(await home.evaluate(()=>location.hash),'#brief');await home.locator('.btr-tut-next').click();await home.locator('.btr-tut-finish').click();assert(await home.locator('.btr-tut').isHidden());assert.equal(await home.locator('#families').inputValue(),'120');await home.locator('.brand').click();await home.waitForSelector('#home:not([hidden])')
await home.click('.primary')
await home.waitForSelector('#options button')
await home.locator('.planner-path-links a[href="#results"]').click();await home.waitForSelector('.planner-path-links a[href="#results"][aria-current="location"]');assert(await home.locator('#results').isVisible())
const sheet=()=>home.innerText('#sheet')
assert.deepEqual(await home.locator('[data-role=registration] .brief-ids li').allTextContents(),['V01','V03']);assert.deepEqual(await home.locator('[data-role=collection] .brief-ids li').allTextContents(),['V02','V05','V06','V04']);assert.equal(await home.locator('.brief-metric').count(),3)
assert.match(await sheet(),/18.0 volunteer-hours/)
await home.getByLabel('Available volunteer 1',{exact:true}).uncheck()
assert.match(await home.locator('[data-role=absent]').innerText(),/V01/);assert.doesNotMatch(await home.locator('.brief-role:not([data-role=absent])').allTextContents().then(x=>x.join(' ')),/V01/)
assert.match(await home.innerText('#status'),/No available trained split/)
assert(await home.isEnabled('#print'))
assert(await home.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
await home.close()
console.log(width,'coordinator passed')
const p=await page('lab.html')
await p.waitForSelector('#results')
assert.equal(await p.locator('#lab-path a').count(),7);await p.locator('#lab-path [data-tutorial]').click();await p.locator('.btr-tut-dialog').waitFor()
const inputs=await p.locator('#settings input').evaluateAll(els=>els.map(e=>e.value))
for(const id of ['settings','stress','results','playback','staff','baseline','method']){
 await p.locator('.btr-tut-next').click();assert(await p.locator('#'+id).isVisible());assert(await p.locator('#'+id).evaluate(e=>e.classList.contains('btr-tut-target')))
}
await p.locator('.btr-tut-back').click();assert(await p.locator('#baseline').evaluate(e=>e.classList.contains('btr-tut-target')))
await p.locator('.btr-tut-next').click();await p.locator('.btr-tut-finish').click();assert(await p.locator('.btr-tut').isHidden());assert.deepEqual(await p.locator('#settings input').evaluateAll(els=>els.map(e=>e.value)),inputs)
await p.locator('#lab-path a[href="#playback"]').click();assert.equal(await p.evaluate(()=>document.activeElement.id),'playback')
for(const id of ['settings','results','playback','staff','baseline','library','method']){
if(width<961)await p.click('#sections')
await p.click('nav a[href="#'+id+'"]')
if(!await p.evaluate(id=>document.activeElement.id===id && document.documentElement.scrollWidth<=innerWidth,id))throw Error(width+' failed at '+id)
}
for(let index=1;index<=4;index++){
await p.selectOption('#examples',{index})
await p.waitForSelector('#results')
if(!(await p.innerText('#status')).includes([0,45,100,90,100][index]+' families'))throw Error('Sample '+index)
}
await p.getByRole('button',{name:'Pin this shift & try suggested split'}).click()
await p.waitForSelector('#results')
const comparison=await p.innerText('#versus')
if(!comparison.includes('3 + 2')||!comparison.includes('2 + 3')||!comparison.includes('-18.90 min'))throw Error('Pinned comparison failed at '+width)
await p.click('#unpin')
await p.selectOption('#mission','even')
await p.click('#retry')
await p.waitForSelector('#scene')
assert.match(await p.innerText('#nowPlan'),/3 registration/)
await p.dragAndDrop('#regZone span','#colZone')
await p.waitForSelector('#past')
assert.match(await p.innerText('#goal'),/Both goals achieved/)
assert.match(await p.innerText('#nowPlan'),/2 registration . 4 collection/)
assert.equal(await p.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),width===375)
// Inside a single service interval only the walking pose can change.
const stationary=await p.evaluate(()=>{
 const canvas=document.createElement('canvas')
 canvas.width=1440;canvas.height=688
 function sample(t){
  hall(canvas,[[0,0,2,0,2,4,0]],[1,1],t)
  return canvas.toDataURL()
 }
 return sample(.05)===sample(.35)
})
assert.equal(stationary,width===375)
await p.click('#restart')
for(const id of ['#counts','#pastCounts'])assert.match(await p.innerText(id),/^0 arrived/)
await p.click('#play')
await p.waitForFunction(()=>Number(document.querySelector('#seek').value)>1)
await p.click('#play')
await p.click('#toReg')
await p.waitForSelector('#scene')
assert.match(await p.innerText('#nowPlan'),/3 registration/)
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
assert.deepEqual(errors,[])
await p.close()
console.log(width,'lab passed')
}finally{await b.close()}
}
})()
