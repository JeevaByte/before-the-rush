const form=document.querySelector('form'),message=document.querySelector('#status'),cards=document.querySelector('article'),note=document.querySelector('#note'),save=document.querySelector('#save')
const pct=x=>(100*x).toFixed(2)+'%'
let job,latest
function clear(){
 job?.terminate()
 cards.replaceChildren()
 note.hidden=true
 save.disabled=true
 message.textContent='Settings changed. Compare again to update the results.'
}
function show(plans){
 latest=plans
 const {families}=plans[0].scenario
 message.textContent=families+' families · '+plans[0].p.total+' volunteers · Same team in both plans'
 for(const {scenario:s,report:r,p} of plans){
 const card=document.createElement('section')
 const best=r.bestTestedPassing
 const team=r.minimum?best.staff.join(' + ')+' = '+r.minimum:r.decision==='inconclusive'?'Inconclusive':'None within limits'
 card.innerHTML='<small>'+s.cutoff+' MIN INTAKE</small><h2>'+(s.cutoff===s.minutes?'Until closing':'Earlier cutoff')+'</h2><strong>'+pct(p.mean)+'</strong>of families wait under 15 minutes<meter aria-label="Family share" min="0" max="1" value="'+p.mean+'"></meter><dl>'+[['95% bounds',pct(p.low)+' – '+pct(p.high)],['Mean queue time',p.meanWait.toFixed(1)+' min'],['Sessions meeting 90% target',pct(p.sessionHitRate)],['Finishes over 15 min late',pct(p.lateOver15)],['Average overrun',p.meanMinutesPastClose.toFixed(1)+' min'],['Minimum team for waiting',team]].map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl>'
 cards.append(card)
 }
 const delta=(key)=>{const n=(plans[1].p[key]-plans[0].p[key])*100;return Math.abs(n)<.005?'unchanged':Math.abs(n).toFixed(2)+' percentage points '+(n>0?'higher':'lower')}
 note.textContent='With earlier admission closing, the share of families waiting under 15 minutes is '+delta('mean')+'. The share of sessions ending over 15 minutes late is '+delta('lateOver15')+'.'
 note.hidden=false
 save.disabled=false
}
function simulate(){
 clear()
 if(!form.reportValidity()){message.textContent='Check the highlighted fields.';return}
 const d=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,Number(v)]))
 message.textContent='Comparing 15 staffing combinations across both shifts…'
 const url=URL.createObjectURL(new Blob([document.querySelector('#model').textContent],{type:'text/javascript'}))
 try{
 job=new Worker(url)
 job.onmessage=({data})=>{job.terminate();if(data.error)message.textContent=data.error;else show(data)}
 job.onerror=()=>{message.textContent='Simulation unavailable. Open in a browser with Web Workers enabled.'}
 job.postMessage(d)
 }catch{message.textContent='Web Workers unavailable. Try a current desktop browser.'}
 finally{URL.revokeObjectURL(url)}
}
form.oninput=clear
form.onreset=()=>setTimeout(simulate,0)
form.onsubmit=e=>{e.preventDefault();simulate()}
save.onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({source:'Synthetic simulation',plans:latest},null,2)],{type:'application/json'}))
 a.download='before-the-rush.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
simulate()
