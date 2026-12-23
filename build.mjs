import {readFileSync as read,writeFileSync,mkdirSync} from 'node:fs'
const load=p=>read(p,'utf8')
const inputs=k=>['Fastest','Typical','Slowest'].map((name,i)=>`<label>${name} (min)<input name="${k+i}" type="number" min="0.1" max="120" step="0.1" value="${(k==='r'?[1,2,4]:[2,4,7])[i]}" required></label>`).join('')
const worker=(load('site/engine.mjs')+'\n'+load('src/compare.mjs').replace(/^import .*$/m,'')).replace(/^export /gm,'')+'\nself.onmessage=e=>{try{self.postMessage(compare(e.data))}catch(err){self.postMessage({error:err.message})}}'
mkdirSync('dist',{recursive:true})
writeFileSync('dist/lab.html',load('src/page.html').replace('</style>',()=>load('src/dashboard.css')+load('src/tutorial.css')+'</style>').replace('REG_INPUTS',inputs('r')).replace('COL_INPUTS',inputs('c')).replace('COVER_DATA','data:image/jpeg;base64,'+read('cover.jpg').toString('base64')).replace('WORKER_SOURCE',()=>worker).replace('CLIENT_SOURCE',()=>load('src/hall.js')+'\n'+load('src/advice.mjs').replace(/^export /gm,'')+'\n'+load('src/client.js')+'\n'+load('src/tutorial.js')))

writeFileSync('dist/index.html',load('src/coordinator.html')
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+load('src/coordinator.css')+load('src/tutorial.css')+'</style>')
 .replace('<script src="app.js"></script>',()=>'<script id="engine" type="text/plain">'+worker+'</script><script>'+load('src/hall.js')+'\n'+load('src/advice.mjs').replace(/^export /gm,'')+'\n'+load('src/coordinator.js')+'\n'+load('src/tutorial.js')+'</script>'))
