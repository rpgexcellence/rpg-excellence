import {PGlite} from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const db=new PGlite();const U=n=>'50000000-0000-4000-8000-'+String(n).padStart(12,'0');
const org=U(1),foreign=U(2),author=U(10),verifier=U(11),approver=U(12),recipient=U(13),outsider=U(14),foreignUser=U(15),platform=U(16),pAuthor=U(20),pVerifier=U(21),pApprover=U(22),pRecipient=U(23),pOutsider=U(24),pForeign=U(25);
await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create schema storage;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema public,auth,storage to authenticated,anon;
create table organizations(id uuid primary key,owner_id uuid);
create table organization_people(id uuid primary key,organization_id uuid,user_id uuid,account_type text,account_status text);
create table organization_person_permissions(person_id uuid,organization_id uuid,module_key text,access_level text);
create table organization_person_authorizations(person_id uuid,organization_id uuid,function_key text,status text,expires_at date);
create table portal_admins(user_id uuid,active boolean,role text);
create table controlled_documents(id uuid primary key,title text);
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint);
create table storage.objects(id uuid primary key,bucket_id text,name text);
alter table storage.objects enable row level security;
alter table controlled_documents enable row level security;
create policy legacy_shared on controlled_documents for select to authenticated using(true);
create policy old_bucket_read on storage.objects for select to authenticated,anon using(true);
grant select on controlled_documents,storage.objects to authenticated,anon;
insert into controlled_documents values('${U(100)}','Private RPG procedure');
insert into storage.objects values('${U(101)}','controlled-documents','private.pdf'),('${U(102)}','company-controlled-documents','company.pdf');
insert into storage.buckets values('controlled-documents','controlled-documents',true,null);`);
for(const [id,email]of [[author,'author@test.example'],[verifier,'verify@test.example'],[approver,'approve@test.example'],[recipient,'recipient@test.example'],[outsider,'other@test.example'],[foreignUser,'foreign@test.example'],[platform,'info@rpgexcellence.com']])await db.query('insert into auth.users values($1,$2,now())',[id,email]);
await db.query('insert into organizations values($1,$2),($3,$4)',[org,author,foreign,foreignUser]);
for(const [p,u,o]of [[pAuthor,author,org],[pVerifier,verifier,org],[pApprover,approver,org],[pRecipient,recipient,org],[pOutsider,outsider,org],[pForeign,foreignUser,foreign]])await db.query("insert into organization_people values($1,$2,$3,'system','active')",[p,o,u]);
const sql=fs.readFileSync(new URL('../supabase/migrations/20261110_company_document_management.sql',import.meta.url),'utf8');
await db.exec(sql);await db.exec(sql);
async function actor(u){await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[u]);await db.exec('set role authenticated');}
async function cmd(u,id,op,data={},company=org){await actor(u);return(await db.query('select company_document_command($1,$2,$3,$4::jsonb) id',[company,id,op,JSON.stringify(data)])).rows[0].id;}

// This PGlite instance contains entirely fictitious data and test JWT subjects.
// No actual authority acceptance, customer approval or production data is used.
import {readDraft,templateFor} from "../app/portal/aerospace/preview/exposition-builder-model.mjs";
import {baselineFor} from "../app/portal/aerospace/preview/exposition-matrix.mjs";
import {releaseEvidence} from "../app/portal/aerospace/preview/exposition-release-model.mjs";
for(const file of ["20261219095500_aviation_registered_exposition_evidence.sql","20261219211627_aviation_exposition_authoring_snapshots.sql","20261219220246_aviation_authored_exposition_release_gate.sql","20261220190000_aviation_combined_independent_review.sql","20261221073000_dms_combined_independent_review.sql"]){
 await db.exec(fs.readFileSync(new URL("../supabase/migrations/"+file,import.meta.url),"utf8"));
}
await db.exec("alter role service_role bypassrls");
const [{today,reviewDue}]=(await db.query("select current_date::text today,(current_date+365)::text as \"reviewDue\"")).rows;
for(const mode of ["separate","combined","combined_multiple"]){
const create={document_number:"UAT-MOE-DUAL-"+mode,title:"Fictional UAT MOE - NOT APPROVED",revision:"0",change_reason:"Fictitious test only",change_impact:"No operational use"};
const id=await cmd(author,null,"create",create);
const digest="a".repeat(64);
const save={...create,owner_person_id:pAuthor,distribution:"company",review_date:reviewDue,file_path:org+"/"+id+"/test/fixture.pdf",file_name:"fixture.pdf",file_sha256:digest,reviews:[{person_id:pVerifier,role:"verifier"},{person_id:pApprover,role:"approver"}],recipients:[]};
await assert.rejects(cmd(author,id,"save",{...save,reviews:[{person_id:pVerifier,role:"verifier"},{person_id:pVerifier,role:"approver"}]}),/different people/);
await assert.rejects(cmd(author,id,"save",{...save,reviews:[{person_id:pForeign,role:"verifier"}]}),/independent company users/);
// General DMS may assign the combined reviewer before linking the Studio draft.
await cmd(author,id,"save",{...save,reviews:[{person_id:pVerifier,role:"combined"}]});
await cmd(author,id,"save",save);
await actor(foreignUser);assert.equal((await db.query("select * from company_documents where id=$1",[id])).rows.length,0);
await actor(outsider);assert.equal((await db.query("select * from company_documents where id=$1",[id])).rows.length,0);
await assert.rejects(cmd(foreignUser,id,"submit"),/access denied/);
await db.exec("reset role");
const snapshots={};
for(const [i,authority] of ["UK CAA","EASA"].entries()){
 const t=templateFor(authority,"MOE"),draftId=U(200+i+(mode==="combined"?10:mode==="combined_multiple"?20:0));
 const chapters=Object.fromEntries(t.chapters.map(c=>[c.id,{body:"Fictional test procedure.",references:"Synthetic test evidence only",customerValidated:true}]));
 const payload=readDraft({authority,kind:"MOE",templateId:t.templateId,title:create.title,number:create.document_number,revision:create.revision,issue:"1",change:"Fictional UAT only",linkedDoc:id,requiredAuthorities:["UK CAA","EASA"],chapters,cover:{legalName:"Fictional UAT",principalAddress:"Fictional location",telephone:"UAT",fax:"N/A",email:"uat@example.invalid",approvalRef:"SYNTHETIC TEST",approvalState:"certificate",copyNumber:"UAT",evidence:"Synthetic fixture only",issueDate:today,revisionDate:today,validated:true}});
 assert.equal(payload.validationComplete,true);
 await db.exec("set role service_role");
 const s=(await db.query("insert into aviation_exposition_draft_snapshots(org,draft_id,snapshot_no,authority,kind,template_id,title,document_number,revision,linked_doc,change_summary,payload,created_by) values($1,$2,1,$3,'MOE',$4,$5,$6,$7,$8,$9,$10::jsonb,$11) returning *",[org,draftId,authority,t.templateId,payload.title,payload.number,payload.revision,id,payload.change,JSON.stringify(payload),author])).rows[0];
 await assert.rejects(db.query("update aviation_exposition_draft_snapshots set change_summary='tampered' where draft_id=$1",[draftId]),/permission denied/);
 snapshots[authority]=s;
 await db.exec("reset role");
}
await actor(author);await assert.rejects(db.query("select * from aviation_exposition_draft_snapshots"),/permission denied/);
await actor(foreignUser);await assert.rejects(db.query("select * from aviation_exposition_reviews"),/permission denied/);
if(mode!=="separate"){
 const assignments=mode==="combined_multiple"?[{person_id:pVerifier,role:"combined"},{person_id:pApprover,role:"combined"},{person_id:pAuthor,role:"additional_approver"}]:[{person_id:pVerifier,role:"combined"}];
 await assert.rejects(cmd(author,id,"save",{...save,reviews:[{person_id:pVerifier,role:"combined"},{person_id:pApprover,role:"approver"}]}),/combined independent route/);
 await assert.rejects(cmd(author,id,"save",{...save,reviews:[{person_id:pAuthor,role:"combined"}]}),/active independent/);
 await assert.rejects(cmd(author,id,"save",{...save,reviews:[{person_id:pForeign,role:"combined"}]}),/active independent/);
 await cmd(author,id,"save",{...save,reviews:assignments});
 await cmd(author,id,"submit");
 await assert.rejects(cmd(verifier,id,"confirm",{role:"combined",comments:"No attestation"}),/Confirm independent competence/);
 await assert.rejects(cmd(author,id,"confirm",{role:"combined",comments:"Self review",review_attestation:"yes"}),/independent|assigned/);
 await assert.rejects(cmd(outsider,id,"confirm",{role:"combined",comments:"Unassigned",review_attestation:"yes"}),/unavailable|assigned|access denied/i);
 await cmd(verifier,id,"changes_required",{role:"combined",comments:"Synthetic return"});
 await db.exec("reset role");
 assert.equal((await db.query("select status from company_documents where id=$1",[id])).rows[0].status,"draft");
 await cmd(author,id,"save",{...save,reviews:assignments});
 await cmd(author,id,"submit");
 await cmd(verifier,id,"confirm",{role:"combined",comments:"Synthetic independent verification and approval",review_attestation:"yes"});
 if(mode==="combined_multiple"){
   await assert.rejects(cmd(author,id,"confirm",{role:"additional_approver",comments:"Premature self approval"}),/independent decisions must confirm/);
   await cmd(approver,id,"confirm",{role:"combined",comments:"Synthetic second independent approval",review_attestation:"yes"});
   await assert.rejects(cmd(author,id,"release"),/approved revision/);
   await cmd(author,id,"confirm",{role:"additional_approver",comments:"Synthetic additional author approval"});
 }
 await assert.rejects(cmd(verifier,id,"release"),/author or owner/);
}else{
await cmd(author,id,"submit");
await assert.rejects(cmd(verifier,id,"confirm",{role:"verifier",comments:"Unaccepted"}),/Accept/);
await cmd(approver,id,"accept",{role:"approver"});
await assert.rejects(cmd(approver,id,"confirm",{role:"approver",comments:"Too early"}),/verifiers must confirm/);
await cmd(verifier,id,"accept",{role:"verifier"});
await cmd(verifier,id,"confirm",{role:"verifier",comments:"Synthetic independent verification"});
await cmd(approver,id,"confirm",{role:"approver",comments:"Synthetic independent approval"});
await assert.rejects(cmd(approver,id,"release"),/author or owner/);
}
await assert.rejects(cmd(author,id,"release"),/Studio exposition release held/);
await db.exec("reset role");
const doc=(await db.query("select * from company_documents where id=$1",[id])).rows[0];
assert.equal(doc.status,"approved");
const reviewRows=(await db.query("select id,role,decision,decided_by,decided_at::text,accepted_at::text from company_document_reviews where document_id=$1",[id])).rows;
assert.equal(new Set(reviewRows.map(r=>r.decided_by)).size,mode==="combined"?1:mode==="combined_multiple"?3:2);
if(mode==="combined"){assert.equal(reviewRows[0].role,"combined");assert.ok(reviewRows[0].accepted_at);}
if(mode==="combined_multiple"){assert.equal(reviewRows.find(r=>r.role==="additional_approver").decided_by,author);}
const input={releaseConfirmed:"yes",submissionRef:"SYNTHETIC SUBMISSION",independentReviewRef:"SYNTHETIC REVIEW",signatureOn:today,submittedOn:today,dispositionOn:today,approvedFileConfirmed:"yes",customerResponsibility:"yes"};
async function evidenceFor(authority,{badDigest=false,staleSnapshot=false,staleReview=false}={}){
 await db.exec("reset role");
 const baseline=baselineFor(authority,"MOE");
 const matrix={baseline:baseline.id,rows:Object.fromEntries(baseline.rows.map(r=>[r.id,{status:"mapped",section:r.section,evidence:"Synthetic test fixture"}]))};
 const evidence={scope:"SYNTHETIC",schedule:"SYNTHETIC",am:"SYNTHETIC",counter:"SYNTHETIC",mapping:"SYNTHETIC",impact:"SYNTHETIC",decision:"SYNTHETIC",effective:today,route:"Authority approval recorded",confirmed:"yes",matrix};
 evidence.releaseGate=releaseEvidence(input,evidence,doc,baseline,snapshots[authority],reviewRows,today);
 if(staleSnapshot)evidence.releaseGate.snapshotNo=0;
 if(staleReview)evidence.releaseGate.reviewDecisions[0].decidedAt="2000-01-01T00:00:00Z";
 await db.exec("set role service_role");
 await db.query("insert into aviation_exposition_reviews(org,series,doc,revision,authority,author_id,digest,evidence) values($1,$2,$3,$4,$5,$6,$7,$8::jsonb)",[org,doc.series_id,id,doc.revision,authority,author,badDigest?"b".repeat(64):digest,JSON.stringify(evidence)]);
 await db.exec("reset role");
}
await evidenceFor("UK CAA");
await assert.rejects(cmd(author,id,"release"),/EASA requires current scope|Studio exposition release held/);
await evidenceFor("EASA",{badDigest:true});
await assert.rejects(cmd(author,id,"release"),/release held/i);
await evidenceFor("EASA",{staleSnapshot:true});
await assert.rejects(cmd(author,id,"release"),/complete file-specific submission/);
await evidenceFor("EASA",{staleReview:true});
await assert.rejects(cmd(author,id,"release"),/independent review decisions changed/);
await evidenceFor("EASA");
await cmd(author,id,"release");
await db.exec("reset role");
assert.equal((await db.query("select status from company_documents where id=$1",[id])).rows[0].status,"current");
assert.equal((await db.query("select count(distinct authority)::int n from aviation_exposition_reviews where doc=$1 and ready and digest=$2",[id,digest])).rows[0].n,2);
await actor(foreignUser);assert.equal((await db.query("select * from company_documents where id=$1",[id])).rows.length,0);
}
console.log("PASS isolated DMS: single and multiple independent approvals plus additional author approval, distinct test identities, tenant isolation, immutable snapshots, review order, absent second authority, stale digest, stale snapshot, stale review and positive dual-authority synthetic release.");
await db.close();

