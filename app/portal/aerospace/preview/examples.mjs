import {scope, selectEvidence, sources} from "./evidence.mjs";
import {projectOccurrence} from "./occurrence-model.mjs";

export const asOf="2026-12-14";
export const testAudit={
  audits:[{id:"TEST-AUD-01",status:"planned",planned_end_at:"2026-12-10",internal_audit_selected_standards:[{internal_audit_standard_catalogue:{display_name:"AS9100"}}]}],
  actions:[{case_id:"DEMO",title:"Fixture inspection",verified_at:"2026-11-08",effectiveness_result:"effective"}],
  findings:[{aviation_grade:"Level 2",finding_reference:"TEST-F-01",linked_rca_case_id:"DEMO",audit_id:"TEST-AUD-01",status:"open"}]
};
export const testSupplier={asOf,suppliers:[{id:1,name:"Demo components",criticality:"critical"},{id:2,name:"Demo systems",criticality:"high"}],regulatoryApprovals:[{
  supplier_id:1,status:"valid",issue_date:"2026-01-01",expiry_date:"2027-06-01",next_verification:"2027-01-12",
  supplier_regulatory_verifications:[{verified_at:"2026-12-01",outcome:"verified"}]
},{
  supplier_id:2,status:"expired",issue_date:"2025-12-01",expiry_date:"2026-12-10",next_verification:"2026-12-08",
  supplier_regulatory_verifications:[{verified_at:"2025-12-01",outcome:"verified"}]
}]};
export const testPeople={asOf,people:[{id:"TEST-P01",account_status:"active"}],
  authorizations:[{person_id:"TEST-P01",status:"authorised",authorised_by:"TEST",authorised_at:"2026-01-01",expires_at:"2026-12-28"}]};
const examples=[
  [["AS9100 TEST-01","","in progress",null]],
  [["TEST-RA-01","Aviation workshop risk review","open","2026-12-10"]],
  [["TEST-MOE-01","Aircraft maintenance exposition review","current",asOf],
   ["TEST-APP-01","Part 145 approval scope review","current","2027-01-13"],
   ["TEST-PROD-01","AS9100 product traceability procedure","current","2027-01-14"]],
  [["TEST-OCC-01","Aviation occurrence · reporting checkpoint at 14:30 UTC","pending","2026-12-15T14:30:00Z"],
   ["TEST-OCC-02","Aviation occurrence · submission recorded","closed","2026-12-09"]],
  [["TEST-AST-01","Aircraft inspection bench maintenance","active","2027-02-01"]],
  [["TEST-MOC-01","Aerospace inspection process change","open","2026-12-13"]]
];
const specialist=[
  [2,"Audit plan","TEST-AUD-01","AS9100 supplier oversight audit",testAudit.audits[0].status,"2026-12-21"],
  [7,"Authorisation expiry","TEST-P01","Test inspector · scope expires",testPeople.authorizations[0].status,testPeople.authorizations[0].expires_at],
  [9,"Supplier verification","TEST-SUP-01","Demo Airframe A · next verification",testSupplier.regulatoryApprovals[0].supplier_regulatory_verifications[0].outcome,testSupplier.regulatoryApprovals[0].next_verification],
  [9,"Expired supplier approval","TEST-SUP-02","Demo Avionics B · missed verification · approval expired 10 Dec 2026",testSupplier.regulatoryApprovals[1].status,testSupplier.regulatoryApprovals[1].next_verification],
  [10,"Corrective action","TEST-CAPA-01","TEST-AUD-01 · reconcile batch records",testAudit.findings[0].status,"2026-12-11"]
];
export const exampleSources=[...sources,...specialist.map(([,label])=>({6:label}))];
export function exampleSnapshot(active){
  const results=[];
  sources.forEach(([, ,ref,title,status,date],i)=>{
    if(active!==-1&&active!==11&&!scope[active]?.includes(i))return;
    const raw=examples[i].map(([id,text,state,deadline])=>({
      id,[title]:text,[ref]:id,[status]:state,...(date?{[date]:deadline}:{})
    }));
    results.push({i,rows:selectEvidence(raw,i,active)});
  });
  specialist.forEach(([workspace,,reference,title,status,due],index)=>{
    if(workspace!==active)return;
    const i=sources.length+index;
    results.push({i,rows:[{key:reference,reference,title,status,due,source:i}]});
  });
  const demo={
    "AS9100 TEST-01":{total:10,pass:8,actions:[{reference:"Resource review",status:"open"}]},
    "TEST-RA-01":{total:4,pass:1},
    "TEST-MOC-01":{risk:"high"},
    "TEST-OCC-02":{deadline:"2026-12-09T12:00Z",reported:"2026-12-09T10:00Z"}
  };
  for(const result of results)for(const r of result.rows){
    r.executive=demo[r.reference];
    if(r.source===3){const first=r.reference==="TEST-OCC-01";r.occurrence=projectOccurrence({reference:r.reference,title:r.title,status:r.status,report_type:first?"near_miss":"incident",occurred_at:first?"2026-12-13T14:30:00Z":"2026-12-08T10:00:00Z",triaged_at:asOf,criticality:first?"high":"medium",regulatory_authority:first?"UK CAA":"EASA",regulatory_decision:"required",regulatory_due_at:first?"2026-12-15T14:30:00Z":"2026-12-09T12:00:00Z",regulatory_reported_at:first?null:"2026-12-09T10:00:00Z",regulatory_reference:first?"":"DEMO-RECEIPT"},{owner:"Fictional investigator",mine:true,communication:{accepted:first?0:1,unconfirmed:0,missing:0,available:true,records:first?0:1}});}
  }
  return {results,name:"TEST · Fictional aerospace portfolio",today:asOf,active};
}
