"use server";
import {pilotContext} from "./access";
import {getSupplierManagementBoardSnapshot} from "../../suppliers/actions";

import {commercialAccess} from "../../../../lib/commercial-access.mjs";
import {createAdminClient} from "../../../../lib/supabase/admin";
import {INVITATION_TABLE} from "../../../../lib/supplier-invitation-store";
const types=new Set(["aerospace","aviation_civil","aerospace_space","defence_military","aviation_distribution","aerospace_special_process"]);
export async function getAviationSuppliers(){
  const {org,user}=await pilotContext("suppliers");
  const snapshot=await getSupplierManagementBoardSnapshot();
  if(snapshot.organization.id!==org.id)throw new Error("Organisation mismatch");
  const suppliers=snapshot.suppliers.filter(s=>s.supplier_types?.some(t=>types.has(t)));
  const ids=new Set(suppliers.map(s=>s.id));
  const result={...snapshot,suppliers,canExecutiveReport:false};
  for(const key of ["reviews","actions","findings","subtiers","audits","regulatoryApprovals"]){
    result[key]=snapshot[key]?.filter(r=>ids.has(r.supplier_id))??null;
  }
  if(commercialAccess(user)&&ids.size){
    try {
      const {data,error}=await createAdminClient().from(INVITATION_TABLE)
        .select("supplier_id,submitted_at,answers").eq("organization_id",org.id).eq("owner_id",user.id)
        .in("status",["submitted","reviewed"]).order("submitted_at",{ascending:false}).limit(1000);
      if(error||data.length===1000)throw new Error("Incomplete declarations");
      const seen=new Set();
      result.declaredExpiries=data.flatMap(row=>{
        if(!ids.has(row.supplier_id)||seen.has(row.supplier_id))return [];
        seen.add(row.supplier_id);
        const supplier=suppliers.find(s=>s.id===row.supplier_id);
        return (row.answers?.declarations?.approvals||[]).map(a=>({
          supplier:supplier.legal_name,scheme:a.scheme,reference:a.reference,expiry:a.expiry
        }));
      }).sort((a,b)=>(a.expiry||"z").localeCompare(b.expiry||"z"));
    }catch{result.declaredExpiries=null}
  }
  return result;
}
