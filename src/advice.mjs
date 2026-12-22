export function advice(plan,question){
 const {p,best,report,scenario}=plan
 const percent=x=>(Math.round(x*10000+1e-8)/100).toFixed(2)+'%'
 const split=x=>x.staff[0]+' at registration and '+x.staff[1]+' at collection'
 if(question==='team'){
  const min=report.bestTestedPassing
  if(!report.minimum)return 'The search found no confirmed minimum. Result — '+report.decision+'. Check desk limits and service times.'
  return 'The smallest team confirmed for the waiting target is '+report.minimum+'. Try '+split(min)+'. '+percent(min.mean)+' wait under 15 minutes. '+percent(min.lateOver15)+' of shifts finish over 15 minutes late.'
 }
 if(question==='delay'){
  const [reg,col]=p.stationWait
  const cause=Math.abs(reg-col)<.05?'Both stations have similar waits.':(reg>col?'Registration':'Collection')+' has the longer wait.'
  return cause+' Families average '+reg.toFixed(1)+' minutes waiting at registration and '+col.toFixed(1)+' at collection. '+(best.mean>p.mean+.00005?'Try '+split(best)+' with the same team.':'No same-size split materially improves the share under 15 minutes.')
 }
 return 'With '+scenario.cutoff+' minutes of intake, the average overrun is '+p.meanMinutesPastClose.toFixed(1)+' minutes. Even with unlimited desks, the same arrivals and service durations would average '+report.meanUnlimitedOverrun.toFixed(1)+' minutes past closing. '+percent(p.lateOver15)+' of current shifts run over 15 minutes late.'
}

export function staffingImpact({scenario,report,p,best},risk){
 const same=p.staff.every((n,i)=>n===best.staff[i])
 const minutesSaved=p.meanWait-best.meanWait
 const gain=best.mean-p.mean
 const lateChange=best.lateOver15-p.lateOver15
 const exceedsLimit=best.lateOver15>risk/100
 const separated=best.low>p.high
 const change=(x,unit,places)=>Math.abs(x)<.5*10**(-places)?'unchanged at displayed precision':Math.abs(x).toFixed(places)+unit+(x>0?' higher':' lower')
 const summary=[
  'Same '+p.total+' volunteers · '+report.days.toLocaleString('en-GB')+' matched simulated shifts · seed '+scenario.seed+'.',
  same?'The current split already ranks first for this team size.':
   'Registration + collection: '+p.staff.join(' + ')+' → '+best.staff.join(' + ')+'. Average wait: '+p.meanWait.toFixed(1)+' → '+best.meanWait.toFixed(1)+' min. Share under 15 min: '+change(gain*100,' percentage points',2)+'. Late finishes over 15 min: '+change(lateChange*100,' percentage points',2)+'.',
  same?'':separated?'The simultaneous 95% bounds support a higher share under 15 minutes in this model.':'The 95% bounds overlap or touch. An improvement in the share under 15 minutes is unconfirmed.',
  exceedsLimit?'Warning: the top split exceeds your '+risk+'% late-finish limit in simulation.':''
 ].filter(Boolean).join(' ')
 return {minutesSavedPerFamily:minutesSaved,familyHoursSavedPerShift:minutesSaved*scenario.families/60,
  under15ChangePoints:gain*100,lateChangePoints:lateChange*100,exceedsLimit,separated,summary}
}

export function dualPlan(rows,limit){
 const eligible=rows.filter(x=>x.lateOver15<=limit)
 const plan=eligible.filter(x=>x.status==='meets')
  .sort((a,b)=>a.total-b.total||a.lateOver15-b.lateOver15||b.mean-a.mean)[0]
 const uncertain=eligible.some(x=>x.status==='uncertain'&&(!plan||x.total<plan.total))
 return {plan,uncertain}
}

export function planText(rows,limit,minutes,current){
 const {plan,uncertain}=dualPlan(rows,limit)
 if(!plan)return (uncertain?'Waiting evidence is inconclusive. ':'')+
  'No tested split here clears both targets. Check desk limits, staffing and arrival peaks.'
 const [r,c]=plan.staff
 const extra=plan.total-current.total
 const action=extra>0?'Add '+extra+' volunteer'+(extra===1?'':'s')+'. ':extra<0?'Keep '+(-extra)+' in reserve. ':r===current.staff[0]?'Keep this split. ':'Reassign within this team. '
 return (uncertain?'A smaller team remains uncertain. ':'')+
  'Smallest tested team passing both checks: '+plan.total+' ('+(plan.total*minutes/60).toFixed(1)+' volunteer-hours). '+
  action+r+' at registration, '+c+' at collection. '+
  (plan.mean*100).toFixed(2)+'% under 15 minutes, '+(plan.lateOver15*100).toFixed(2)+'% of simulated shifts over 15 minutes late.'
}
