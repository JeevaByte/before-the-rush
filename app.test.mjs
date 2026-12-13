import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const html=readFileSync('dist/index.html','utf8')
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
