'use server';
import { randomUUID, createHash } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createAdminClient } from '../../../lib/supabase/admin';
import { companyDocumentContext, COMPANY_DOCUMENT_BUCKET } from '../../../lib/company-documents';
const text=(f,k)=>String(f.get(k)||'').trim();
const safeName=name=>String(name).replace(/[^a-zA-Z0-9._-]/g,'_').slice(-160)||'document';
const allowedExtensions=new Set(['pdf','doc','docx','xls','xlsx','ppt','pptx','txt','csv','png','jpg','jpeg']);
function requireFormCompany(expected, organization) {
  if (expected !== organization.id) {
    throw new Error('Your document workspace changed. Reopen the form in the current workspace.');
  }
}

export async function documentCommand(expectedCompany, form) {
  const {client,organization,canAuthor}=await companyDocumentContext();
  requireFormCompany(expectedCompany, organization);
  const command=text(form,'command'),id=text(form,'document_id')||null;
  if(!canAuthor && ['create','revise','save','submit','recall','release','withdraw'].includes(command)) throw new Error('Create / edit access is required.');
  let payload={},uploadedPath=null;
  if(['create','revise'].includes(command)) for(const k of ['document_number','title','revision','document_type','standard','description','change_reason','change_impact']) payload[k]=text(form,k);
  if(command==='save') {
    const {data:d,error}=await client.from('company_documents').select('id,status').eq('id',id).eq('organization_id',organization.id).maybeSingle();
    if(error||!d||d.status!=='draft') throw new Error('The draft is unavailable.');
    for(const k of ['title','document_type','standard','description','owner_person_id','change_reason','change_impact','distribution','due_date','review_date']) payload[k]=text(form,k);
    payload.reviews=[...form.getAll('verifiers').map(person_id=>({person_id,role:'verifier'})),...form.getAll('approvers').map(person_id=>({person_id,role:'approver'})),...form.getAll('combined_reviewers').filter(Boolean).map(person_id=>({person_id,role:'combined'})),...form.getAll('additional_approvers').filter(Boolean).map(person_id=>({person_id,role:'additional_approver'}))];
    payload.recipients=form.getAll('recipients');
    const file=form.get('file');
    if(file?.size) {
      if(file.size>3*1024*1024 || !allowedExtensions.has(file.name.split('.').pop().toLowerCase())) throw new Error('Choose a supported document, spreadsheet, presentation or image up to 3 MB.');
      // Check edit authority before using privileged storage. SQL rechecks it atomically at save.
      const {data:full}=await client.from('company_documents').select('author_user_id,owner_person_id').eq('id',id).single();
      const {data:{user}}=await client.auth.getUser();
      const [{data:controller},{data:owner}]=await Promise.all([
        client.rpc('company_document_controller',{p_org:organization.id}),
        client.from('organization_people').select('user_id').eq('id',full?.owner_person_id).eq('organization_id',organization.id).maybeSingle(),
      ]);
      if(!user || !(controller||full?.author_user_id===user.id||owner?.user_id===user.id)) throw new Error('You cannot edit this draft.');
      const bytes=Buffer.from(await file.arrayBuffer());
      uploadedPath=`${organization.id}/${id}/${randomUUID()}/${safeName(file.name)}`;
      const {error:uploadError}=await createAdminClient().storage.from(COMPANY_DOCUMENT_BUCKET).upload(uploadedPath,bytes,{upsert:false,contentType:'application/octet-stream'});
      if(uploadError) throw new Error('Document upload failed. Please try again.');
      payload={...payload,file_path:uploadedPath,file_name:safeName(file.name),file_sha256:createHash('sha256').update(bytes).digest('hex')};
    }
  }
  if(['accept','confirm','changes_required','withdraw','recall'].includes(command)) payload={role:text(form,'role'),comments:text(form,'comments'),review_attestation:text(form,'review_attestation')};
  const {data:documentId,error}=await client.rpc('company_document_command',{p_org:organization.id,p_id:id,p_command:command,p_data:payload});
  if(error) {
    if(uploadedPath) await createAdminClient().storage.from(COMPANY_DOCUMENT_BUCKET).remove([uploadedPath]);
    redirect(`/portal/documents${id?`/${id}`:''}?error=${encodeURIComponent(error.message.slice(0,240))}`);
  }
  revalidatePath('/portal/documents');revalidatePath('/portal/tasks');revalidatePath('/portal');
  redirect(`/portal/documents/${documentId}?saved=${encodeURIComponent(command)}`);
}

// Shared creation and editing path: reviewer/distribution controls are available from the first draft.
export async function saveDocumentDraft(_state,form) {
 let uploadedPath=null,createdUpload=false;
 try {
  const {client,organization,user,canAuthor}=await companyDocumentContext();
  requireFormCompany(text(form,'organization_id'), organization);
  if(!canAuthor) return {error:'Create / edit access is required.'};
  const {documentDraftValues}=await import('../../../lib/document-form.mjs');
  const payload=documentDraftValues(form);
  const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const id=text(form,'document_id')||null,draftId=text(form,'draft_id'),requestId=text(form,'request_id');
  if(!UUID.test(draftId)||!UUID.test(requestId)||(id&&!UUID.test(id)))throw new Error('Reload the document form before saving.');
  if(id){
   const {data:d,error}=await client.from('company_documents').select('id,status,author_user_id,owner_person_id').eq('id',id).eq('organization_id',organization.id).maybeSingle();
   if(error||!d||d.status!=='draft')throw new Error('This draft is unavailable or has already been submitted.');
   const [{data:controller},{data:owner}]=await Promise.all([client.rpc('company_document_controller',{p_org:organization.id}),client.from('organization_people').select('user_id').eq('id',d.owner_person_id).eq('organization_id',organization.id).maybeSingle()]);
   if(!(controller||d.author_user_id===user.id||owner?.user_id===user.id))throw new Error('You cannot edit this draft.');
  }else payload.draft_id=draftId;
  const file=form.get('file');
  if(file?.size){
   if(file.size>3*1024*1024||!allowedExtensions.has(file.name.split('.').pop().toLowerCase()))throw new Error('Choose a supported file up to 3 MB.');
   const bytes=Buffer.from(await file.arrayBuffer()),hash=createHash('sha256').update(bytes).digest('hex');
   uploadedPath=`${organization.id}/${id||draftId}/${requestId}_${hash}/${safeName(file.name)}`;
   const {error:e}=await createAdminClient().storage.from(COMPANY_DOCUMENT_BUCKET).upload(uploadedPath,bytes,{upsert:false,contentType:'application/octet-stream'});
   if(e&&!(String(e.statusCode)==='409'||e.error==='Duplicate'||/already exists|duplicate/i.test(e.message||'')))throw new Error('Document upload failed. Please try again.');
   createdUpload=!e;Object.assign(payload,{file_path:uploadedPath,file_name:safeName(file.name),file_sha256:hash});
  }
  const submit=text(form,'intent')==='submit';
  const {data:documentId,error}=await client.rpc('save_company_document_draft',{p_org:organization.id,p_id:id,p_request:requestId,p_submit:submit,p_data:payload});
  if(error)throw new Error(error.message);
  revalidatePath('/portal/documents');revalidatePath('/portal/tasks');revalidatePath('/portal');
  redirect(`/portal/documents/${documentId}?saved=${submit?'submitted_for_review':'draft_saved'}`);
 }catch(error){
  if(error?.digest?.startsWith('NEXT_REDIRECT'))throw error;
  if(uploadedPath&&createdUpload)await createAdminClient().storage.from(COMPANY_DOCUMENT_BUCKET).remove([uploadedPath]);
  return {error:error.message?.slice(0,300)||'The document could not be saved.'};
 }
}

export async function recordPeriodicReview(form){
 const {client,organization,canAuthor}=await companyDocumentContext();
 requireFormCompany(text(form,'organization_id'), organization);
 const id=text(form,'id'),event=randomUUID();
 if(!canAuthor||!/^[0-9a-f-]{36}$/i.test(id))throw new Error('Document edit access required');
 const url='/portal/documents/'+id;
 const fail=message=>redirect(url+'?error='+encodeURIComponent(message));
 const payload=Object.fromEntries(['outcome','reason','months','date','revision','impact','confirm'].map(k=>[k,text(form,k)]));
 const file=form.get('evidence');
 let path;
 if(file?.size){
   const {data:d}=await client.from('company_documents').select('id').eq('id',id).eq('organization_id',organization.id).eq('status','current').maybeSingle();
   if(!d)fail('Current document unavailable.');
   if(file.size>3*1024*1024)fail('Evidence exceeds 3 MB.');
   const bytes=Buffer.from(await file.arrayBuffer());
   const ext=file.name.split('.').pop().toLowerCase();
   const signature={pdf:'255044462d',png:'89504e470d0a1a0a',jpg:'ffd8ff',jpeg:'ffd8ff'}[ext];
   if(typeof signature!=='string'||!bytes.subarray(0,8).toString('hex').startsWith(signature))fail('Choose a valid PDF, PNG or JPEG.');
   payload.evidence=safeName(file.name).slice(-160);
   path=[organization.id,id,'reviews',event,'evidence'].join('/');
   const {error}=await createAdminClient().storage.from(COMPANY_DOCUMENT_BUCKET).upload(path,bytes,{contentType:'application/octet-stream',upsert:false});
   if(error)fail('Evidence upload failed. The review was not saved.');
 }
 const {data:target,error}=await client.rpc('record_document_periodic_review',{p_org:organization.id,p_id:id,p_expected:text(form,'stamp'),p_event:event,p_data:payload});
 if(error){
   if(path&&error.code==='P0001')await createAdminClient().storage.from(COMPANY_DOCUMENT_BUCKET).remove([path]);
   fail(error.code==='P0001'?error.message:'Review could not be confirmed. Check Revision History before retrying.');
 }
 for(const route of [url,'/portal/documents','/portal/tasks','/portal','/portal/aerospace/preview'])revalidatePath(route);
 if(payload.outcome==='moc')redirect('/portal/health-safety/moc/new?review='+event);
 redirect('/portal/documents/'+target+'?saved=review_'+payload.outcome);
}

