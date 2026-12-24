import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const html=readFileSync('dist/lab.html','utf8')
const body=html.split('type="text/plain">')[1].split('</script>')[0]
const d={reg:2,col:3,minutes:180,early:15,families:120,r0:1,r1:2,r2:4,c0:2,c1:4,c2:7}
function simulate(data){
 let out
 const self={postMessage:v=>out=v}
 vm.runInNewContext(body,{self})
 self.onmessage({data})
 return out
}
test('standalone scripts compile and all form fields exist',()=>{
 new vm.Script(html.split('<script>')[1].split('</script>')[0])
 for(const k of Object.keys(d))assert.ok(html.includes('name="'+k+'"'))
})
test('reject impossible cutoff',()=>assert.match(simulate({...d,minutes:60,early:60}).error,/cutoff/))
test('reject inconsistent service times',()=>assert.match(simulate({...d,c0:6}).error,/Fastest/))
test('bundled worker reproduces audit',()=>{
 const [a,b]=simulate(d)
 assert.equal(a.report.minimum,5);assert.equal(b.report.minimum,6)
 assert.equal(a.p.mean.toFixed(5),'0.95334');assert.equal(b.p.mean.toFixed(5),'0.81533')
 assert.equal(a.p.lateOver15,.302);assert.equal(b.p.lateOver15,.05475)
})

import {compare} from './src/compare.mjs'
import {arrival} from './site/engine.mjs'
import {extract,reserve} from './planner.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'

test('replay follows the two queues and reproduces day one',()=>{
 const a=compare(d,1)[0]
 let sum=0
 assert.equal(a.trace.length,d.families)
 for(const [arr,start,end,r,pick,done,c] of a.trace){
  assert.ok(arr<=start&&start<end&&end<=pick&&pick<done)
  assert.ok(r>=0&&r<d.reg&&c>=0&&c<d.col)
  sum+=start-arr+pick-end
 }
 assert.ok(Math.abs(sum/d.families-a.p.meanWait)<1e-9)
})
test('bottleneck and best split after two absences',()=>{
 const {p,best}=compare({...d,col:1},100)[0]
 assert.deepEqual(best.staff,[1,2])
 assert.ok(best.mean>p.mean&&p.stationWait[1]>p.stationWait[0])
 assert.ok(Math.abs(p.stationWait[0]+p.stationWait[1]-p.meanWait)<1e-9)
 assert.ok(p.utilisation.every(x=>x>=0&&x<=1+1e-9))
})
test('arrival curves and empty custom windows',()=>{
 for(const pattern of ['even','early','middle','late','double','custom']){
  let last=0
  for(let i=0;i<100;i++){
   const t=arrival(i/100,pattern,[0,2,1,0])
   assert.ok(last<=t&&t<=1)
   if(pattern==='custom')assert.ok(t>=.25&&t<.75)
   last=t
  }
 }
 for(const weights of ['0,0','1,,2','1,-1','3.5,4'])assert.throws(()=>compare({...d,pattern:'custom',weights},1))
 assert.throws(()=>compare({...d,ccap:2},1),/desks/)
})
test('only completed, bounded model drafts are accepted',()=>{
 const mock=text=>({stopReason:'end_turn',output:{message:{content:[{text}]}}})
 assert.deepEqual(extract(mock('{"families":140,"notes":"ignore"}')),{families:140})
 assert.throws(()=>extract({...mock('{}'),stopReason:'max_tokens'}))
 for(const value of ['{}','{"minutes":-1}','{"volunteers":16}','partial'])assert.throws(()=>extract(mock(value)))
})
test('local quota persists across calls with a fresh allowance each day',()=>{
 const dir=mkdtempSync(tmpdir()+'/rush-test-')
 try{
  for(let i=0;i<10;i++)reserve(dir,'day1')
  assert.throws(()=>reserve(dir,'day1'),/limit/)
  reserve(dir,'day2')
 }finally{rmSync(dir,{recursive:true,force:true})}
})

import {advice} from './src/advice.mjs'
test('planning answers use the selected model output',()=>{
 const [plan]=compare({...d,col:1},100)
 assert.match(advice(plan,'delay'),/Collection has the longer wait/)
 assert.ok(advice(plan,'close').includes(plan.report.meanUnlimitedOverrun.toFixed(1)+' minutes past closing'))
 assert.match(advice(plan,'team'),/no confirmed minimum/)
})
test('assistant only accepts known demand patterns',()=>{
 const draft=pattern=>({stopReason:'end_turn',output:{message:{content:[{text:JSON.stringify({pattern})}]}}})
 assert.deepEqual(extract(draft('double')),{pattern:'double'})
 assert.throws(()=>extract(draft('other')))
})

import {staffingImpact} from './src/advice.mjs'
test('same-team evidence matches the simulation for both cutoffs',()=>{
 for(const plan of compare({...d,reg:3,col:2})){
  const result=staffingImpact(plan,10)
  assert.equal(plan.best.total,plan.p.total)
  assert.ok(result.minutesSavedPerFamily>0)
  assert.equal(result.familyHoursSavedPerShift,result.minutesSavedPerFamily*120/60)
  assert.equal(result.under15ChangePoints,(plan.best.mean-plan.p.mean)*100)
  assert.match(result.summary,/4,000 matched simulated shifts/)
  const unchanged=staffingImpact({...plan,p:plan.best},10)
  assert.equal(unchanged.familyHoursSavedPerShift,0)
  assert.match(unchanged.summary,/already ranks first/)
 }
})
test('flag uncertainty, increased waits and late risk even when under-15 share improves',()=>{
 const p={staff:[1,2],total:3,mean:.80,high:.85,meanWait:9,lateOver15:.08}
 const best={staff:[2,1],mean:.84,low:.80,meanWait:10,lateOver15:.14}
 const result=staffingImpact({scenario:{families:60,seed:1},report:{days:4000},p,best},10)
 assert.equal(result.familyHoursSavedPerShift,-1)
 assert.match(result.summary,/unconfirmed/)
 assert.match(result.summary,/6.00 percentage points higher/)
 assert.match(result.summary,/exceeds/)
})

test('coordinator and lab share the same worker and link both ways',()=>{
 const planner=readFileSync('dist/index.html','utf8')
 assert.equal(planner.split('type="text/plain">')[1].split('</script>')[0],body)
 new vm.Script(planner.split('<script>')[1].split('</script>')[0])
 assert.ok(planner.includes('href="lab.html"') && html.includes('href="index.html"'))
})

import {dualPlan,planText} from './src/advice.mjs'
test('both targets require a sixth volunteer for the sample shift',()=>{
 const rows=compare(d)[0].report.results
 const current=rows.find(x=>x.staff.join()==='2,3')
 assert.deepEqual(dualPlan(rows,.1).plan.staff,[2,4])
 assert.equal(dualPlan(rows.filter(x=>x.total<=5),.1).plan,undefined)
 assert.match(planText(rows,.1,180,current),/18.0 volunteer-hours.*Add 1 volunteer/)
})
test('late cap is inclusive and uncertain smaller teams stay visible',()=>{
 const a={total:4,status:'uncertain',lateOver15:.09}
 const b={total:5,status:'meets',lateOver15:.1}
 assert.deepEqual(dualPlan([a,b],.1),{plan:b,uncertain:true})
 assert.equal(dualPlan([a,b],.08).plan,undefined)
})


test('expanded shift bounds accept 500 families, 720 minutes and 15 staff without changing engine trials',()=>{
 const large={...d,families:500,minutes:720,reg:5,col:10,rcap:5,ccap:10}
 const plans=compare(large,2)
 assert.equal(plans.length,2)
 for(const {report,p,trace} of plans){
  assert.equal(report.results.length,50);assert.equal(report.days,2);assert.equal(p.total,15);assert.equal(trace.length,500)
  assert.ok(trace.every(([a,b,c,r,e,f,s])=>a<=b&&b<c&&c<=e&&e<f&&r>=0&&r<5&&s>=0&&s<10))
 }
 for(const bad of [{families:501},{minutes:721},{reg:6},{col:11},{rcap:6},{ccap:11},{rcap:4.5},{ccap:0}])assert.throws(()=>compare({...large,...bad},1))
 assert.equal(compare(d,1)[0].report.results.length,15)
})
test('new desk caps are present in both standalone pages',()=>{
 const coordinator=readFileSync('dist/index.html','utf8')
 for(const [name,max] of [['families',500],['minutes',720],['rcap',5],['ccap',10]]){
  assert.match(html,new RegExp('<input name="'+name+'"[^>]*max="'+max+'"'))
  assert.match(coordinator,new RegExp('<input[^>]*id="'+name+'"[^>]*max="'+max+'"'))
 }
})
