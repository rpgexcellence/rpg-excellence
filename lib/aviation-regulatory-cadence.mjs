// Schedule records share the append-only communication rule register, but are
// neither notification routing rules nor incident events.
export const CADENCE_EVENT="regulatory_schedule";
export const DAYS=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
export const DEFAULT_CADENCE=Object.freeze({frequency:"daily",weekday:1});
export function validateCadence(input){
 const frequency=input?.frequency;
 if(frequency!=="daily"&&frequency!=="weekly")throw Error("Choose a supported cadence");
 const day=input?.weekday;
 if(frequency==="daily")return {...DEFAULT_CADENCE};
 if((typeof day!=="number"&&typeof day!=="string")||String(day).trim()===""||!Number.isInteger(Number(day))||Number(day)<0||Number(day)>6)throw Error("Choose a weekday");
 return {frequency,weekday:Number(day)};
}
export function cadenceForRow(row){
 return row?validateCadence(row.settings):{...DEFAULT_CADENCE};
}
export function latestCadences(rows){
 const result=new Map();
 for(const row of [...rows].sort((a,b)=>b.revision-a.revision)){
  if(row.event_key!==CADENCE_EVENT||row.state!=="active"||row.revision<1)continue;
  const key=row.organization_id+":"+row.site_id;
  if(!result.has(key))result.set(key,cadenceForRow(row));
 }
 return result;
}
function utcDay(d){return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate());}
// A weekly alert becomes due on the first selected UTC weekday at or after
// detection. It stays due on later scans so an outage cannot silently drop it.
// The shared public listing is scanned daily regardless of tenant cadence.
export function cadenceDue(observation,cadence,now=new Date()){
 const seen=new Date(observation?.observed_at||"invalid"),at=new Date(now);
 if(!Number.isFinite(seen.getTime())||!Number.isFinite(at.getTime())||seen>at)return false;
 const c=validateCadence(cadence);
 if(c.frequency==="daily")return true;
 const next=utcDay(seen)+((c.weekday-seen.getUTCDay()+7)%7)*86400000;
 return utcDay(at)>=next;
}
export function nextScheduledCheck(cadence,now=new Date()){
 const c=validateCadence(cadence),at=new Date(now);
 if(!Number.isFinite(at.getTime()))return null;
 const next=new Date(utcDay(at)+390*60000);
 if(next<=at)next.setUTCDate(next.getUTCDate()+1);
 if(c.frequency==="weekly")next.setUTCDate(next.getUTCDate()+((c.weekday-next.getUTCDay()+7)%7));
 return next.toISOString();
}
export function cadenceDescription(cadence){
 const c=validateCadence(cadence);
 return c.frequency==="daily"?"Daily": "Weekly · "+DAYS[c.weekday];
}
