const audit=(id,name,status)=>({id,audit_reference:id,title:name,status,internal_audit_selected_standards:[{internal_audit_standard_catalogue:{display_name:name}}]});
const audits=[audit("DEMO-AUD-1","AS9100","fieldwork"),audit("DEMO-AUD-2","EASA Part-145","completed"),audit("DEMO-AUD-3","UK CAA Part-145","completed"),audit("DEMO-AUD-4","AQAP","completed")];
const g=(framework,level,origin)=>({framework,level,origin});
const record=(id,audit_id,title,finding_type,status,agreed_date,created_at,owner,classification,capa,closed_at=null,closure_verified=false,mine=false)=>({id:"DEMO-FND-"+id,finding_reference:"DEMO-FND-"+id,audit_id,title,finding_type,status,agreed_date,created_at,responsible_owner_name:owner,aviation_grade:classification,linked_rca_case_id:capa,closed_at,closure_verified,mine});
const findings=[
record("001","DEMO-AUD-1","Aerospace batch reference mismatch","minor_nc","draft",null,"2026-12-15",null,null,null),
record("002","DEMO-AUD-2","Maintenance record traceability","minor_nc","action_in_progress","2026-12-15","2026-11-10","Compliance manager",g("EASA Part-145","2","Authority-issued"),"DEMO-8D-002"),
record("003","DEMO-AUD-3","Approved capability list reconciliation","minor_nc","action_in_progress","2027-01-08","2026-12-02","Quality manager",g("UK CAA Part-145","2","Internal provisional"),"DEMO-8D-003",null,false,true),
record("004","DEMO-AUD-1","Inspection evidence verification","major_nc","action_in_progress","2026-12-21","2026-10-22","Quality manager",null,"DEMO-8D-004",null,false,true),
record("005","DEMO-AUD-4","Contract record retention evidence","minor_nc","response_due","2026-12-22","2026-12-07","Operations lead",null,null),
record("006","DEMO-AUD-3","Regulatory approval evidence review","major_nc","response_due","2026-12-18","2026-12-11","Compliance manager",g("UK CAA Part-145","1","Authority-issued"),null),
record("007","DEMO-AUD-2","Technical records review control","minor_nc","closed","2026-12-15","2026-09-03","Compliance manager",g("EASA Part-145","2","Authority-issued"),"DEMO-8D-007","2026-12-10",true),
record("008","DEMO-AUD-1","Document distribution review","observation","closed","2026-11-19","2026-08-12","Quality manager",null,null,"2026-11-21",false,true)];
const findingCapa=[["DEMO-8D-002",4,"active"],["DEMO-8D-003",5,"active"],["DEMO-8D-004",6,"effectiveness_review"],["DEMO-8D-007",8,"closed"]].map(([id,current_discipline,status])=>({id,case_reference:id,case_type:"8d",current_discipline,status}));
export const demoFindings={audits,regulatoryFindings:findings,findingCapa,findingActions:[{case_id:"DEMO-8D-007",verified_at:"2026-12-10",effectiveness_result:"effective"}],assignmentAvailable:true,asOf:"2026-12-19"};
