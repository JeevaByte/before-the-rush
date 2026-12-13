import {search} from '../site/engine.mjs'
export function compare(d){
 for(const [k,max] of Object.entries({families:250,reg:3,col:5,minutes:480,early:120}))
  if(!Number.isInteger(d[k])||d[k]<1||d[k]>max)throw Error('Check shift settings.')
 if(d.minutes<30||d.early>=d.minutes)throw Error('The cutoff must be shorter than the shift.')
 const times=['r','c'].map(k=>[d[k+0],d[k+1],d[k+2]])
 if(times.some(([a,m,b])=>!(0<a&&a<=m&&m<=b&&b<=120)))throw Error('Check each station. Fastest must be no longer than typical, and typical no longer than slowest.')
 return [d.minutes,d.minutes-d.early].map(cutoff=>{
 const scenario={families:d.families,minutes:d.minutes,cutoff,seed:20261213,caps:[3,5],times}
 const report=search(scenario)
 return {scenario,report,p:report.results.find(x=>x.staff[0]===d.reg&&x.staff[1]===d.col)}
 })
}
