import {search} from './site/engine.mjs'
const base={families:120,minutes:180,seed:20261213,caps:[3,5],times:[[1,2,4],[2,4,7]]}
const cases=[]
for(const cutoff of [180,165]){
 const scenario={...base,cutoff}
 const r=search(scenario)
 cases.push({scenario,...r})
 console.log(cutoff,r.meanShortestFloor,r.meanUnlimitedOverrun,r.minimum)
 for(const p of r.results.filter(p=>p.total===4||p.staff.join()==='2,3'))console.log(p.staff,...['mean','high','monteCarloSE','sessionHitRate','lateOver15','meanMinutesPastClose'].map(k=>p[k].toFixed(6)))
}
import {writeFileSync} from 'node:fs'
writeFileSync('audit.json',JSON.stringify(cases,null,2))
