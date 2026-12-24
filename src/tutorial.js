;(function(){
'use strict'
// Guided tutorial: a nonmodal panel which follows existing page sections.
// It navigates only; the tour never changes shift input values or staffing.
const KEY='rush-tutorial-v1'
const isLab=!!document.getElementById('model')
const entry=document.getElementById('tutorial-entry')
const entries=[entry,...document.querySelectorAll('[data-tutorial]')].filter(Boolean)
if(!entry)return
const HOME=[
{t:'Welcome',h:'<p>Before the Rush helps you plan a food bank shift before the queue forms. Everything runs in your browser: shifts stay on this device and every number comes from a simulation, not real client data.</p><p>This tour takes about two minutes. Close it any time with the × button or the Esc key, and reopen it from <strong>How to use</strong>.</p>'},
{t:'Load a sample shift',h:'<p>On the home screen, <strong>Explore a sample shift →</strong> opens the Saturday pantry example: 120 families in 3 hours with 6 available volunteers. <strong>Start fresh</strong> creates an empty shift instead.</p><p>The example receipt card also has a <strong>Replay this shift →</strong> link that opens the simulation lab with that shift pre-loaded.</p><p>In Shift planner, set the number of families, shift length and available registration/collection desks to match the venue. You are now at the shift planner. The guide follows each section, but never changes your settings. You can click the page while the guide is open.</p>'},
{t:'Build the rota',h:'<p>In the <strong>Volunteers</strong> section:</p><ul><li><strong>+ Volunteer</strong> adds a row: a Volunteer ID, a station and an Available checkbox.</li><li>The station select offers <strong>Registration</strong>, <strong>Collection</strong> or <strong>Both roles</strong> for cross-trained volunteers.</li><li><strong>Import CSV</strong> loads a whole rota at once. Use anonymous IDs only — up to 50 rows.</li></ul>'},
{t:'Mark availability',h:'<p>The <strong>Available</strong> checkbox on each row decides whether a volunteer counts for planning. The counter above the list shows <em>N available · M absent</em>, and only available volunteers are considered.</p><p>Unticking someone is how you test “what if two people cancel?”.</p>'},
{t:'Read Staffing options',h:'<p>As soon as the rota is valid, the planner tests every staffing split and lists options such as:</p><ul><li><strong>Recommended · 2 registration / 4 collection · 99.97% under 15 min · 1.55% over 15 min late</strong></li></ul><p>The status line above says whether the plan <em>meets</em>, <em>misses</em> or is <em>uncertain</em> about the waiting target — at least 90% of families waiting strictly under 15 minutes.</p>'},
{t:'The Recommended split — and when there isn’t one',h:'<p><strong>Recommended</strong> marks the smallest split that passes both checks — the waiting target and the late-finish limit — using the fewest trained volunteers on your rota.</p><p>If no split qualifies, the status explains the missing cover, for example how many registration and collection volunteers you need. Add volunteers, change training or adjust the shift, then re-check the options.</p>'},
{t:'Briefing and Print / Save PDF',h:'<p>Selecting an option fills the briefing with per-station names, absent volunteers, simulation results and assumptions. <strong>Print / Save PDF</strong> produces a handout for the shift lead.</p><p>Once a split is chosen, the <strong>Test this split in the simulation lab ↗</strong> link appears below the options.</p>'},
{t:'Take it to the simulation lab',h:'<p>The lab replays a full synthetic day minute by minute, stress-tests the rota and compares alternatives. Start with the sample shift already loaded:</p><p><a href="lab.html#families=120&minutes=180&reg=2&col=4&pattern=even&view=replay">Open the simulation lab with the sample shift →</a></p><p>The lab’s own tutorial links back here, so you can move between both freely.</p>'}
]
const LAB=[
{t:'Welcome to the simulation lab',h:'<p>The lab stress-tests a shift: it simulates 8,000 shifts (two plans of 4,000 matched synthetic days each) to estimate queues, waiting times and closing time.</p><p>Everything here is synthetic — projections, not field measurements. Next moves you to the relevant section, and you can still use the page. Close the guide with × or Esc, and reopen it from <strong>How to use</strong>.</p>'},
{t:'Shift settings',h:'<p>The sidebar holds the assumptions:</p><ul><li><strong>Families</strong> and <strong>Length</strong> size the shift.</li><li><strong>Registration staff</strong> and <strong>Collection staff</strong> set active staff. The separate <strong>Reg. desks</strong> and <strong>Pickup desks</strong> fields cap the space and equipment available (up to 5 and 10).</li><li><strong>Stop arrivals earlier by</strong> closes intake early.</li><li><strong>Arrival pattern</strong> shapes when families come (even, opening rush, mid-shift, last-minute, two peaks or custom).</li><li><strong>Service times</strong> and the late-finish limit (default 10%) refine the model.</li></ul><p><strong>Compare shifts →</strong> runs the plan. <strong>Reset example</strong> restores defaults — it replaces your current settings, so use it deliberately.</p>'},
{t:'Sample shifts and stress tests',h:'<p><strong>Try a sample shift</strong> loads a preset (it replaces the current settings).</p><p><strong>Stress tests</strong> such as Two absent or Demand +30% change one assumption and rerun both plans; <strong>Undo last change</strong> restores the previous settings. These are editable assumptions, not forecasts.</p>'},
{t:'Read the results',h:'<p>After a run, Results shows the three headline metrics — <strong>Under 15 minutes</strong>, <strong>Average wait</strong>, <strong>Over 15 min late</strong> — plus a verdict line.</p><p>“Both planning targets met” means the waiting target (90% under 15 minutes) and the late-finish limit are both satisfied. Uncertain results say so explicitly.</p>'},
{t:'Replay the queue',h:'<p><strong>Shift replay</strong> animates one synthetic day. Scroll to the animation and its controls. Use <strong>Play</strong> or <strong>Pause</strong>, <strong>Restart</strong>, and speeds 1×, 5×, 20×.</p><p>Select a bar in the <strong>WAITING FAMILIES THROUGH THE SHIFT</strong> chart to jump to that minute; the clock shows the current minute and any time past close.</p>'},
{t:'Move volunteers between stations',h:'<p><strong>Volunteer assignments</strong> lists splits; <strong>Apply suggested split</strong> adopts the best same-team option.</p><p>During replay, move one cross-trained volunteer with <strong>← Move to registration</strong> / <strong>Move to collection →</strong>, or drag the volunteer token between stations. <strong>What if intake ends earlier?</strong> compares an earlier admission cutoff.</p>'},
{t:'Pin, compare and save',h:'<p><strong>Pin current shift</strong> keeps one result while you change settings; the Compare shifts panel then shows the difference.</p><p><strong>Saved shifts</strong> stores shifts in this browser only. <strong>Share settings</strong> copies a URL, <strong>Export JSON</strong> downloads the run, and <strong>Print / Save PDF</strong> prints the report.</p>'},
{t:'How honest is this?',h:'<p>The <strong>How it works</strong> section explains the model: fixed seed 20261213, triangular service times, a 90%-under-15-minute target with Hoeffding bounds, and projections that are not field measurements. No lost access, breaks or role changes are modelled.</p><p>Ready to plan for real? <a href="index.html">Back to the shift planner →</a></p>'}
]
const steps=isLab?LAB:HOME
const targets=isLab?['heading','settings','stress','results','playback','staff','baseline','method']:['home','plan','team','team','results','results','brief','results']
const page=isLab?'lab':'home'
let state={}
try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');if(s&&typeof s==='object'&&!Array.isArray(s))state=s}catch{}
let box,dialog,current=0,lastFocus=null,highlight=null
function write(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
function remember(patch){state[page]={...(state[page]||{}),...patch};write()}
function build(){
 box=document.createElement('div')
 box.className='btr-tut'
 box.hidden=true
 dialog=document.createElement('div')
 dialog.className='btr-tut-dialog'
 dialog.tabIndex=-1
 dialog.setAttribute('role','dialog')
 dialog.setAttribute('aria-modal','false')
 dialog.setAttribute('aria-labelledby','btr-tut-title')
 dialog.innerHTML='<div class="btr-tut-head"><p class="btr-tut-progress" aria-live="polite"></p><button type="button" class="btr-tut-close" aria-label="Close tutorial">×</button></div><div class="btr-tut-content" aria-live="polite"><h2 class="btr-tut-title" id="btr-tut-title"></h2><div class="btr-tut-body"></div></div><div class="btr-tut-foot"><button type="button" class="btr-tut-back">← Back</button><span class="btr-tut-spacer"></span><button type="button" class="btr-tut-next">Next →</button><button type="button" class="btr-tut-finish" hidden>Finish</button></div>'
 box.append(dialog)
 document.body.append(box)
 dialog.querySelector('.btr-tut-close').addEventListener('click',()=>close())
 dialog.querySelector('.btr-tut-back').addEventListener('click',()=>go(current-1))
 dialog.querySelector('.btr-tut-next').addEventListener('click',()=>go(current+1))
 dialog.querySelector('.btr-tut-finish').addEventListener('click',()=>{remember({done:true,step:0});close(true)})
}
function render(){
 const s=steps[current]
 dialog.querySelector('.btr-tut-progress').textContent='Step '+(current+1)+' of '+steps.length
 dialog.querySelector('#btr-tut-title').textContent=s.t
 dialog.querySelector('.btr-tut-body').innerHTML=s.h
 dialog.querySelector('.btr-tut-back').disabled=current===0
 dialog.querySelector('.btr-tut-next').hidden=current===steps.length-1
 dialog.querySelector('.btr-tut-finish').hidden=current!==steps.length-1
 remember({step:current})
 dialog.querySelector('.btr-tut-content').scrollTop=0
}
function follow(){
 if(highlight)highlight.classList.remove('btr-tut-target')
 const targetId=targets[current]
 box.classList.toggle('btr-tut-lab-results',isLab&&!['heading','settings','stress','library'].includes(targetId))
 highlight=document.getElementById(targetId)
 if(highlight)highlight.classList.add('btr-tut-target')
 document.dispatchEvent(new CustomEvent('btr:tutorial-navigate',{detail:targetId}))
}
function go(i){
 const inGuide=dialog.contains(document.activeElement),backwards=i<current
 current=Math.max(0,Math.min(steps.length-1,i))
 render();follow()
 const next=dialog.querySelector(backwards&&current>0?'.btr-tut-back':current===steps.length-1?'.btr-tut-finish':'.btr-tut-next')
 if(inGuide)next.focus({preventScroll:true})
}
function onKey(e){
 if(e.key==='Escape'){e.preventDefault();close();return}
 // Leave the page's keyboard controls and tab navigation usable while guiding.
 if(!dialog.contains(document.activeElement))return
 if(e.key==='ArrowRight'){e.preventDefault();go(current+1);return}
 if(e.key==='ArrowLeft'){e.preventDefault();go(current-1);return}
}
function open(){
 if(!box)build()
 lastFocus=document.activeElement
 const saved=state[page]
 current=saved&&!saved.done&&saved.step>0&&saved.step<steps.length?saved.step:0
 render()
 box.hidden=false
 document.addEventListener('keydown',onKey,true)
 for(const trigger of entries)trigger.setAttribute('aria-expanded','true')
 dialog.focus({preventScroll:true});follow()
}
function close(finished=false){
 if(!box||box.hidden)return
 box.hidden=true
 if(highlight)highlight.classList.remove('btr-tut-target')
 highlight=null
 document.removeEventListener('keydown',onKey,true)
 for(const trigger of entries)trigger.setAttribute('aria-expanded','false')
 if(!finished)remember({dismissed:true})
 const back=lastFocus&&lastFocus.getClientRects().length?lastFocus:entry
 back.focus({preventScroll:true})
}
for(const trigger of entries){trigger.setAttribute('aria-expanded','false');trigger.addEventListener('click',open)}
})()