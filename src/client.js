const $=id=>document.getElementById(id), form=$('settings'), field=k=>form.elements.namedItem(k)
const pct=x=>(Math.round(x*10000+1e-8)/100).toFixed(2)+'%', min=x=>x.toFixed(1)+' min'
const keys=[...new FormData(form).keys()]
const read=()=>Object.fromEntries(keys.map(k=>[k,['pattern','weights'].includes(k)?field(k).value:Number(field(k).value)]))
const message=(s,bad=false)=>{$('status').textContent=s;$('status').className=bad?'bad':''}
let job,plans,config,prior,proposed,animation,finish,t=0
const current=()=>plans[$('mode').selectedIndex]
function stop(){cancelAnimationFrame(animation);animation=null;$('play').textContent='Play'}
let topic
function explain(){
 $('answer').textContent=topic?(plans?'Model estimate · '+advice(current(),topic):'Run the comparison to see the estimate.'):''
}
for(const b of $('questions').querySelectorAll('button'))b.onclick=()=>{topic=b.dataset.topic;explain()}
function clear(){
 stop();job?.terminate();plans=null;explain();$('results').hidden=true;$('sharelink').hidden=true
 $('custom').hidden=field('pattern').value!=='custom'
 message('Settings changed. Compare shifts to refresh.')
}
function load(o){
 for(const k of keys)if(Object.hasOwn(o,k))field(k).value=o[k]
 clear()
}
function expand(open){
 form.classList.toggle('expanded',open)
 $('edit').setAttribute('aria-expanded',open)
 $('edit').textContent=open?'Hide settings':'Edit shift & stress tests'
}
$('edit').onclick=()=>expand(!form.classList.contains('expanded'))
function simulate(destination=null){
 pendingLink=destination
 clear()
 if(!form.checkValidity()){
  expand(true);const input=form.querySelector(':invalid')
  const fold=input.closest('details');if(fold)fold.open=true
  input.reportValidity();message('Review the highlighted setting.',true);return
 }
 config=read()
 message('Testing staffing options across 8,000 simulated shifts…')
 const url=URL.createObjectURL(new Blob([$('model').textContent],{type:'text/javascript'}))
 try{
  const w=job=new Worker(url)
  w.onmessage=({data})=>{
   w.terminate();if(w!==job)return
   if(data.error){expand(true);return message(data.error,true)}
   plans=data;render();if(matchMedia('(max-width:740px)').matches)expand(false)
   if(pendingLink){jump(pendingLink);pendingLink=null}
  }
  w.onerror=()=>message('Worker failed. Try opening in Chrome.',true)
  w.postMessage(config)
 }finally{URL.revokeObjectURL(url)}
}
function change(o){prior=read();$('undo').disabled=false;load(o);simulate()}
$('undo').onclick=()=>{load(prior);$('undo').disabled=true;simulate()}
form.oninput=clear
form.onreset=()=>setTimeout(()=>{$('undo').disabled=true;$('mode').selectedIndex=0;simulate()},0)
form.onsubmit=e=>{e.preventDefault();simulate()}
const table=(h,rows)=>'<table><thead><tr>'+h.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
function render(){
 stop()
 const {scenario:s,p,best,report:r,trace}=current()
 $('results').hidden=false
 message(s.families+' families · '+p.total+' volunteers · '+s.minutes+' min shift · '+s.cutoff+' min intake')
 explain()
 const late=p.lateOver15<=config.risk/100
 const hit=p.status==='meets'
 const metrics=[
  ['Under 15 minutes',pct(p.mean),hit?'90% target met':p.status==='misses'?'Below 90% target':'Target uncertain',hit],
  ['Average wait',min(p.meanWait),'Both queues combined',null],
  ['Over 15 min late',pct(p.lateOver15),(late?'Within ':'Above ')+config.risk+'% limit',late]]
 $('kpis').innerHTML=metrics.map(([title,value,note,ok])=>'<div class="'+(ok===null?'':ok?'good':'warn')+'"><b>'+title+'</b><strong>'+value+'</strong><span>'+note+'</span></div>').join('')
 $('verdict').textContent=hit?(late?'Both planning targets met':'Waiting target met, late finishes above limit'):p.status==='misses'?'Waiting target missed':'Waiting target uncertain'
 const alternative=best.mean>p.mean+.00005
 $('reason').textContent=alternative?'Try '+best.staff[0]+' at registration and '+best.staff[1]+' at collection with the same team. Estimated share under 15 minutes rises to '+pct(best.mean)+'.':!hit&&r.minimum?'Test a team of '+r.minimum+' volunteers for the waiting target.':!late?'Compare an earlier intake cutoff and check its effect on waiting.':'This split gives the highest estimated share under 15 minutes for this team size.'
 showBaseline()
 quick.hidden=!alternative
 impact.hidden=!pinned
 if(pinned){
  const saved=pinned.p.meanWait-p.meanWait
  impact.textContent='Compared with pinned shift · '+pinned.p.staff.join(' + ')+' → '+p.staff.join(' + ')+' volunteers · '+(Math.abs(saved)<.05?'No material change in average wait':min(Math.abs(saved))+(saved>0?' less':' more')+' average wait')+'.'
 }
 const names=['Registration','Collection']
 $('stations').innerHTML=names.map((name,i)=>'<div><b>'+name+'</b><p>'+min(p.stationWait[i])+' waiting</p>'+pct(p.utilisation[i])+' busy<meter aria-label="'+name+' busy" min="0" max="1" value="'+p.utilisation[i]+'"></meter></div>').join('')
 const slow=Number(p.stationWait[1]>p.stationWait[0])
 $('bottleneck').textContent=(Math.abs(p.stationWait[0]-p.stationWait[1])<.05?'The two waits are similar.':names[slow]+' has the longer queue wait.')+' '+(best.mean>p.mean+.00005?'Reassigning the team could raise the share under 15 minutes by '+((best.mean-p.mean)*100).toFixed(2)+' percentage points.':'No other split with this team size materially improves the share under 15 minutes.')
 const row=(name,x)=>[name,x.staff.join(' + '),pct(x.mean),min(x.meanWait),pct(x.low)+' – '+pct(x.high),pct(x.lateOver15)]
 const closing=current().closing
 $('closing').textContent=closing.staff?'At minimum staffing, the lowest observed late risk among passing splits is '+pct(closing.observedRisk)+' with '+closing.staff.join(' + ')+'. Against your '+config.risk+'% limit, '+closing.decision+'.':'Late risk check unavailable until a minimum team is established.'
 $('plans').innerHTML=table(['Plan','Split','Under 15','Avg wait','95% bounds','Late >15'],[row('Current',p),row('Best same team',best),r.minimum?row('Minimum',r.bestTestedPassing):['Minimum','—',r.decision,'—','—','—']])
 const evidence=staffingImpact(current(),config.risk)
 const note=document.createElement('p')
 const hours=evidence.familyHoursSavedPerShift
 note.textContent=evidence.summary+(Math.abs(hours)<.05?'':' Across '+s.families+' families, that is '+Math.abs(hours).toFixed(1)+(hours>0?' fewer':' more')+' total hours waiting per shift.')
 $('plans').append(note)
 $('apply').disabled=best.staff[0]===p.staff[0]
 $('apply').textContent=$('apply').disabled?'Best split already selected':'Apply '+best.staff.join(' + ')+' volunteers'
 const [a,b]=plans.map(v=>v.p)
 $('comparison').innerHTML=table(['Metric','Until close',config.early+' min earlier'],[['Under 15 min',pct(a.mean),pct(b.mean)],['Sessions meeting 90%',pct(a.sessionHitRate),pct(b.sessionHitRate)],['Over 15 min late',pct(a.lateOver15),pct(b.lateOver15)],['Average overrun',min(a.meanMinutesPastClose),min(b.meanMinutesPastClose)],['Minimum team',...plans.map(v=>v.report.minimum??v.report.decision)]])
 const shift=x=>Math.abs(x)<.00005?'unchanged':pct(Math.abs(x)).slice(0,-1)+' percentage points '+(x>0?'higher':'lower')
 $('insight').textContent='With an earlier intake cutoff, the share waiting under 15 minutes is '+shift(b.mean-a.mean)+'. The risk of finishing over 15 minutes late is '+shift(b.lateOver15-a.lateOver15)+'.'
 $('report').textContent='Synthetic data · '+s.families+' families · '+s.minutes+' minutes · Selected intake '+s.cutoff+' min · '+s.pattern+' arrivals · Times in minutes (fastest, typical, slowest) '+s.times.map(v=>v.join('/')).join(' and ')+' · 4,000 trials per plan.'
 finish=Math.max(s.minutes,...trace.map(x=>x[5]))
 $('seek').max=finish
 const bars=Array.from({length:24},(_,i)=>{
  const time=finish*(i+.5)/24
  return {time,n:trace.filter(([a,b,c,,d])=>a<=time&&time<b||c<=time&&time<d).length}
 })
 const high=bars.reduce((a,b)=>b.n>a.n?b:a)
 $('axis').replaceChildren(...[0,.25,.5,.75,1].map(x=>{const label=document.createElement('span');label.textContent=Math.round(x*finish)+' min';return label}))
 $('chart').replaceChildren()
 for(const {time,n} of bars){
  const el=document.createElement('button')
  el.style.height=(100*n/Math.max(1,high.n))+'%'
  el.title='Minute '+Math.round(time)+' · '+n+' waiting'
  el.setAttribute('aria-label',el.title);el.onclick=()=>{stop();draw(time)}
  $('chart').append(el)
 }
 $('peak').textContent='Highest sample · '+high.n+' waiting at minute '+Math.round(high.time)+'. Select a bar to replay that moment.'
 draw(high.time)
}
$('mode').onchange=render
$('apply').onclick=()=>{const [reg,col]=current().best.staff;change({reg,col})}
const ctx=$('scene').getContext('2d')
function draw(time){
 t=Math.min(time,finish);$('seek').value=t
 const idx=Math.min(23,Math.floor(t*24/finish))
 const active=$('chart').children[idx]
 if(active&&!active.classList.contains('active')){
  $('chart').querySelector('.active')?.classList.remove('active')
  active.classList.add('active')
 }
 const {trace,p}=current()
 ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,720,216)
 const waiting=[0,0],done=trace.filter(x=>x[5]<=t).length
 function dot(x,y,color){ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}
 function text(s,x,y){ctx.fillStyle='#153641';ctx.font='600 14px system-ui';ctx.fillText(s,x,y)}
 for(let i=0;i<2;i++){
  const x=20+i*310
  text(i?'02   Collection':'01   Registration',x,27)
  for(let k=0;k<p.staff[i];k++){
   ctx.fillStyle='#d3e3df';ctx.fillRect(x+203,43+28*k,56,23);text(k+1,x+210,60+28*k)
  }
  for(const j of trace){
   const [from,begin,until,slot]=i?[j[2],j[4],j[5],j[6]]:j
   if(t<from||t>=until)continue
   if(t<begin){
    const n=waiting[i]++
    if(n<96)dot(x+175-(n%12)*15,53+Math.floor(n/12)*16,'#da7925')
   }else dot(x+241,55+28*slot,'#008373')
  }
  text(waiting[i]+' waiting'+(waiting[i]>96?' (96 shown)':''),x,201)
  text('→',x+273,112)
 }
 text('Served',644,91);text(done,658,117)
 $('clock').textContent='Min '+Math.floor(t)+' / '+Math.ceil(finish)
 $('counts').textContent=waiting[0]+' in registration queue · '+waiting[1]+' in collection queue · '+done+' served. Orange waits, green receives service. 1× plays one minute per second.'
}
$('play').onclick=()=>{
 if(animation)return stop()
 if(t>=finish)t=0
 let last=performance.now()
 function frame(now){draw(t+(now-last)*parseInt($('speed').value)/1000);last=now;if(t>=finish)stop();else animation=requestAnimationFrame(frame)}
 $('play').textContent='Pause';animation=requestAnimationFrame(frame)
}
$('restart').onclick=()=>{stop();draw(0)}
$('seek').oninput=e=>{stop();draw(+e.target.value)}
function split(n,d){
 const reg=Math.max(1,n-d.ccap,Math.min(n-1,d.rcap,d.reg))
 return {reg,col:n-reg}
}
for(const [name,fn] of [
 ['Two absent',d=>d.reg+d.col<4?null:split(d.reg+d.col-2,d)],
 ['Demand +30%',d=>({families:Math.ceil(d.families*1.3)})],
 ['One fewer pickup desk',d=>d.ccap<2?null:{ccap:d.ccap-1,col:Math.min(d.col,d.ccap-1)}],
 ['Registration +25%',d=>Object.fromEntries([0,1,2].map(i=>['r'+i,Math.round(d['r'+i]*12.5)/10]))],
 ['Open 30 min later',d=>({minutes:d.minutes-30})],
 ['Cut off 15 min earlier',d=>({early:d.early+15})]
]){
 const b=document.createElement('button');b.textContent=name
 b.onclick=()=>{const patch=fn(read());if(!patch){message('This stress test would leave a station without cover.',true);return}if(patch.early)$('mode').selectedIndex=1;change(patch)}
 $('stress').append(b)
}
$('csv').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 if(f.size>2048)return message('CSV must be under 2 KB.',true)
 const raw=(await f.text()).trim()
 if(!/^\d+(\s*,\s*\d+){1,23}$/.test(raw))return message('Use a row of 2–24 comma-separated counts.',true)
 const total=raw.split(',').reduce((s,x)=>s+Number(x),0)
 if(total<1||total>250)return message('CSV total must be 1–250 families.',true)
 change({weights:raw.split(',').map(Number).join(','),families:total,pattern:'custom'})
}
$('prompt').oninput=()=>{$('accept').hidden=true;$('suggestion').textContent=''}
$('cloud').hidden=location.origin!=='http://127.0.0.1:8047'
$('optin').onchange=$('prompt').oninput
$('parse').onclick=async()=>{
 const text=$('prompt').value.toLowerCase()
 const num=re=>Number(text.match(re)?.[1])
 let n=num(/(\d+)\s*(?:families|visitors|households)/),v=num(/(\d+)\s*(?:volunteers|staff|people)/),h=num(/(\d+(?:\.\d+)?)\s*hours?/)
 let pattern=[['early',/opening rush|early rush/],['middle',/mid.shift peak/],['late',/late rush|last.minute rush/],['double',/two peaks/],['even',/even throughout/]].find(([,re])=>re.test(text))?.[0]
 let source='Local rules. '
 $('accept').hidden=true
 if(!$('cloud').hidden&&$('optin').checked){
  $('parse').disabled=true
  $('suggestion').textContent='Checking counts…'
  try{
   const response=await fetch('/api/plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text}),signal:AbortSignal.timeout(9500)})
   if(!response.ok)throw Error()
   const data=await response.json()
   n=data.families;v=data.volunteers;h=data.minutes/60;pattern=data.pattern??pattern
   source='Bedrock draft. '
  }catch{source='Bedrock unavailable. Using local rules. '}
  finally{$('parse').disabled=false}
  if(text!==$('prompt').value.toLowerCase()||!$('optin').checked)return
 }
 const d=read();proposed={}
 if(pattern)proposed.pattern=pattern
 if(n)proposed.families=n
 if(v)Object.assign(proposed,split(v,d))
 if(h)proposed.minutes=Math.round(h*60)
 const ok=(!n||n<=250)&&(!h||(h>=.5&&h<=8))&&Object.keys(proposed).length>0&&(!v||(v>=2&&v<=d.rcap+d.ccap))
 $('accept').hidden=!ok
 $('suggestion').textContent=ok?source+Object.entries(proposed).map(([k,v])=>({reg:'Registration',col:'Collection',minutes:'Minutes',pattern:'Arrivals',families:'Families'}[k]+' '+v)).join(' · ')+'. Check this split and the assumed times. Other settings stay unchanged.':'Use numeric counts and a team that fits the desks.'
}
$('accept').onclick=()=>{change(proposed);$('accept').hidden=true}
const key='rush-saved-v1'
function library(){
 try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}
}
function store(items){
 try{localStorage.setItem(key,JSON.stringify(items));list();$('storage').textContent='Saved on this device.'}catch{$('storage').textContent='Browser storage unavailable.'}
}
function list(){
 $('saved').replaceChildren()
 library().forEach(({name,d},i)=>{
 const b=document.createElement('button'),del=document.createElement('button')
 b.textContent=name;b.onclick=()=>change(d)
 del.textContent='×';del.setAttribute('aria-label','Delete '+name);del.onclick=()=>{if(confirm('Remove this saved shift?'))store(library().filter((_,j)=>i!==j))}
 $('saved').append(b,del)
 })
}
$('save').onclick=()=>{
 if(!plans)return $('storage').textContent='Run a valid comparison first.'
 store([...library(),{name:$('label').value.trim()||'Shift '+(library().length+1),d:config}])
}
$('share').onclick=async()=>{
 const link=$('sharelink')
 link.value=(location.protocol==='file:'?'':location.href.split('#')[0])+'#'+new URLSearchParams({...config,weights:config.pattern==='custom'?config.weights:'30,50,25,15'})
 link.hidden=false;link.select()
 try{await navigator.clipboard.writeText(link.value)}catch{}
 message('Share only with people who can access this site. Local copies need the same app and settings fragment.')
}
$('download').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({source:'Simulation',config,plans,staffingImpact:staffingImpact(current(),config.risk),selectedCutoff:current().scenario.cutoff,briefing:briefing(),pinned:pinned?{scenario:pinned.scenario,p:pinned.p}:null},null,2)],{type:'application/json'}))
 a.download='before-the-rush.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$('print').onclick=()=>window.print()
function openLink(){
 const params=new URLSearchParams(location.hash.slice(1))
 if(params.has('families')&&location.hash.length<2048)load(Object.fromEntries(params))
 simulate()
}

window.onhashchange=()=>{if(location.hash.includes('families='))openLink()}

let pinned
function showBaseline(){
 const panel=$('versus')
 panel.replaceChildren()
 $('unpin').hidden=!pinned
 $('pin').textContent=pinned?'Replace pinned shift':'Pin current shift'
 if(!pinned){
  $('reference').textContent='Pin a result, then change the settings or load a saved shift to see the difference.'
  return
 }
 const a=pinned.p,b=current().p,s=pinned.scenario
 $('reference').textContent='Pinned for this tab · '+s.families+' families · '+s.minutes+' min shift · '+s.cutoff+' min intake · '+s.pattern+' arrivals. Changes are current minus pinned.'
 const delta=(x,unit)=>Math.abs(x)<.005?'—':(x>0?'+':'')+x.toFixed(2)+unit
 panel.innerHTML=table(['Metric','Pinned','Current','Change'],[
  ['Registration + collection',a.staff.join(' + '),b.staff.join(' + '),delta(b.total-a.total,' staff')],
  ['Under 15 min',pct(a.mean),pct(b.mean),delta((b.mean-a.mean)*100,' pp')],
  ['Mean wait',min(a.meanWait),min(b.meanWait),delta(b.meanWait-a.meanWait,' min')],
  ['Over 15 min late',pct(a.lateOver15),pct(b.lateOver15),delta((b.lateOver15-a.lateOver15)*100,' pp')],
  ['Mean overrun',min(a.meanMinutesPastClose),min(b.meanMinutesPastClose),delta(b.meanMinutesPastClose-a.meanMinutesPastClose,' min')]
 ])
 const note=document.createElement('p')
 note.className='fine'
 note.textContent='pp = percentage points. Differences are simulated estimates.'
 panel.append(note)
}
$('pin').onclick=()=>{pinned=current();showBaseline()}
$('unpin').onclick=()=>{pinned=null;showBaseline()}

let pendingLink
list();openLink()

const menu=$('sections'), navigation=$('navigation')
function toggleMenu(open){menu.setAttribute('aria-expanded',String(open))}
menu.onclick=()=>toggleMenu(menu.getAttribute('aria-expanded')!=='true')
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){toggleMenu(false);menu.focus()}
})
for(const type of ['click','focusin'])document.addEventListener(type,e=>{
 if(!navigation.contains(e.target)&&!menu.contains(e.target))toggleMenu(false)
})
function jump(link){
 const target=$(link.hash.slice(1))
 if(target===form||target===$('library'))expand(true)
 if(target.tagName==='DETAILS')target.open=true
 for(const a of navigation.querySelectorAll('a'))a.removeAttribute('aria-current')
 link.setAttribute('aria-current','location')
 target.tabIndex=-1
 target.focus({preventScroll:true})
 target.scrollIntoView({block:'start'})
}
navigation.onclick=e=>{
 const link=e.target.closest('a')
 if(!link||e.ctrlKey||e.metaKey||e.shiftKey)return
 e.preventDefault()
 toggleMenu(false)
 pendingLink=null
 if($('results').hidden&&$('results').contains($(link.hash.slice(1)))){
  simulate(link)
 }else jump(link)
}
$('examples').onchange=e=>{
 const sample=[null,[45,120,1,2,'even'],[100,180,2,3,'early'],[90,150,2,3,'late'],[100,180,3,2,'even']][e.target.selectedIndex]
 if(!sample)return
 const [families,minutes,reg,col,pattern]=sample
 $('mode').selectedIndex=0
 e.target.selectedIndex=0
 const defaults=Object.fromEntries(keys.map(k=>[k,field(k).defaultValue]))
 change({...defaults,families,minutes,reg,col,pattern})
}

$('examples').add(new Option('Collection bottleneck · 100 families'))
const quick=document.createElement('button')
quick.type='button'
quick.className='primary'
quick.textContent='Pin this shift & try suggested split'
quick.onclick=()=>{
 if(pinned&&pinned!==current()&&!confirm('Replace your pinned comparison with this shift?'))return
 pinned=current()
 $('apply').click()
}
const impact=document.createElement('p')
impact.setAttribute('role','status')
$('reason').after(quick,impact)

const cover=document.createElement('div')
cover.innerHTML='<h3>If volunteers cancel</h3><p>Each row shows the split with the highest estimated share under 15 minutes within your desk limits. Check the rota, available space and training before moving anyone.</p><div class="scroll"></div>'
$('apply').after(cover)
function coverOptions(){
 const {report,p}=current()
 return [1,2].map(absent=>report.results.filter(x=>x.total===p.total-absent)
  .sort((a,b)=>b.mean-a.mean||a.lateOver15-b.lateOver15||a.meanWait-b.meanWait)[0])
}
function renderCover(){
 cover.querySelector('.scroll').innerHTML=table(['Absent','Reg + collection','Under 15','Late >15'],coverOptions().map((x,i)=>
  x?[i+1,x.staff.join(' + '),pct(x.mean),pct(x.lateOver15)]:[i+1,'Cannot cover both stations','—','—']))
}
function briefing(){
 const {p,scenario:s}=current()
 return [
  'Before the Rush | Volunteer briefing',
  'Simulation only. Confirm timings, role training, space and rota before opening.',
  $('report').textContent,
  'Registration: '+p.staff[0]+' of '+s.caps[0]+' desks. Collection: '+p.staff[1]+' of '+s.caps[1]+' desks.',
  'Wait under 15 minutes: '+pct(p.mean)+' (target 90%). Average wait: '+min(p.meanWait)+'.',
  'Finishing over 15 minutes late: '+pct(p.lateOver15)+' (limit '+config.risk+'%).',
  staffingImpact(current(),config.risk).summary,
  $('verdict').textContent,$('reason').textContent,$('bottleneck').textContent,
  ...(pinned?['Pinned comparison', $('reference').textContent,$('versus').innerText]:[]),
  'Cover options ranked by share under 15 minutes',
  ...coverOptions().map((x,i)=>(i+1)+' absent: '+(x?x.staff[0]+' registration, '+x.staff[1]+' collection. Under 15 minutes: '+pct(x.mean)+'. Late >15 minutes: '+pct(x.lateOver15)+'.':'Cannot cover both stations. Review with the coordinator.')),
  'Earlier intake assumes everyone can still attend. Check access before changing hours.'
 ].join('\n')
}
const briefButton=document.createElement('button')
briefButton.textContent='Download shift brief'
briefButton.onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([briefing()],{type:'text/plain;charset=utf-8'}))
 a.download='shift-brief.txt'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$('actions').prepend(briefButton)

