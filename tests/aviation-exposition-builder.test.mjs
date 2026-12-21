import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const fontBytes=async()=>({regular:await readFile(new URL("../public/fonts/exposition/DejaVuSans.ttf",import.meta.url)),bold:await readFile(new URL("../public/fonts/exposition/DejaVuSans-Bold.ttf",import.meta.url))});
import {TEMPLATES,templateFor,readDraft,draftProgress,chapterState,nextSnapshotVersion,canLinkDraftDocument,documentKind} from "../app/portal/aerospace/preview/exposition-builder-model.mjs";
import {planDraftPages,wrapLines,draftHtml,generateDraftPdf} from "../app/portal/aerospace/preview/exposition-builder-export.mjs";
const make=(auth="UK CAA",kind="MOE",chapters={})=>{const t=templateFor(auth,kind);return {authority:auth,kind,templateId:t.templateId,title:"Test manual",number:"UAT-AUTHOR",issue:"1",revision:"0",change:"Initial test draft",chapters}};
const snap=(payload)=>({snapshot_no:1,created_at:"2026-12-19T20:30:00Z",payload:readDraft(payload)});
test("four independent versioned templates have unique chapter IDs and mapped primary clauses",()=>{
 assert.equal(Object.keys(TEMPLATES).length,4);assert.equal(new Set(Object.values(TEMPLATES).map(t=>t.templateId)).size,4);
 for(const t of Object.values(TEMPLATES)){assert.equal(new Set(t.chapters.map(c=>c.id)).size,t.chapters.length);assert.ok(t.chapters.length>25);assert.ok(t.chapters.some(c=>c.id==="1.1"));assert.ok(t.chapters.some(c=>c.id==="0.3"));assert.ok(!t.chapters.some(c=>["0.1","0.2"].includes(c.id)));assert.ok(t.chapters.find(c=>c.id==="1.1").clauses.some(c=>/A\.70\(a\)\(1\)|A\.143\(a\)\(1\)/.test(c)))}
 assert.ok(templateFor("UK CAA","MOE").chapters.some(c=>c.id==="2.34"));
 assert.ok(!templateFor("EASA","MOE").chapters.some(c=>c.id==="2.34"));
 assert.ok(templateFor("EASA","MOE").chapters.some(c=>c.id==="3A.10"));
 assert.ok(!templateFor("UK CAA","MOE").chapters.some(c=>c.id.startsWith("3A.")));
 assert.ok(templateFor("UK CAA","POE").chapters.some(c=>c.id==="4.8"));
 assert.ok(templateFor("EASA","POE").outline.includes("suggested structure"));
});
test("drafts start unassessed; only supported chapter content is persisted",()=>{
 const t=templateFor("UK CAA","MOE");let d=readDraft(make());assert.equal(draftProgress(t,d.chapters).unwritten,t.chapters.length);
 d=readDraft(make("UK CAA","MOE",{"1.1":{body:"Actual draft",references:"DMS-1"},"bogus":{body:"ignore"}}));
 assert.equal(d.chapters["1.1"].body,"Actual draft");assert.equal(d.chapters.bogus,undefined);assert.equal(chapterState(d.chapters["1.1"]),"drafted");
});
test("proposal N/A requires an eligible topic, rationale and no conflicting draft body",()=>{
 assert.throws(()=>readDraft(make("UK CAA","MOE",{"1.1":{proposedNA:true,rationale:"No"}})),/eligible/);
 assert.throws(()=>readDraft(make("UK CAA","MOE",{"L2.1":{proposedNA:true}})),/reason/);
 assert.throws(()=>readDraft(make("UK CAA","MOE",{"L2.1":{proposedNA:true,rationale:"Scope",body:"Procedure"}})),/remove/);
 const d=readDraft(make("UK CAA","MOE",{"L2.1":{proposedNA:true,rationale:"No line approval; confirm certificate"}}));
 assert.equal(chapterState(d.chapters["L2.1"]),"proposed-na");
});
test("invalid profile, missing identity, bad link and oversize chapter rejected",()=>{
 assert.throws(()=>readDraft({...make(),templateId:"stale"}),/outdated/);
 assert.throws(()=>readDraft({...make(),number:" "}),/required/);
 assert.throws(()=>readDraft({...make(),linkedDoc:"bad"}),/reference/);
 assert.throws(()=>readDraft(make("UK CAA","MOE",{"1.1":{body:"x".repeat(12001)}})),/exceeds/);
});
test("append-only optimistic snapshot version checks stop stale and invalid saves",()=>{
 assert.equal(nextSnapshotVersion(null,0),1);assert.equal(nextSnapshotVersion({snapshot_no:2},2),3);
 assert.throws(()=>nextSnapshotVersion({snapshot_no:2},1),/changed/);assert.throws(()=>nextSnapshotVersion(null,-1),/Invalid/);
});
test("DMS link is draft-only, same tenant and same manual category",()=>{
 const d={organization_id:"org",status:"draft",document_number:"UAT-POE",title:"Production Organisation Exposition"};
 assert.equal(documentKind(d),"POE");assert.equal(canLinkDraftDocument(d,"org","POE"),true);
 assert.equal(canLinkDraftDocument(d,"other","POE"),false);assert.equal(canLinkDraftDocument(d,"org","MOE"),false);assert.equal(canLinkDraftDocument({...d,status:"current"},"org","POE"),false);
});
test("PDF plan accounts for every actual page, including content continuation and the page register itself",()=>{
 const s=snap(make("UK CAA","MOE",{"1.1":{body:"Long draft line ".repeat(650)}}));
 const plan=planDraftPages(s,txt=>txt.length*6);assert.equal(plan.register.length,plan.pages.length);
 assert.equal(plan.pages.filter(p=>p.type==="lep").reduce((n,p)=>n+p.rows.length,0),plan.pages.length);
 for(const x of plan.toc)assert.equal(plan.pages[x.page-1].label,x.label);
 assert.ok(plan.pages.filter(p=>p.chapter==="1.1").length>1);
 assert.equal(plan.pages[0].page,1);assert.equal(plan.pages.at(-1).page,plan.pages.length);
 const lines=wrapLines("abcdef gh\n\nlongword",4,x=>x.length);assert.deepEqual(lines,["abcd","ef","gh","","long","word"]);
});
test("Unicode HTML escapes supplied active markup and labels the draft",()=>{
 const s=snap(make("EASA","POE",{"1.1":{body:"<script>alert(1)</script> £ żółć"}}));
 const h=draftHtml(s,"<unsafe>");assert.ok(h.startsWith("<!doctype html>"));assert.ok(!h.includes("<script>"));assert.ok(h.includes("&lt;script&gt;"));assert.ok(h.includes("żółć"));assert.ok(h.includes("NOT APPROVED"));
});
test("generated PDF opens and physical page count matches the computed register",async()=>{
 const {PDFDocument}=await import("pdf-lib");
 const s=snap(make("UK CAA","POE",{"1.1":{body:"Working text. ".repeat(400)}}));
 const r=await generateDraftPdf(s,"RPG Excellence",{fontBytes:await fontBytes()});const parsed=await PDFDocument.load(r.bytes);
 assert.equal(parsed.getPageCount(),r.pageCount);assert.equal(r.register.length,r.pageCount);assert.ok(r.pageCount>templateFor("UK CAA","POE").chapters.length);
});

test("embedded Unicode fonts export European languages and technical characters across draft fields",async()=>{
 const {PDFDocument,PDFName,PDFRawStream,decodePDFRawStream}=await import("pdf-lib");
 const input={...make("EASA","POE",{"1.1":{body:"próbka Δ é Łódź Ελληνικά Ж Ω µ ² ± ≤ ≥ →",references:"Dokument źródłowy – Δ",rationale:"UAT only: κίνδυνος"}}),title:"UAT POE – Δ Łódź",change:"Próba – Δ"};
 const r=await generateDraftPdf(snap(input),"UAT Łódź",{fontBytes:await fontBytes()});
 const parsed=await PDFDocument.load(r.bytes);
 assert.equal(parsed.getPageCount(),r.pageCount);
 assert.deepEqual(r.register.map(x=>x.page),Array.from({length:r.pageCount},(_,i)=>i+1));
 const fontMaps=[];
 for(const [,object] of parsed.context.enumerateIndirectObjects()){
  if(object?.get?.(PDFName.of("Type"))?.toString()!=="/Font"||object?.get?.(PDFName.of("Subtype"))?.toString()!=="/Type0")continue;
  const map=parsed.context.lookup(object.get(PDFName.of("ToUnicode")));
  assert.ok(map instanceof PDFRawStream);
  fontMaps.push(Buffer.from(decodePDFRawStream(map).decode()).toString("ascii"));
 }
 assert.equal(fontMaps.length,2);
 const all=fontMaps.join("\n").toUpperCase();
 for(const hex of ["0394","0141","00F3","00E9","0416","2264","2192"])assert.ok(all.includes(hex),"missing Unicode mapping U+"+hex);
});
test("unsupported glyph and bidirectional text fail closed rather than export changed content",async()=>{
 const bytes=await fontBytes();
 for(const [value,pattern] of [["漢字",/U\+6F22/],["UAT مرحبا",/bidirectional text/]]){
  const s=snap(make("EASA","POE",{"1.1":{body:value}}));
  await assert.rejects(()=>generateDraftPdf(s,"RPG Excellence",{fontBytes:bytes}),pattern);
  assert.ok(draftHtml(s,"RPG Excellence").includes(value));
 }
});
import {coverValidated,readCover} from "../app/portal/aerospace/preview/exposition-cover-model.mjs";
import {LEGACY_TEMPLATES,upgradeDraft,canUpgradeTemplate} from "../app/portal/aerospace/preview/exposition-builder-model.mjs";
const verifiedCover={legalName:"Fictional UAT Δ Organisation Ltd",principalAddress:"Test Way, Łódź, Poland – example only",telephone:"+00 000 000",fax:"N/A – no fax",email:"uat@example.invalid",approvalRef:"UAT-APPLICATION-ONLY",approvalState:"initial_application",copyNumber:"UAT copy",evidence:"Synthetic fixture only",issueDate:"2026-12-01",revisionDate:"2026-12-19",validated:true};
test("structured cover requires real fields, evidence and distinct chronological dates before validation",()=>{
 assert.equal(coverValidated(readCover(verifiedCover)),true);
 assert.throws(()=>readCover({...verifiedCover,evidence:""}),/substantiate/);
 assert.throws(()=>readCover({...verifiedCover,issueDate:"2026-12-31"}),/precede/);
 assert.throws(()=>readCover({...verifiedCover,revisionDate:"2026-02-30"}),/Invalid/);
 assert.throws(()=>readCover({...verifiedCover,approvalState:"approved"}),/Invalid/);
 assert.equal(coverValidated(readCover({...verifiedCover,validated:false})),false);
});
test("legacy snapshots retain original templates and contents; upgrade clears validation",()=>{
 const current=templateFor("EASA","POE"),old=LEGACY_TEMPLATES["EASA|POE"];
 const original={...make("EASA","POE"),templateId:old.templateId,chapters:{"1.1":{body:"próbka, Δ, é.",references:"UAT",customerValidated:true}}};
 const oldSnap={payload:original,snapshot_no:1,created_at:"2026-12-19T20:00:00Z"};
 assert.equal(old.chapters.length,36);
 assert.ok(planDraftPages(oldSnap,s=>s.length*5).toc.some(r=>r.label.startsWith("1.13 ")));
 assert.ok(draftHtml(oldSnap,"UAT").includes("próbka, Δ, é."));
 const upgraded=upgradeDraft(original);
 assert.equal(upgraded.templateId,current.templateId);
 assert.equal(upgraded.chapters["1.1"].body,original.chapters["1.1"].body);
 assert.equal(upgraded.chapters["1.1"].customerValidated,false);
 assert.equal(upgraded.cover.validated,false);
 assert.equal(original.chapters["1.1"].customerValidated,true);
 assert.equal(canUpgradeTemplate({...original,template_id:old.templateId},upgraded),true);
 assert.throws(()=>readDraft(original),/outdated/);
});
test("current PDF uses the revision date and preserves exact structured cover fields and draft status",async()=>{
 const input={...make("UK CAA","POE",{"1.1":{body:"próbka, Δ, é."}}),cover:verifiedCover};
 const snapshot=snap(input);
 const h=draftHtml(snapshot,"UAT");for(const value of Object.values(verifiedCover).filter(v=>typeof v==="string"&&v!=="initial_application"))assert.ok(h.includes(value));
 const result=await generateDraftPdf(snapshot,"UAT",{fontBytes:await fontBytes()});
 assert.ok(result.register.every(r=>r.date==="2026-12-19"));
 assert.equal(result.pageCount,result.register.length);
});

import {canExportControlledReview,generateControlledReviewPdf} from "../app/portal/aerospace/preview/exposition-builder-export.mjs";
function validatedReviewSnapshot(authority,kind){
 const t=templateFor(authority,kind);
 const linked="11111111-1111-4111-8111-111111111111";
 const draft=readDraft({...make(authority,kind,Object.fromEntries(t.chapters.map(c=>[c.id,{body:"Synthetic UAT procedure; not an operational exposition.",references:"UAT fixture only",customerValidated:true}]))),cover:verifiedCover,linkedDoc:linked});
 return {draft_id:"22222222-2222-4222-8222-222222222222",snapshot_no:1,created_at:"2026-12-19T20:30:00Z",payload:draft,template_id:t.templateId,authority,kind,document_number:draft.number,revision:draft.revision,linked_doc:linked};
}
test("controlled review copy refuses unvalidated identity, chapters, mismatched links and outdated templates",async()=>{
 const s=validatedReviewSnapshot("UK CAA","MOE");
 assert.equal(canExportControlledReview(s),true);
 const invalid=[
  {...s,linked_doc:null}, {...s,revision:"999"}, {...s,template_id:"legacy"},
  {...s,payload:{...s.payload,validationComplete:false}},
  {...s,payload:{...s.payload,cover:{...s.payload.cover,validated:false}}},
  {...s,payload:{...s.payload,chapters:{...s.payload.chapters,"1.1":{...s.payload.chapters["1.1"],customerValidated:false}}}},
  {...s,payload:{...s.payload,linkedDoc:"33333333-3333-4333-8333-333333333333"}}
 ];
 for(const x of invalid){assert.equal(canExportControlledReview(x),false);await assert.rejects(()=>generateControlledReviewPdf(x,"UAT"),/fully customer-validated/)}
});
test("all four controlled review profiles generate complete page-controlled PDFs; draft outputs remain marked draft",async()=>{
 const {PDFDocument}=await import("pdf-lib"), bytes=await fontBytes();
 for(const t of Object.values(TEMPLATES)){
  const s=validatedReviewSnapshot(t.authority,t.kind);
  const plan=planDraftPages(s,v=>v.length*5,{controlledReview:true});
  assert.equal(plan.pages[plan.toc[1].page-1].label,"0.2 Controlled page register");
  assert.ok(plan.pages.filter(p=>p.type==="chapter").every(p=>!p.lines.join(" ").includes("WORKING DRAFT")));
  const out=await generateControlledReviewPdf(s,"UAT",{fontBytes:bytes});
  const pdf=await PDFDocument.load(out.bytes);
  assert.match(pdf.getTitle(),/CONTROLLED REVIEW COPY/);
  assert.match(pdf.getSubject(),/verify exact-file authority disposition/);
  assert.equal(pdf.getPageCount(),out.pageCount);assert.equal(out.register.length,out.pageCount);
  assert.ok(out.register.every(r=>r.date===verifiedCover.revisionDate));
  assert.ok(planDraftPages(s,v=>v.length*5).pages.some(p=>p.lines?.some(l=>l.includes("WORKING DRAFT"))));
 }
});
