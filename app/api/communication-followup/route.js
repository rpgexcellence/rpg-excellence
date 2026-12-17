import {createAdminClient} from "../../../lib/supabase/admin";
import {processDue,read,directory,sendMail} from "../../../lib/communication-server";
export async function POST(req){
 const {ticket}=await req.json().catch(()=>({}))||{};
 if(typeof ticket!=='string'||!/^[a-f0-9-]{36}$/.test(ticket))return new Response(null,{status:403});
 const {data}=await createAdminClient().from('communication_wakes').delete().eq('token',ticket).gt('expires_at',new Date().toISOString()).select('token');
 if(!data?.length)return new Response(null,{status:403});
 const db=createAdminClient(),processed=await processDue(db);
 const supplierAccepted=await dispatchReviews(db).catch(()=>null);
 return Response.json({processed,supplierAccepted});
}
async function dispatchReviews(db){
 const jobs=await read(db.from('supplier_review_outbox').select('*').order('submitted_at').limit(5));
 const results=await Promise.allSettled(jobs.map(async job=>{
   const {key,organization_id:org}=job;
   const {people}=await directory(db,org);
   const current=await read(db.from('supplier_review_outbox').select('*').eq('key',key).maybeSingle());
   if(!current)return false;
   const late=current.stage==='overdue';
   const recipient=people.find(p=>late?p.user===current.actor&&p.roles.some(r=>r.key==='ims_manager'):p.user===current.owner_id);
   await read(db.from('supplier_review_receipts').upsert({key,attempted_at:new Date().toISOString()}));
   if(!recipient)return false;
   const subject=late?'Supplier review overdue':'Supplier submission ready for review';
   const body=late?'A review deadline has passed. Please follow up with the invitation owner.':'Review your submission queue at https://www.rpgexcellence.com/portal/tasks#supplier-reviews';
   const provider_id=await sendMail(recipient.email,key,'RPG Excellence | '+subject,body+'\nReview due '+new Date(current.due_at).toISOString()+' UTC.');
   if(!provider_id)return false;
   await read(db.from('supplier_review_receipts').update({provider_id}).eq('key',key));
   return true;
 }));
 return results.filter(r=>r.value).length;
}