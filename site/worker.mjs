import {search} from './engine.mjs'
self.onmessage=({data:d})=>self.postMessage([180,180-Number(d.early)].map(cutoff=>{
 const {minimum,decision,results}=search({families:Number(d.families),minutes:180,cutoff,seed:20261213,caps:[3,5],times:[[1,2,4],[2,4,7]]})
 const p=results.find(x=>x.staff[0]===Number(d.reg)&&x.staff[1]===Number(d.col))
 return {cutoff,minimum,decision,p}
}))
