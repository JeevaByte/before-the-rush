// Each household keeps its appearance as it moves between stations.
function hall(canvas,trace,staff,time){
 const c=canvas.getContext('2d'),ink='#173e38',white='#fffef9'
 c.setTransform(2,0,0,2,0,0)
 function box(x,y,w,h,color,r=3){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
 }
 function label(s,x,y,color=ink,size=16){
  c.fillStyle=color;c.font='bold '+size+'px system-ui';c.fillText(s,x,y)
 }
 function oval(x,y,w,h,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fill()
 }
 function person(id,x,y,helper=false,stride=0){
  const skin=['#bd7950','#ffd3a5','#8b5038','#efac7d'][id%4]
  const coat=helper?'#0c765f':['#cc593e','#486ba5','#865994','#db8a20','#387c96'][id%5]
  const hair=['#392b30','#52413b','#30252b','#d9d5c9','#803e2a'][id%5]
  c.save();c.translate(x,y)
  oval(0,0,14,4,'#15393224')
  for(let side of [-1,1]){
   box(side*4-3,-13,6,12+side*stride,'#304155')
   box(side*4-3,-4+side*stride,8,4,ink)
   box(side*9-3,-24,6,13,coat)
   oval(side*9,-12-side*stride,2.8,3,skin)
  }
  box(-8,-26,16,15,coat,4)
  if(helper){box(-5,-22,10,3,white);box(-2,-23,4,6,white)}
  if(id%3===1)oval(-6,-40,5,5,hair)
  oval(0,-33,10,10,hair);oval(1,-31,9,8,skin)
  oval(-2,-38,8,4,hair)
  for(let i of [-2,5])oval(i,-32,1,1.3,ink)
  if(id%4===3)c.strokeStyle=ink,c.strokeRect(-5,-34,12,5)
  c.restore()
 }
 box(0,0,720,344,'#eee8d9',0)
 const queues=[[],[]],busy=[[],[]]
 let arrived=0,served=0,wait=0
 trace.forEach(([a,b,d,r,e,f,s],id)=>{
  if(time<a)return
  arrived++
  wait+=Math.min(time,b)-a+Math.max(0,Math.min(time,e)-d)
  if(time>=f){served++;return}
  const i=Number(time>=d),start=i?e:b,from=i?d:a
  if(time<start)queues[i].push({id,from})
  else busy[i][i?s:r]={id,start,end:i?f:d}
 })
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches
 for(let i=0;i<2;i++){
  const x=10+355*i,q=queues[i].sort((a,b)=>a.from-b.from)
  box(x,9,345,326,white,12)
  box(x,9,345,46,i?ink:'#285377',10)
  label(i?'02   Collection':'01   Registration',x+15,39,white,19)
  label(staff[i]+' staff',x+269,38,white)
  box(x+10,65,192,220,'#f7eedf',9)
  box(x+209,65,126,220,'#ddece6',9)
  for(let j=0;j<staff[i];j++){
   const compact=staff[i]>5,rows=Math.ceil(staff[i]/2)
   const y=compact?175+(j%rows-(rows-1)/2)*43:175+(j-(staff[i]-1)/2)*43
   if(compact){
    c.save();c.translate(x+210+Math.floor(j/rows)*62,y);c.scale(.47,.65);c.translate(-(x+210),-y)
   }
   person(j+2*i,x+302,y+18,true)
   box(x+267,y+5,61,15,'#976240')
   box(x+265,y,65,12,'#dca970')
   if(i){
    box(x+272,y-11,21,17,'#b87839');box(x+280,y-11,5,17,'#ffdf96')
   }else{
    box(x+269,y-12,21,15,ink);box(x+271,y-10,17,10,'#bce3ec')
   }
   const visitor=busy[i][j]
   if(visitor){
    const step=still?1:Math.min(1,(time-visitor.start)/Math.min(.5,(visitor.end-visitor.start)*.5))
    person(visitor.id,x+242-30*(1-step),y+19,false,Math.sin(step*Math.PI*4)*3)
   }
   if(compact)c.restore()
  }
  q.slice(0,20).forEach(({id,from},n)=>{
   const step=still?1:Math.min(1,(time-from)*2)
   person(id,x+177-35*(n%5)-12*(1-step),119+51*Math.floor(n/5),false,Math.sin(step*Math.PI*4)*3)
  })
  label(q.length+' waiting'+(q.length>20?' · 20 shown':''),x+15,316,q.length?'#924319':ink)
  label(busy[i].filter(Boolean).length+' in service',x+222,316)
 }
 return [arrived+' arrived',queues[0].length+' waiting at registration',queues[1].length+' at collection',served+' served', (arrived?wait/arrived:0).toFixed(1)+' min mean wait so far'].join(' · ')
}
