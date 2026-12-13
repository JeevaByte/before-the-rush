// Two sequential FIFO stations. Each volunteer serves one family at a time.
function check(ok){if(!ok) throw new RangeError("Invalid scenario or allocation")}
function random(seed){
 let s=seed>>>0
 return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
}
export function triangular([a,m,b],u){
 return a===b?a:u<(m-a)/(b-a)?a+Math.sqrt(u*(b-a)*(m-a)):b-Math.sqrt((1-u)*(b-a)*(b-m))
}
export function validate(c){
 check(Number.isInteger(c.families)&&c.families>=1&&c.families<=500)
 check(Number.isFinite(c.minutes)&&c.minutes>0&&c.minutes<=1440)
 check(c.cutoff===undefined||(Number.isFinite(c.cutoff)&&c.cutoff>0&&c.cutoff<=c.minutes))
 check(Number.isInteger(c.seed)&&c.seed>=0&&c.seed<2**32)
 check(Array.isArray(c.times)&&c.times.length===2)
 for(const t of c.times)check(Array.isArray(t)&&t.length===3&&t.every(Number.isFinite)&&0<t[0]&&t[0]<=t[1]&&t[1]<=t[2]&&t[2]<=120)
 check(Array.isArray(c.caps)&&c.caps.length===2&&c.caps.every(x=>Number.isInteger(x)&&x>=1&&x<=10))
}
export function arrival(u,pattern='even',weights){
 if(pattern==='early')return u*u
 if(pattern==='late')return 1-(1-u)**2
 if(pattern==='middle')return triangular([0,.5,1],u)
 if(pattern==='double')return u<.5?triangular([0,.25,.5],2*u):triangular([.5,.75,1],2*u-1)
 if(pattern==='custom'){
  const total=weights.reduce((a,b)=>a+b,0)
  let slot=u*total
  for(let i=0;i<weights.length;i++){
   if(slot<weights[i])return (i+slot/weights[i])/weights.length
   slot-=weights[i]
  }
  return 1
 }
 return u
}
export function sample(c,rng){
 return Array.from({length:c.families},()=>[arrival(rng(),c.pattern,c.weights)*(c.cutoff??c.minutes),...c.times.map(t=>triangular(t,rng()))])
}
export function run(rows,staff,warmup=0,metrics=null,trace=null){
 check(staff.length===2&&staff.every(x=>Number.isInteger(x)&&x>=1&&x<=10))
 check(rows.length>0&&rows.every(r=>r.length===3&&r.every(Number.isFinite)&&r[0]>=0&&r[1]>0&&r[2]>0))
 let jobs=rows.map(([arrival,a,b],index)=>({index,ready:arrival,times:[a,b],wait:0}))
 for(let i=0;i<2;i++){
  jobs.sort((x,y)=>x.ready-y.ready)
  const free=Array(staff[i]).fill(0)
  for(const j of jobs){
   const next=Math.min(...free), start=Math.max(next,j.ready)
   const wait=start-j.ready
   j.wait+=wait
   if(metrics){
    metrics.waits[i]+=wait/rows.length
    metrics.busy[i]+=Math.max(0,Math.min(j.times[i],metrics.limit-start))/staff[i]/metrics.limit
   }
   if(trace){
    if(!i)trace[j.index]=[j.ready]
    trace[j.index].push(start,start+j.times[i],free.indexOf(next))
   }
   j.ready=start+j.times[i]
   free[free.indexOf(next)]=j.ready
  }
 }
 check(Number.isInteger(warmup)&&warmup>=0&&warmup<jobs.length)
 if(warmup) jobs=jobs.filter(j=>j.index>=warmup)
 return {fraction:jobs.filter(j=>j.wait<15).length/jobs.length,meanWait:jobs.reduce((s,j)=>s+j.wait,0)/jobs.length,finish:jobs.reduce((m,j)=>Math.max(m,j.ready),0)}
}
export function search(c,days=4000){
 validate(c);check(Number.isInteger(days)&&days>0&&days<=10000)
 const rng=random(c.seed), plans=[]
 for(let a=1;a<=c.caps[0];a++)for(let b=1;b<=c.caps[1];b++)plans.push({staff:[a,b],waits:[0,0],busy:[0,0],limit:c.minutes,sum:0,wait:0,late:0,extra:0,long:0,hits:0,squares:0})
 let floor=0,unlimited=0
 for(let d=0;d<days;d++){
  const rows=sample(c,rng)
  floor+=Math.max(0,Math.max(...rows.map(r=>r[0]))+c.times[0][0]+c.times[1][0]-c.minutes)
  unlimited+=Math.max(0,Math.max(...rows.map(([t,a,b])=>t+a+b))-c.minutes)
  for(const p of plans){
   const r=run(rows,p.staff,0,p)
   p.squares+=r.fraction**2;p.long+=Number(r.finish>c.minutes+15);p.hits+=Number(r.fraction>=.9)
   p.sum+=r.fraction;p.wait+=r.meanWait;p.extra+=Math.max(0,r.finish-c.minutes);p.late+=Number(r.finish>c.minutes)
  }
 }
 // Union bound over all allocations. Each independent day contributes one bounded fraction.
 const margin=Math.sqrt(Math.log(2*plans.length/.05)/(2*days))
 const results=plans.map(({staff,waits,busy,sum,wait,late,extra,long,hits,squares})=>{
  const mean=sum/days,low=Math.max(0,mean-margin),high=Math.min(1,mean+margin)
  const se=days>1?Math.sqrt(Math.max(0,squares-days*mean**2)/(days*(days-1))):null
  return {staff,stationWait:waits.map(n=>n/days),utilisation:busy.map(n=>n/days),monteCarloSE:se,sessionHitRate:hits/days,lateOver15:long/days,total:staff[0]+staff[1],mean,low,high,meanWait:wait/days,meanMinutesPastClose:extra/days,overrunRate:late/days,status:low>=.9?'meets':high<.9?'misses':'uncertain'}
 }).sort((a,b)=>a.total-b.total||b.mean-a.mean||a.meanWait-b.meanWait)
 const best=results.find(p=>p.status==='meets')
 const unresolved=results.some(p=>p.status==='uncertain'&&(!best||p.total<best.total))
 return {days,meanShortestFloor:floor/days,meanUnlimitedOverrun:unlimited/days,minimum:best&&!unresolved?best.total:null,decision:unresolved?'inconclusive':best?'minimum established within model':'no feasible allocation within caps',bestTestedPassing:best??null,results}
}

// Apply a coordinator's risk limit only after selecting the minimum headcount.
export function checkClosing(report,maxRisk){
 check(Number.isFinite(maxRisk)&&maxRisk>=0&&maxRisk<=1)
 if(report.minimum===null)return {decision:report.decision}
 const options=report.results.filter(p=>p.total===report.minimum&&p.status==='meets').sort((a,b)=>a.lateOver15-b.lateOver15)
 const best=options[0]
 return {decision:best.lateOver15<=maxRisk?'within observed cap':'observed cap exceeded',staff:best.staff,observedRisk:best.lateOver15,maxRisk}
}

export function replay(c,staff){
 const trace=[]
 run(sample(c,random(c.seed)),staff,0,null,trace)
 return trace
}
