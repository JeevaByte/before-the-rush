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
