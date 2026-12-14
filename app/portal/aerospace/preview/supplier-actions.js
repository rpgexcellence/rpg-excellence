"use server";
import {pilotContext} from "./access";
import {getSupplierManagementBoardSnapshot} from "../../suppliers/actions";

const types=new Set(["aerospace","aviation_civil","aerospace_space","defence_military","aviation_distribution","aerospace_special_process"]);
export async function getAviationSuppliers(){
  const {org}=await pilotContext("suppliers");
  const snapshot=await getSupplierManagementBoardSnapshot();
  if(snapshot.organization.id!==org.id)throw new Error("Organisation mismatch");
  const suppliers=snapshot.suppliers.filter(s=>s.supplier_types?.some(t=>types.has(t)));
  const ids=new Set(suppliers.map(s=>s.id));
  const result={...snapshot,suppliers,canExecutiveReport:false};
  for(const key of ["reviews","actions","findings","subtiers","audits","regulatoryApprovals"]){
    result[key]=snapshot[key]?.filter(r=>ids.has(r.supplier_id))??null;
  }
  return result;
}
