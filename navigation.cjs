const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch()
try{
await Promise.all([375,1280].map(async width=>{
const p=await b.newPage({viewport:{width,height:800}})
p.on('pageerror',e=>console.error(e.message))
p.setDefaultTimeout(20000)
await p.goto('file://'+process.cwd()+'/dist/index.html')
await p.waitForSelector('#results')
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
await p.locator('#decision button').click()
await p.waitForSelector('#results')
const comparison=await p.innerText('#versus')
if(!comparison.includes('3 + 2')||!comparison.includes('2 + 3')||!comparison.includes('-18.90 min'))throw Error('Pinned comparison failed at '+width)
}))
}finally{await b.close()}
})()
