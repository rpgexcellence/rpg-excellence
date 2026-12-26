import {timingSafeEqual,randomUUID} from 'node:crypto';
import {applyStudioAction,londonDay} from './commercial-intelligence.mjs';
export function schedulerAuthorized(header,secret){
  if(!secret)return false;
  const expected=Buffer.from('Bearer '+secret),actual=Buffer.from(header||'');
  return expected.length===actual.length&&timingSafeEqual(expected,actual);
}
export async function runStudioSchedule({rows,eligible,save,now=new Date()}){
  const summary={completed:0,skipped:0,failed:0};
  for(const row of rows){
    try{
      const state=row.state;
      if(!state.scheduleEnabled||state.paused||!state.enabled.length||state.lastDailyDay===londonDay(now)||!await eligible(row.user_id)){summary.skipped++;continue;}
      const next=applyStudioAction(state,{action:'run',mode:'simulation',agentId:'daily'},{id:randomUUID(),now});
      await save(row.user_id,row.revision,next);summary.completed++;
    }catch{summary.failed++;}
  }
  return summary;
}
