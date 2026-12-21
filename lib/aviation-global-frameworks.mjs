import {SOURCES} from "./aviation-regulatory-sources.mjs";
export const COVERAGE_LEVELS=Object.freeze([
 {key:"legislation",label:"Legislation and regulations"},{key:"guidance",label:"Guidance, AMC / GM and circulars"},
 {key:"proposal",label:"Proposed changes and consultations"},{key:"airworthiness",label:"Airworthiness and safety publications"},
 {key:"standards",label:"Industry / international standards"},{key:"defence",label:"Defence and contractual requirements"},
 {key:"transition",label:"Transition and implementation updates"}
]);
const civil=["legislation","guidance","proposal","airworthiness","transition"], standards=["standards","guidance","proposal","transition"], military=[...civil,"defence"], defence=["defence","standards","guidance","proposal","transition"];
const e=(key,label,url,levels,note)=>({key,label,url,levels,note});
export const FRAMEWORK_GROUPS=[
 {name:"Civil aviation authorities",items:[
  e("EASA","EASA · European Union","https://www.easa.europa.eu/en/document-library",civil,"Official indexes are not a complete legal register."),
  e("UK CAA","UK CAA · United Kingdom","https://www.caa.co.uk/",civil,"SkyWise and ORS9 are indexed; other publications require manual review."),
  e("FAA","FAA · United States","https://www.faa.gov/regulations_policies",civil,"Federal Register metadata is indexed; FAA DRS and advisory publications require manual checks."),
  e("TCCA","Transport Canada · Canada","https://tc.canada.ca/en/aviation/transport-canada-civil-aviation-e-bulletin",civil,"Automated safety alert index may refuse access. Use official e-Bulletin subscription and manually record CAR, Gazette and other applicable updates."),
  e("CASA","CASA · Australia","https://www.casa.gov.au/rules",civil,"Consultations only; enacted rules and ADs require manual checks."),
  e("CAAS","CAAS · Singapore","https://www.caas.gov.sg/resources/regulatory-requirements-and-guidelines/aircraft-maintenance-design-production/",civil,"Maintenance/design/production index only; other subjects require manual checks."),
  e("GCAA","GCAA · United Arab Emirates","https://www.gcaa.gov.ae/",civil,"Official e-publications; manual check pending a validated feed."),
  e("DGCA","DGCA · India","https://www.dgca.gov.in/",civil,"Official CAR and circulars portal; manual check pending a validated feed."),
  e("CAA NZ","CAA · New Zealand","https://www.aviation.govt.nz/",civil,"Rules and AD schedules; manual check pending a validated feed."),
  e("ANAC","ANAC · Brazil","https://sistemas.anac.gov.br/certificacao/indexE.asp",civil,"Official AD and regulation sources; manual check pending a validated feed.")
 ]},
 {name:"International aviation",items:[
  e("ICAO","ICAO · Annexes, SARPs and PANS","https://www.icao.int/how-icao-develops-standards",["standards","guidance","proposal","transition"],"Public announcements are not an authoritative amendment register. Verify State letters and authorised Annex/PANS editions through applicable authorised channels.")
 ]},
 {name:"Military aviation",items:[
  e("UK MAA","UK Military Aviation Authority","https://www.gov.uk/government/collections/maa-regulatory-publications",military,"Public amendments and notifications index; direct RA/contract review remains necessary."),
  e("EMAR","European Military Airworthiness Requirements","https://www.eda.europa.eu/what-we-do/all-activities/activities-search/european-military-airworthiness",military,"EDA common framework; national implementation and applicable NMAA decisions require manual review."),
  e("NMAA","Other national military airworthiness authorities","",military,"Record the actual national authority and authorised source reference.")
 ]},
 {name:"Aerospace industry standards",items:[
  e("AS9100 / IA9100","AS9100 / IA9100","https://iaqg.org/standard/ia9100/",standards,"Publisher metadata and licensed controlled copy; confirm applicable revision."),
  e("AS9110","AS9110 / IA9110","https://iaqg.org/standard/9110-qms-requirements-for-aviation-maintenance-organizations/",standards,"Publisher metadata / licensed controlled copy."),
  e("AS9120","AS9120 / IA9120","https://iaqg.org/",standards,"Publisher metadata / licensed controlled copy."),
  e("AS9145","AS9145 / 9145","https://iaqg.org/",standards,"Publisher metadata / licensed controlled copy."),
  e("AS13100","AS13100 / AESQ","https://saemobilus.sae.org/standards/as13100-aesq-quality-management-system-requirements-aero-engine-design-production-organizations",standards,"Contract-specific requirements; licensed controlled copy."),
  e("Nadcap","Nadcap / PRI","https://www.p-r-i.org/nadcap/accreditation/",standards,"Customer-specific accreditation and authorised criteria; no protected text extraction.")
 ]},
 {name:"Defence requirements",items:[
  e("NATO AQAP","NATO AQAP","https://www.nato.int/",defence,"Use authorised contractual edition and permitted metadata only."),
  e("NATO STANAG","NATO STANAG","https://www.nato.int/",defence,"Use only authorised unclassified publication references."),
  e("UK DEF STAN","UK Defence Standards","https://www.gov.uk/guidance/uk-defence-standardization",defence,"Authorised DStan access and applicable controlled contract edition."),
  e("US MIL-STD","US military standards / MIL-STD","https://quicksearch.dla.mil/qsOverview.aspx",defence,"DLA public catalogue / authorised contract edition.")
 ]}
];
export const FRAMEWORKS=FRAMEWORK_GROUPS.flatMap(g=>g.items);
export const AUTHORITIES=FRAMEWORKS.map(f=>f.key);
export const MANUAL_EVENT_PREFIX="regulatory_manual_check:";
export const MANUAL_EVENTS=FRAMEWORKS.map(f=>MANUAL_EVENT_PREFIX+f.key);
export const MANUAL_OUTCOMES=["No potential change identified","Potential change identified — management assessment required","Source unavailable / access restricted"];
export const frameworkFor=k=>FRAMEWORKS.find(f=>f.key===k);
export const levelLabel=k=>COVERAGE_LEVELS.find(x=>x.key===k)?.label||k;
export const frameworkSources=k=>SOURCES.filter(s=>s.authority===k);
export function coverageFor(authority,settings){
 const f=frameworkFor(authority);
 if(!f||!settings?.authorities?.includes(authority))return [];
 // Existing v1 routes retain their original authority/topic screening.
 if(!settings.coverageByAuthority)return [...f.levels];
 return settings.coverageByAuthority[authority]||[];
}
export function validateCoverage(authorities,coverageByAuthority){
 if(!coverageByAuthority||typeof coverageByAuthority!=="object"||Array.isArray(coverageByAuthority))throw Error("Specify coverage for each framework");
 if(Object.keys(coverageByAuthority).some(k=>!authorities.includes(k)))throw Error("Coverage outside selected framework");
 return Object.fromEntries(authorities.map(k=>{
  const f=frameworkFor(k),raw=coverageByAuthority[k];
  if(!f||!Array.isArray(raw)||!raw.length||raw.some(x=>!f.levels.includes(x)))throw Error("Select valid coverage for each framework");
  return [k,[...new Set(raw)]];
 }));
}
export function sourceCoverage(source,level){return Boolean(source?.coverage?.includes(level))}
export function detectedCoverage(source,observation){
 const kind=String(observation.publication_kind||source.kind||"");
 if(/propos|consultation/i.test(kind))return ["proposal"];
 if(/airworthiness directive|safety alert|airworthiness notice|airworthiness publication/i.test(kind))return ["airworthiness",/rule/i.test(kind)?"legislation":"guidance"];
 if(/standards announcement/i.test(kind))return ["standards","transition"];
 if(/federal register rule/i.test(kind))return ["legislation"];
 if(/federal register notice/i.test(kind))return ["guidance","transition"];
 if(/regulatory requirement|military regulatory amendment/i.test(kind))return ["legislation"];
 if(/advisory circular|regulatory guidance/i.test(kind))return ["guidance"];
 return source.coverage||[];
}
export function sourceStatus(sources,health,now=Date.now()){
 if(!sources.length)return "Manual check";
 const states=sources.map(s=>health?.find(h=>h.source_id===s.id));
 if(states.every(h=>h?.status==="ok"&&h.last_success_at&&now-Date.parse(h.last_success_at)<=36*3600000))return "Automated index current";
 if(states.some(h=>h?.status==="error"))return "Source failure / manual follow-up";
 if(states.some(h=>h?.last_success_at))return "Partial / stale — manual follow-up";
 return "Awaiting first validation scan";
}
export function validateManualCheck(input,activeSettings){
 const authority=String(input?.authority||""),level=String(input?.level||""),outcome=String(input?.outcome||"");
 const reference=String(input?.reference||"").trim(),evidence=String(input?.evidence||"").trim(),handoff=String(input?.handoff||"").trim();
 if(!frameworkFor(authority)||!coverageFor(authority,activeSettings).includes(level)||!MANUAL_OUTCOMES.includes(outcome))throw Error("Check outside active site coverage");
 if(!reference||reference.length>200||evidence.length<10||evidence.length>400||handoff.length>200)throw Error("Provide source reference and objective evidence");
 if(outcome===MANUAL_OUTCOMES[1]&&!handoff)throw Error("Record management handoff / action reference");
 return {authority,level,outcome,reference,evidence,handoff};
}

// A healthy public index covers only its indexed portion. A failed or missing index
// must create visible follow-up, never an all-clear. Recent evidence is not closure.
export function manualFollowups(settings,checks,health,enabled=true,now=Date.now()){
 const list=[];
 for(const authority of settings?.authorities||[])for(const level of coverageFor(authority,settings)){
  const sources=frameworkSources(authority).filter(s=>sourceCoverage(s,level)),status=enabled?sourceStatus(sources,health,now):"Scanner disabled / manual follow-up";
  if(status==="Automated index current")continue;
  const recent=(checks||[]).filter(r=>r.settings?.authority===authority&&r.settings?.level===level).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)))[0];
  list.push({authority,level,status,check:recent||null});
 }
 return list;
}
