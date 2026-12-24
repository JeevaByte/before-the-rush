'use strict'
const workerURL=URL.createObjectURL(new Blob([document.getElementById('engine').textContent],{type:'text/javascript'}))
const $=id=>document.getElementById(id)
const fields=['title','day','start','minutes','families','pattern','rcap','ccap']
const skills=['registration','collection','both']
const validID=/^[A-Za-z0-9_-]{1,20}$/
const key='rush-coordinator-v1'
const pct=n=>(Math.round(n*10000+1e-8)/100).toFixed(2)+'%'
function create(sample=false){
 return {title:sample?'Saturday pantry · Sample':'New shift',day:'',start:'10:00',minutes:180,families:120,pattern:'even',rcap:3,ccap:5,
 team:sample?['registration','collection','both','both','collection','collection','registration','both'].map((skill,i)=>({id:'V0'+(i+1),skill,available:i<6})):[]}
}
let shifts=[create(true)],index=0,shift,worker,previous,report
try{const stored=JSON.parse(localStorage.getItem(key));if(stored?.shifts?.[stored.index])({shifts,index}=stored)}catch{}
function save(){
 $('saved').replaceChildren(...shifts.map((s,i)=>new Option((i+1)+' · '+s.title,i,false,i===index)))
 try{localStorage.setItem(key,JSON.stringify({index,shifts}));$('storage').textContent='Saved on this device'}
 catch{$('storage').textContent='Storage unavailable. Changes are temporary.'}
}
function openShift(){
 shift=shifts[index]
 shift.rcap??=3;shift.ccap??=5
 for(const k of fields)$(k).value=shift[k]
 roster()
 refresh()
}
function route(){
 const dest=['#plan','#team','#results','#brief'].includes(location.hash)?location.hash.slice(1):'home'
 $('home').hidden=dest!=='home'
 $('work').hidden=dest==='home'
 for(const a of document.querySelectorAll('header nav a,.planner-path-links a')){if(a.getAttribute('href')==='#'+dest)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')}
 if(dest!=='home'&&!shift)openShift()
 if(['team','results','brief'].includes(dest))$(dest).scrollIntoView()
 else scrollTo(0,0)
}
window.onhashchange=route
document.addEventListener('btr:tutorial-navigate',e=>{
 const dest=e.detail
 if(!['home','plan','team','results','brief'].includes(dest))return
 if(location.hash!=='#'+dest)history.replaceState(null,'','#'+dest)
 route()
 // The guide reveals the current shift; it does not create or replace a rota.
 if(dest==='plan')$('plan').scrollIntoView({block:'start'})
})
hall($('preview'),Array.from({length:14},(_,i)=>i<4?[0,1,2,0,3,6,i]:i<6?[0,2,7,i-4,8,10,0]:[0,6,8,0,9,12,0]),[2,4],4)
for(const btn of document.querySelectorAll('[data-new]'))btn.onclick=()=>{
 index=shifts.push(create())-1
 openShift();location.hash='plan';scrollTo(0,0);$('title').select()
}
$('saved').onchange=e=>{index=Number(e.target.value);openShift()}
for(const k of fields)$(k).oninput=()=>{shift[k]=$(k).value;refresh()}
function roster(){
 $('error').textContent=''
 $('rows').replaceChildren()
 if(!shift.team.length)$('rows').textContent='Add a volunteer or import a rota to begin.'
 $('add').disabled=shift.team.length>=50
 shift.team.forEach((v,i)=>{
  const row=document.createElement('div')
  row.className='row'
  row.innerHTML='<input maxlength="20" placeholder="Volunteer ID"><select><option value="registration">Registration</option><option value="collection">Collection</option><option value="both">Both roles</option></select><label><input type="checkbox"> Available</label><button>Remove</button>'
  const [id,skill,label,remove]=row.children
  const box=label.firstElementChild
  id.value=v.id;skill.value=v.skill;box.checked=v.available
  for(const [el,text] of [[id,'Volunteer ID'],[skill,'Training'],[box,'Available volunteer'],[remove,'Remove volunteer']])el.setAttribute('aria-label',text+' '+(i+1))
  id.oninput=()=>{v.id=id.value.trim();refresh()}
  skill.onchange=()=>{v.skill=skill.value;refresh()}
  box.onchange=()=>{v.available=box.checked;refresh()}
  remove.onclick=()=>{shift.team.splice(i,1);roster();refresh()}
  $('rows').append(row)
 })
}
$('add').onclick=()=>{
 let n=1
 while(shift.team.some(v=>v.id.toUpperCase()==='V'+n))n++
 shift.team.push({id:'V'+n,skill:'registration',available:true})
 roster();refresh();$('rows').lastChild.firstChild.select()
}
$('upload').onclick=()=>$('csv').click()
$('csv').onchange=async e=>{
 const file=e.target.files[0],target=shift
 e.target.value=''
 if(!file)return
 try{
  if(file.size>8192)throw Error('Use a CSV smaller than 8 KB.')
  const lines=(await file.text()).trim().split(/\r?\n/)
  if(lines.shift().trim().toLowerCase()!=='id,skill,available'||!lines.length||lines.length>50)throw Error('Use the sample header and 1–50 volunteer rows.')
  const seen=new Set()
  const team=lines.map((line,i)=>{
   const [id,skill,a,...extra]=line.split(',').map(x=>x.trim())
   if(extra.length||!validID.test(id)||seen.has(id.toUpperCase())||!skills.includes(skill)||!['yes','no'].includes(a))throw Error('Check the ID, skill and availability on line '+(i+2)+'. IDs must be unique.')
   seen.add(id.toUpperCase());return {id,skill,available:a==='yes'}
  })
  if(target!==shift||shift.team.length&&!confirm('Replace this roster with '+team.length+' volunteers?'))return
  shift.team=team;roster();refresh()
 }catch(err){$('error').textContent=err.message}
}
// Assign specialists first so a flexible volunteer can cover either shortfall.
function assign(team,[r,c]){
 const at=k=>team.filter(v=>v.skill===k)
 const flex=at('both')
 const fill=(role,n)=>{
  const list=at(role).slice(0,n)
  return list.concat(flex.splice(0,n-list.length))
 }
 const reg=fill('registration',r),col=fill('collection',c)
 if(reg.length===r&&col.length===c)return {reg,col,reserve:team.filter(v=>!reg.includes(v)&&!col.includes(v))}
}
function refresh(){
 save()
 const team=shift.team.filter(v=>v.available)
 $('heading').textContent=shift.title
 $('count').textContent=team.length+' available · '+(shift.team.length-team.length)+' absent'
 $('options').replaceChildren()
 $('sheet').textContent=''
 $('summary').textContent='Awaiting a valid staffing plan'
 $('lab').hidden=true;$('print').disabled=true
 const status=s=>$('status').textContent=s
 const ids=shift.team.map(v=>v.id.toUpperCase())
 if(!shift.title.trim()||fields.some(k=>!$(k).checkValidity()))return status('Check the shift name, start time, length, family count and available desks.')
 if(ids.some(id=>!validID.test(id))||new Set(ids).size!==ids.length)return status('Use unique volunteer IDs with letters, numbers, hyphens or underscores.')
 if(team.length<2||!assign(team,[1,1]))return status('Each station needs a different trained volunteer. Check availability and training.')
 const input={families:+shift.families,minutes:+shift.minutes,pattern:shift.pattern,rcap:+shift.rcap,ccap:+shift.ccap,early:15,reg:1,col:1,r0:1,r1:2,r2:4,c0:2,c1:4,c2:7}
 const signature=JSON.stringify(input)
 if(signature!==previous){
  worker?.terminate();report=null;previous=signature
  worker=new Worker(workerURL)
  worker.onmessage=e=>{
   if(e.target!==worker)return
   worker.terminate()
   if(e.data.error){previous=null;status(e.data.error);return}
   report=e.data[0].report.results;refresh()
  }
  worker.onerror=()=>{previous=null;status('Could not run the model. Serve this page over HTTP and try again.')}
  worker.postMessage(input)
 }
 if(!report)return status('Testing the available staffing options…'+(+shift.families>250||+shift.rcap*+shift.ccap>15?' Larger shifts can take longer on this device.':''))
 const all=report.filter(p=>assign(team,p.staff))
 const size=Math.max(...all.map(p=>p.total))
 const choices=all.filter(p=>p.total===size).sort((a,b)=>b.mean-a.mean||a.lateOver15-b.lateOver15)
 const {plan}=dualPlan(all,.1)
 if(plan&&!choices.includes(plan))choices.unshift(plan)
 if(plan)choices.sort((a,b)=>Number(b===plan)-Number(a===plan))
 const outside=dualPlan(report,.1).plan
 status(plan?'Recommended split meets both targets with the fewest passing volunteers on this rota.':
  outside?'No available trained split passes both checks. Check cover for '+outside.staff[0]+' registration and '+outside.staff[1]+' collection volunteers.':
  'No tested split passes both checks. Review demand or shift length.')
 for(const [i,p] of choices.entries()){
  const button=document.createElement('button')
  button.textContent=(p===plan?'Recommended · ':'')+p.staff[0]+' registration / '+p.staff[1]+' collection · '+pct(p.mean)+' under 15 min · '+pct(p.lateOver15)+' over 15 min late'
  button.onclick=()=>{
   for(const b of $('options').children)b.setAttribute('aria-pressed',String(b===button))
   brief(p,assign(team,p.staff),all)
  }
  $('options').append(button)
 }
 $('options').firstChild.click()
}
function brief(p,allocation,all){
 const names=group=>group.map(v=>v.id).join(', ')||'None'
 const [h,m]=shift.start.split(':').map(Number)
 const end=h*60+m+Number(shift.minutes)
 const close=String(Math.floor(end/60)%24).padStart(2,'0')+':'+String(end%60).padStart(2,'0')+(end>=1440?' next day':'')
 $('summary').textContent=shift.title+' · '+(shift.day||'Undated')+' · '+shift.start+'–'+close
 $('sheet').textContent=[
 shift.families+' families · '+$('pattern').selectedOptions[0].text+' arrivals',
 'Registration — '+names(allocation.reg),'Collection — '+names(allocation.col),'Reserve — '+names(allocation.reserve),
 'Absent — '+names(shift.team.filter(v=>!v.available)),'',
 'Simulation · '+pct(p.mean)+' wait under 15 minutes. Average wait '+p.meanWait.toFixed(1)+' minutes. '+pct(p.lateOver15)+' of shifts finish over 15 minutes late.',
 planText(all,.1,+shift.minutes,p),
 p.status==='uncertain'?'Waiting target uncertain.':p.status==='misses'?'Below the 90% waiting target. Review capacity before opening.':'Average waiting target met.',
 p.lateOver15>.1?'Late finishes exceed 10%. Arrange closing cover.':'Late finishes within the 10% limit.',
 'Desk limits: '+shift.rcap+' registration, '+shift.ccap+' collection. Assumes empty queues at opening and full-shift cover. Confirm the rota and check for early arrivals before opening.'
 ].join('\n')
 $('print').disabled=false
 $('lab').hidden=false
 $('lab').href='lab.html#'+new URLSearchParams({families:shift.families,minutes:shift.minutes,pattern:shift.pattern,reg:p.staff[0],col:p.staff[1],rcap:shift.rcap,ccap:shift.ccap})
}
$('print').onclick=()=>window.print()
route()
