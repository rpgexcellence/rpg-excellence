import {companyDocumentContext,COMPANY_DOCUMENT_BUCKET} from '../../../../../lib/company-documents';
import {createAdminClient} from '../../../../../lib/supabase/admin';
export async function GET(request,{params}){
 const {id}=await params;
 const event=new URL(request.url).searchParams.get('event');
 const {client,organization}=await companyDocumentContext();
 const missing=()=>new Response('Unavailable',{status:404});
 if(!/^[0-9a-f-]{36}$/i.test(event)||!/^[0-9a-f-]{36}$/i.test(id))return missing();
 const {data:d}=await client.from('company_documents').select('id').eq('organization_id',organization.id).eq('id',id).maybeSingle();
 if(!d)return missing();
 const {data:e}=await client.from('company_document_events').select('details').eq('organization_id',organization.id).eq('document_id',id).eq('event_type','periodic_review').eq('id',event).maybeSingle();
 if(!e?.details?.evidence)return missing();
 const {data:file}=await createAdminClient().storage.from(COMPANY_DOCUMENT_BUCKET).download([organization.id,id,'reviews',event,'evidence'].join('/'));
 if(!file)return missing();
 return new Response(file,{headers:{'Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="'+String(e.details.evidence).replace(/[^A-Za-z0-9_.-]/g,'_')+'"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}