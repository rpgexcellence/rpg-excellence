import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "../../../../lib/supabase/server";

export const dynamic = "force-dynamic";
async function supplierContext(id) {
  const db = await createClient();
  const {data:{user}} = await db.auth.getUser();
  if (!user) redirect("/portal/login");
  const {data:supplier,error} = await db.from("suppliers").select("id,legal_name,organization_id,owner_id").eq("id",id).eq("owner_id",user.id).maybeSingle();
  if(error) throw new Error(error.message);
  if(!supplier) notFound();
  return {db,user,supplier};
}
async function addApproval(fd) {
  "use server";
  const {db,user,supplier} = await supplierContext(String(fd.get("supplier_id")));
  const fields = Object.fromEntries(["authority","framework","approval_reference","approved_entity","scope","limitations"].map(k=>[k,String(fd.get(k)||"").trim()]));
  if(["authority","framework","approval_reference","approved_entity","scope"].some(k=>!fields[k])) throw new Error("Complete all required approval fields.");
  const {error} = await db.from("supplier_regulatory_approvals").insert({...fields,supplier_id:supplier.id,organization_id:supplier.organization_id,owner_id:user.id,status:"unverified",issue_date:fd.get("issue_date")||null,expiry_date:fd.get("expiry_date")||null,next_verification:fd.get("next_verification")||null});
  if(error) throw new Error(error.message);
  revalidatePath("/portal/suppliers/regulatory");
  redirect("/portal/suppliers/regulatory?id="+supplier.id);
}
async function addCapability(fd) {
  "use server";
  const {db,user,supplier}=await supplierContext(String(fd.get("supplier_id")));
  const approvalId=String(fd.get("approval_id")||"");
  const siteId=String(fd.get("site_id")||"");
  const {data:approval,error:ae}=await db.from("supplier_regulatory_approvals").select("id").eq("id",approvalId).eq("supplier_id",supplier.id).eq("organization_id",supplier.organization_id).eq("owner_id",user.id).maybeSingle();
  if(ae||!approval) throw new Error("Approval not available.");
  const {data:site,error:se}=await db.from("supplier_sites").select("id").eq("id",siteId).eq("supplier_id",supplier.id).eq("organization_id",supplier.organization_id).eq("owner_id",user.id).maybeSingle();
  if(se||!site) throw new Error("Select an existing supplier site.");
  const capability=String(fd.get("capability")||"").trim();
  if(!capability) throw new Error("Capability is required.");
  const {error}=await db.from("supplier_regulatory_capabilities").insert({approval_id:approval.id,site_id:site.id,capability,rating:String(fd.get("rating")||"").trim(),limitations:String(fd.get("limitations")||"").trim()});
  if(error) throw new Error(error.message);
  revalidatePath("/portal/suppliers/regulatory");
  redirect("/portal/suppliers/regulatory?id="+supplier.id);
}
async function verifyApproval(fd) {
  "use server";
  const {db,supplier}=await supplierContext(String(fd.get("supplier_id")));
  const approvalId=String(fd.get("approval_id")||"");
  const {data:approval,error:lookupError}=await db.from("supplier_regulatory_approvals").select("id").eq("id",approvalId).eq("supplier_id",supplier.id).eq("organization_id",supplier.organization_id).maybeSingle();
  if(lookupError||!approval) throw new Error("Approval unavailable.");
  const {error}=await db.rpc("rpg_verify_supplier_approval",{p_approval_id:approval.id,p_outcome:String(fd.get("outcome")||""),p_evidence:String(fd.get("evidence")||"").trim(),p_notes:String(fd.get("notes")||"").trim(),p_next_verification:fd.get("next_verification")||null});
  if(error) redirect("/portal/suppliers/regulatory?id="+supplier.id+"&verification=failed");
  revalidatePath("/portal/suppliers/regulatory");
  redirect("/portal/suppliers/regulatory?id="+supplier.id+"&verification=success");
}
async function addSurveillance(fd) {
  "use server";
  const {db,user,supplier}=await supplierContext(String(fd.get("supplier_id")));
  const {data:approval,error:lookupError}=await db.from("supplier_regulatory_approvals").select("id").eq("id",String(fd.get("approval_id"))).eq("supplier_id",supplier.id).eq("organization_id",supplier.organization_id).eq("owner_id",user.id).maybeSingle();
  if(lookupError||!approval) throw new Error("Approval unavailable.");
  const activity=String(fd.get("activity")||"").trim(), due_date=String(fd.get("due_date")||"");
  if(!activity||!/^\d{4}-\d{2}-\d{2}$/.test(due_date)) throw new Error("Activity and due date required.");
  const {error}=await db.from("supplier_regulatory_surveillance").insert({approval_id:approval.id,activity,due_date,status:"planned"});
  if(error) throw new Error(error.message);
  revalidatePath("/portal/suppliers/regulatory");
  redirect("/portal/suppliers/regulatory?id="+supplier.id);
}
async function updateSurveillance(fd) {
  "use server";
  const {db,user,supplier}=await supplierContext(String(fd.get("supplier_id")));
  const {data:approval,error:ae}=await db.from("supplier_regulatory_approvals").select("id").eq("id",String(fd.get("approval_id"))).eq("supplier_id",supplier.id).eq("organization_id",supplier.organization_id).eq("owner_id",user.id).maybeSingle();
  if(ae||!approval) throw new Error("Approval unavailable.");
  const id=String(fd.get("surveillance_id")||"");
  const {data:record,error:re}=await db.from("supplier_regulatory_surveillance").select("id,status").eq("id",id).eq("approval_id",approval.id).maybeSingle();
  if(re||!record) throw new Error("Surveillance activity unavailable.");
  const status=String(fd.get("status")||""), evidence_reference=String(fd.get("evidence_reference")||"").trim();
  const allowed={planned:["in_progress","completed","cancelled"],in_progress:["completed","cancelled"]};
  if(!allowed[record.status]?.includes(status)) throw new Error("Invalid surveillance status transition.");
  if(["completed","cancelled"].includes(status)&&!evidence_reference) throw new Error("Completion evidence or cancellation rationale required.");
  const {data:updated,error}=await db.from("supplier_regulatory_surveillance").update({status,evidence_reference:evidence_reference||null}).eq("id",id).eq("approval_id",approval.id).eq("status",record.status).select("id").maybeSingle();
  if(error||!updated) throw new Error("Surveillance update failed or record changed. Reload and retry.");
  revalidatePath("/portal/suppliers/regulatory");
  redirect("/portal/suppliers/regulatory?id="+supplier.id);
}
export default async function RegulatoryPage({searchParams}) {
  const {id,verification} = await searchParams;
  if(!id) redirect("/portal/suppliers");
  const {db,supplier} = await supplierContext(id);
  const {data:approvals,error} = await db.from("supplier_regulatory_approvals").select("*,supplier_regulatory_capabilities(*),supplier_regulatory_verifications(*),supplier_regulatory_surveillance(*)").eq("supplier_id",supplier.id).eq("organization_id",supplier.organization_id).order("created_at",{ascending:false});
  if(error) throw new Error(error.message);
  const {data:sites,error:sitesError}=await db.from("supplier_sites").select("id,site_name").eq("supplier_id",supplier.id).eq("organization_id",supplier.organization_id).eq("owner_id",supplier.owner_id).order("site_name");
  if(sitesError) throw new Error(sitesError.message);
  const today = new Date().toISOString().slice(0,10);
  return <main style={{padding:24,maxWidth:1280,margin:"auto"}}>
    <Link href={"/portal/suppliers?id="+supplier.id}>← Supplier assessment</Link>
    <header style={{background:"#142b49",color:"white",padding:24,borderRadius:12,margin:"16px 0"}}><h1>Regulatory Approval &amp; Capability Register</h1><p>{supplier.legal_name} · Live authority approval records</p></header>
    {verification==="failed" && <p role="alert">Verification was rejected. Check your active regulatory verifier authorisation, evidence, notes and validity dates.</p>}{verification==="success" && <p role="status">Verification recorded successfully.</p>}
    <p>Recorded approvals: {approvals.length}. Recording an approval does not establish verified compliance or authorise supply.</p>
    {approvals.map(a=><article key={a.id} style={{border:"1px solid #94a3b8",borderRadius:10,padding:16,marginBottom:12}}><h2>{a.authority} · {a.framework}</h2><strong>{a.approval_reference}</strong><p>Entity: {a.approved_entity}</p><p>Scope: {a.scope}</p><p>Limitations: {a.limitations||"Not recorded"}</p><p>Recorded status: {a.expiry_date && a.expiry_date<today?"Expired":a.status} · Expiry: {a.expiry_date||"Not recorded"}</p><p>Next verification: {a.next_verification||"Not scheduled"}</p><p>Verification records: {a.supplier_regulatory_verifications?.length||0} · Capability records: {a.supplier_regulatory_capabilities?.length||0}</p>{(a.supplier_regulatory_capabilities||[]).map(cap=><div key={cap.id} style={{padding:12,borderTop:"1px solid #cbd5e1"}}><strong>{cap.capability}</strong><p>Site: {sites.find(s=>s.id===cap.site_id)?.site_name||"Not assigned"} · Rating: {cap.rating||"Not recorded"}</p><p>Limitations: {cap.limitations||"Not recorded"}</p></div>)}{sites.length ? <details><summary>Add site capability</summary><form action={addCapability} style={{display:"grid",gap:8,padding:12}}><input type="hidden" name="supplier_id" value={supplier.id}/><input type="hidden" name="approval_id" value={a.id}/><label>Approved site <select name="site_id" required>{sites.map(s=><option key={s.id} value={s.id}>{s.site_name}</option>)}</select></label><label>Capability <input name="capability" required/></label><label>Rating <input name="rating"/></label><label>Limitations <input name="limitations"/></label><button type="submit">Save capability</button></form></details>:<p>Add a supplier site in Step 1 before recording capabilities.</p>}<details><summary>Controlled regulatory verification</summary><p>Requires active regulatory verifier authorisation. Decisions are recorded by the protected database function.</p><form action={verifyApproval} style={{display:"grid",gap:8,padding:12}}><input type="hidden" name="supplier_id" value={supplier.id}/><input type="hidden" name="approval_id" value={a.id}/><label>Outcome <select name="outcome" required><option value="verified">Verified</option><option value="restricted">Restricted</option><option value="failed">Failed</option><option value="unable_to_verify">Unable to verify</option></select></label><label>Evidence reference <input name="evidence" required/></label><label>Scope and validity assessment <textarea name="notes" required/></label><label>Next verification <input name="next_verification" type="date"/></label><button type="submit">Record verification decision</button></form>{(a.supplier_regulatory_verifications||[]).map(v=><div key={v.id}><strong>{v.outcome}</strong><p>{v.evidence_reference} · {v.notes}</p></div>)}</details><details><summary>Regulatory surveillance</summary>{(a.supplier_regulatory_surveillance||[]).map(s=><div key={s.id} style={{padding:8,borderTop:"1px solid #cbd5e1"}}><strong>{s.activity}</strong><p>Due: {s.due_date} · {s.status} {s.due_date<today && ["planned","in_progress"].includes(s.status)?"· OVERDUE":""}</p><p>{s.evidence_reference||"No evidence recorded"}</p>{["planned","in_progress"].includes(s.status)&&<form action={updateSurveillance} style={{display:"grid",gap:8,padding:8}}><input type="hidden" name="supplier_id" value={supplier.id}/><input type="hidden" name="approval_id" value={a.id}/><input type="hidden" name="surveillance_id" value={s.id}/><label>Update status <select name="status" required>{s.status==="planned"&&<option value="in_progress">In progress</option>}<option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></label><label>Evidence reference or cancellation rationale <textarea name="evidence_reference" defaultValue={s.evidence_reference||""}/></label><button type="submit">Update surveillance</button></form>}</div>)}<form action={addSurveillance} style={{display:"grid",gap:8,padding:12}}><input type="hidden" name="supplier_id" value={supplier.id}/><input type="hidden" name="approval_id" value={a.id}/><label>Surveillance activity <input name="activity" required/></label><label>Due date <input type="date" name="due_date" required/></label><button type="submit">Schedule surveillance</button></form></details></article>)}
    <h2>Add authority approval</h2><form action={addApproval} style={{display:"grid",gap:12,maxWidth:800}}>
    <input type="hidden" name="supplier_id" value={supplier.id}/>
    {["authority","framework","approval_reference","approved_entity","scope","limitations"].map((k,i)=><label key={k} style={{display:"grid",gap:4}}>{["Authority (UK CAA, EASA, FAA, MAA, other)","Framework / approval type","Approval reference","Approved legal entity","Approved scope","Limitations"][i]}<input name={k} required={k!=="limitations"} style={{padding:8,border:"1px solid #94a3b8",borderRadius:5}}/></label>)}
    {["issue_date","expiry_date","next_verification"].map(k=><label key={k}>{k.replaceAll("_"," ")} <input type="date" name={k}/></label>)}
    <button type="submit" style={{background:"#142b49",color:"white",padding:12,borderRadius:6}}>Save unverified approval</button></form>
  </main>;
}
