import test from 'node:test'
import assert from 'node:assert/strict'
import {run,search,triangular} from './site/engine.mjs'
const c={families:5,minutes:60,caps:[2,2],times:[[1,2,3],[1,2,3]],seed:42}
test('hand calculated tandem queue',()=>assert.deepEqual(run([[0,3,4],[0,3,4]],[1,1]),{fraction:1,meanWait:2,finish:11}))
test('exactly 15 minutes fails strict target',()=>assert.equal(run([[0,15,1],[0,1,1]],[1,1]).fraction,.5))
test('second station respects completion order',()=>assert.equal(run([[0,10,1],[1,1,12]],[2,1]).meanWait,2))
test('parallel servers remove contention',()=>assert.equal(run([[0,1,3],[0,1,3]],[2,2]).meanWait,0))
test('triangular endpoints and point mass',()=>assert.deepEqual([0,.5,1].map(u=>triangular([1,2,3],u)).concat(triangular([2,2,2],.3)),[1,2,3,2]))
test('invalid inputs fail',()=>{for(const patch of [{families:0},{caps:[0,1]},{times:[[2,1,3],[1,1,1]]}])assert.throws(()=>search({...c,...patch}))})
test('identical seed reproduces results',()=>assert.deepEqual(search(c,50),search(c,50)))
test('low evidence cannot establish minimum',()=>assert.equal(search(c,2).decision,'inconclusive'))
test('clear pass',()=>assert.equal(search({...c,families:1},500).minimum,2))
test('clear failure',()=>assert.match(search({...c,minutes:1,times:[[30,30,30],[1,1,1]]},500).decision,/no feasible/))
test('smaller uncertain allocation prevents minimum claim',()=>{const r=search({...c,families:10,minutes:1,times:[[1.8,1.8,1.8],[1,1,1]]},1000);assert.equal(r.bestTestedPassing.total,3);assert.equal(r.minimum,null)})
test('waiting target does not imply on-time closing',()=>{const p=search({...c,minutes:1,families:1},500).bestTestedPassing;assert.equal(p.overrunRate,1);assert.ok(p.meanMinutesPastClose>0)})
test('cutoff must be positive and within the shift',()=>{for(const cutoff of [0,61,NaN])assert.throws(()=>search({...c,cutoff},1))})
test('no waiting with one family gives the exact no-queue floor',()=>{
 const r=search({...c,minutes:1,families:1},25)
 assert.equal(r.results[0].meanMinutesPastClose,r.meanUnlimitedOverrun)
 assert.ok(r.meanShortestFloor<=r.meanUnlimitedOverrun)
 assert.equal(r.results[0].lateOver15,0)
 assert.equal(r.results[0].sessionHitRate,1)
})
test('cutoff allows time to finish',()=>{const r=search({...c,cutoff:1,families:1},20);assert.equal(r.meanUnlimitedOverrun,0);assert.equal(r.results[0].overrunRate,0)})
test('a late shift can pass the wait target',()=>{const r=search({...c,minutes:1,families:1,times:[[12,12,12],[6,6,6]]},20);assert.equal(r.results[0].lateOver15,1);assert.equal(r.results[0].sessionHitRate,1)})
import {checkClosing} from './site/engine.mjs'
test('overrun guard does not silently increase headcount',()=>{
 const r=search({...c,minutes:1,families:1,times:[[12,12,12],[6,6,6]]},500)
 assert.equal(checkClosing(r,.1).decision,'observed cap exceeded')
 assert.deepEqual(checkClosing(r,.1).staff,[1,1])
 assert.throws(()=>checkClosing(r,1.1))
})
