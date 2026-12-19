import {SOURCES} from "./aviation-regulatory-sources.mjs";
import {resolve} from "./communication-model.mjs";
export const REGULATORY_EVENT="regulatory_change";
export const MANAGEMENT_ROLES=[18,19,20];
export const AUTHORITIES=["EASA","UK CAA"];
export const TOPICS=["Part 21 / Design & production","Part 145 / Maintenance","Continuing airworthiness","Part-IS / Information security","Occurrence & safety management","Air operations","Certification specifications","ATM / ANS","Aerodromes","UAS","Unclassified"];
export function validateScope(input){
 const authorities=[...new Set(input?.authorities||[])],topics=[...new Set(input?.topics||[])];
 if(!authorities.length||!topics.length||authorities.some(x=>!AUTHORITIES.includes(x))||topics.some(x=>!TOPICS.includes(x)))throw Error("Select authorities and relevant topics");
 return {authorities,topics};
}
export function latestRules(rules){
 const seen=new Set();return [...rules].filter(r=>r.event_key===REGULATORY_EVENT&&r.state!=="draft"&&r.revision>0).sort((a,b)=>b.revision-a.revision).filter(r=>{
  const k=r.organization_id+":"+r.site_id;if(seen.has(k))return false;seen.add(k);return r.state==="active";
 });
}
export function screenedChange(observation,rule){
 if(!observation||!["new","revised"].includes(observation.change_kind)||rule?.state!=="active")return false;
 try{
  const scope=validateScope(rule.settings),source=SOURCES.find(s=>s.id===observation.source_id);
  if(!source||!scope.authorities.includes(source.authority))return false;
  const tags=Array.isArray(observation.tags)&&observation.tags.length?observation.tags:["Unclassified"];
  return tags.some(tag=>scope.topics.includes(tag));
 }catch{return false}
}
export function potentialChange(observation,rule){
 const observed=Date.parse(observation?.observed_at),activated=Date.parse(rule?.created_at);
 return Number.isFinite(observed)&&Number.isFinite(activated)&&observed>=activated&&screenedChange(observation,rule);
}
export function recipients(people,site){
 return resolve(MANAGEMENT_ROLES,people,site);
}
export function alertRows(observations,rule,people,site,reviewed=new Set()){
 if(site.id!==rule.site_id||site.organization_id!==rule.organization_id)return [];
 const plan=recipients(people,site);
 return observations.filter(o=>potentialChange(o,rule)&&!reviewed.has(o.id)).flatMap(o=>plan.people.map(p=>({
   organization_id:rule.organization_id,site_id:site.id,rule_id:rule.id,observation_id:o.id,person_id:p.id,user_id:p.user,roles:[...new Set(p.matched)]
 })));
}
