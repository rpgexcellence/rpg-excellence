import {SOURCES} from "../../../../lib/aviation-regulatory-sources.mjs";
const audit=(id,title,status,framework,date)=>({id,audit_reference:"DEMO-"+id,title,status,planned_end_at:date,internal_audit_selected_standards:[{internal_audit_standard_catalogue:{display_name:framework}}]});
export const demoMonitoringAudits={asOf:"2026-12-19",audits:[
 audit("AUD-01","Part-145 component acceptance","scheduled","UK Part 145","2026-12-08"),
 audit("AUD-02","Exposition and approved scope","in_progress","EASA Part 145","2026-12-29"),
 audit("AUD-03","Production traceability","draft","UK Part 21G",null),
 audit("AUD-04","Information security control review","scheduled","Part-IS","2027-01-06"),
 audit("AUD-05","Receiving inspection","completed","AS9100","2026-11-10")],
 findings:[{id:"DEMO-F01",audit_id:"AUD-01",finding_reference:"DEMO-NC-01",title:"Component traceability evidence",status:"open",agreed_date:"2026-12-24",closure_verified:false,linked_rca_case_id:null}]};
const row=(id,source_id,title,kind,tags,change_kind,review=null)=>({id,source_id,title:"DEMONSTRATION · "+title,publication_url:SOURCES.find(s=>s.id===source_id).url,excerpt:"Illustrative record only — not a regulatory publication or obligation.",publication_date_text:"Illustrative",publication_kind:kind,tags,change_kind,observed_at:"2026-12-19T08:00:00Z",review});
export const demoMonitor={available:true,enabled:false,sources:SOURCES,health:SOURCES.map((s,i)=>({source_id:s.id,last_attempt_at:"2026-12-19T08:00:00Z",last_success_at:i===3?"2026-12-17T08:00:00Z":"2026-12-19T08:00:00Z",status:i===3?"error":"ok",last_count:12})),total:4,rows:[
 row("DEMO-R1","easa-decisions","Maintenance AMC/GM amendment","Agency decision",["Part 145 / Maintenance"],"new"),
 row("DEMO-R2","ukcaa-ors9","Production approval guidance review","CAA decision",["Part 21 / Design & production"],"revised"),
 row("DEMO-R3","easa-npa","Information security consultation","Consultation / proposal",["Part-IS / Information security"],"new",{decision:"Monitor proposal",rationale:"Demonstration: monitor consultation; not a binding requirement.",handoff:"No handoff",reviewed_at:"2026-12-19T08:10:00Z"}),
 row("DEMO-R4","easa-ear","Continuing airworthiness listing","Consolidated guidance / rules",["Continuing airworthiness"],"baseline")
 ]};
