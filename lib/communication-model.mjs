export const labels=['Accident / Incident Administrator','HSE Contact','Site Manager','Site Director','IMS Manager','Incident Director Approver','Quality Manager','Process Owner','Continuity Coordinator','BCP Leader','Incident Controller','IT Service Owner','Security Incident Lead','Data Protection Officer','Information Security Manager','Facilities Manager','Operations Director','Environmental Lead','Accountable Manager','Safety Manager','Compliance Monitoring Manager','Deputy Accountable Manager'];
export const keys=['accident_incident_admin',null,null,'site_director','ims_manager','incident_director','quality_manager','process_owner','continuity_coordinator','bcp_leader','incident_controller','it_service_owner','security_incident_lead','data_protection_officer','information_security_manager','facilities_manager','operations_director','environmental_lead','aviation_accountable_manager','aviation_safety_manager','aviation_compliance_monitoring_manager','aviation_deputy_accountable_manager'];
export const groups=['HSE & quality','BCP outage','Security incidents','Aviation'];
export const events={
 incident:[0,'Incident',[0,1,2,3,4,5,17]],accident:[0,'Accident',[0,1,2,3,4,5]],near_miss:[0,'Near miss',[1,2,0,3,4]],escape:[0,'Quality escape',[6,7,2,0,16,4,3]],
 outage:[1,'Service outage',[8,9,11,2,7,10,16,4]],disruption:[1,'Site disruption',[8,2,15,9,10,3,16]],recovery:[1,'Recovery target at risk',[9,7,8,11,10,16,3]],activation:[1,'Plan activation',[10,9,8,2,16,3,4]],
 cyber:[2,'Cyber incident',[12,14,11,10,16]],breach:[2,'Suspected data breach',[12,13,14,16]],physical:[2,'Physical security incident',[12,15,2,3,14,10]],
 aviation:[3,'Aviation reporting checkpoint',[18,19,20,2,21,3,5]],
 finding_l1:[3,'Regulatory findings · Level 1',[18,19,20,3,4]],
 regulatory_change:[3,'Regulatory change assessment',[18,19,20]]};
export function classify(r){
 const ds=r.domains||[],cats=(r.intake_details?.categories||[]).map(c=>c.category);
 if(ds.includes('information_security'))return [cats.includes('physical')?'physical':cats.some(x=>['sharing','disclosure'].includes(x))?'breach':'cyber'];
 const list=[];
 if(r.intake_details?.aviation||r.intake_details?.reported_aviation)list.push('aviation');
 if(ds.includes('business_continuity'))list.push(cats.includes('plan_activation')?'activation':cats.includes('recovery_target')?'recovery':cats.includes('it_outage')?'outage':'disruption');
 if(ds.includes('quality')&&cats.includes('quality_escape'))list.push('escape');
 if(ds.some(d=>['health_safety','environment'].includes(d))||!list.length)list.push(['near_miss','accident'].includes(r.report_type)?r.report_type:'incident');
 return list;
}
export function current(a,today=new Date().toISOString().slice(0,10)){return a.status==='authorised'&&!!a.authorised_at&&!!a.authorised_by&&(!a.expires_at||a.expires_at>=today)&&(!a.aviation_details?.effective||a.aviation_details.effective<=today)}
export function resolve(ids,people,site){
 const map=new Map(),missing=[];
 for(const i of ids){
 const eligible=people.filter(p=>p.org===site.organization_id&&p.sites.includes(site.id)&&(i===1?site.hse_contact_person_id===p.id:i===2?site.site_manager_person_id===p.id:p.roles.some(a=>a.key===keys[i]&&(!a.sites.length||a.sites.includes(site.id))&&(a.sites.length||!p.site||p.site===site.id))));
 if(!eligible.length)missing.push(labels[i]);
 for(const p of eligible){if(!map.has(p.email))map.set(p.email,{...p,matched:[]});map.get(p.email).matched.push(labels[i])}
 }
 return {people:[...map.values()],missing};
}