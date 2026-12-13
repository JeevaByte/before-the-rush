import {run,search} from './site/engine.mjs'
import assert from 'node:assert/strict'
// Predeclared M/M/2 case: 1.5 arrivals/min, each server completes 1/min.
// Erlang C = (1.5^2 / (2*(1-.75))) / (1+1.5+4.5) = 9/14.
// Wq = C/(2-1.5) = 9/7 minutes. Stage 2 has negligible service time.
let seed=194176
function exponential(rate){
 seed=(seed*16807)%2147483647
 return -Math.log(seed/2147483647)/rate
}
const expected=9/7,tolerance=.05
let sum=0
for(let k=0;k<40;k++){
 let t=0
 const rows=Array.from({length:27000},()=>[t+=exponential(1.5),exponential(1),1e-10])
 sum+=run(rows,[2,1],2000).meanWait
}
const measured=sum/40,relativeError=Math.abs(measured-expected)/expected
console.log({expected,measured,relativeError,tolerance})
assert.ok(relativeError<=tolerance)
const check=search({families:120,minutes:180,seed:913701,caps:[3,5],times:[[1,2,4],[2,4,7]]},4000)
console.log('Fresh seed validation',check.minimum,check.bestTestedPassing)
assert.equal(check.minimum,5)
assert.deepEqual(check.bestTestedPassing.staff,[2,3])
