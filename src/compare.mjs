import {search,replay,checkClosing} from '../site/engine.mjs'
export function compare(d,days=4000){
 const pattern=d.pattern??'even'
 if(!['even','early','middle','late','double','custom'].includes(pattern))throw Error('Unknown arrival pattern.')
 if(pattern==='custom'&&!/^\s*\d+(?:\s*,\s*\d+){1,23}\s*$/.test(String(d.weights)))throw Error('Use 2 to 24 whole counts.')
 const weights=pattern==='custom'?String(d.weights).split(',').map(Number):null
 if(weights&&(weights.length<2||weights.length>24||!weights.every(x=>Number.isFinite(x)&&x>=0&&x<=10000)||!weights.some(x=>x>0)))throw Error('Enter 2 to 24 non-negative counts, with at least one arrival.')
 const caps=[d.rcap??3,d.ccap??5]
 if(!caps.every(Number.isInteger)||caps[0]<1||caps[0]>5||caps[1]<1||caps[1]>10||d.reg>caps[0]||d.col>caps[1])throw Error('Staff cannot exceed the available desks at either station.')

 for(const [k,max] of Object.entries({families:500,reg:5,col:10,minutes:720,early:120}))
  if(!Number.isInteger(d[k])||d[k]<1||d[k]>max)throw Error('Check shift settings.')
 if(d.minutes<30||d.early>=d.minutes)throw Error('The cutoff must be shorter than the shift.')
 const times=['r','c'].map(k=>[d[k+0],d[k+1],d[k+2]])
 if(times.some(([a,m,b])=>!(0<a&&a<=m&&m<=b&&b<=120)))throw Error('Check each station. Fastest must be no longer than typical, and typical no longer than slowest.')
 return [d.minutes,d.minutes-d.early].map(cutoff=>{
 const scenario={families:d.families,minutes:d.minutes,cutoff,seed:20261213,caps,times,pattern,weights}
 const report=search(scenario,days)
 const p=report.results.find(x=>x.staff[0]===d.reg&&x.staff[1]===d.col)
 const best=report.results.filter(x=>x.total===p.total).sort((a,b)=>b.mean-a.mean||a.lateOver15-b.lateOver15||a.meanWait-b.meanWait)[0]
 return {scenario,report,p,best,closing:checkClosing(report,(d.risk??10)/100),trace:replay(scenario,p.staff)}
 })
}
