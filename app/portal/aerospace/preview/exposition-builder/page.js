"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {getAuthoringWorkspace,openAuthoringDraft,saveAuthoringDraft} from "../exposition-builder-actions";
import {templateFor,emptyChapter,chapterState,draftProgress,chapterValidated,validationProgress,upgradeDraft} from "../exposition-builder-model.mjs";
import {COVER_FIELDS,coverMissing,coverValidated,emptyCover} from "../exposition-cover-model.mjs";
import {draftHtml,generateDraftPdf,generateControlledReviewPdf,canExportControlledReview} from "../exposition-builder-export.mjs";
import styles from "./builder.module.css";

const start=(authority="UK CAA",kind="MOE")=>({authority,kind,templateId:templateFor(authority,kind).templateId,title:kind==="MOE"?"Maintenance Organisation Exposition":"Production Organisation Exposition",number:"",issue:"1",revision:"0",linkedDoc:null,requiredAuthorities:[authority],change:"Initial working draft",cover:emptyCover(),chapters:{}});
const stateText={"drafted":"Drafted","proposed-na":"Proposed N/A","unwritten":"Not written"};
function dl(content,type,name){
 const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
export default function AuthoringPage(){
 const [workspace,W]=useState(null),[form,F]=useState(null),[saved,S]=useState(null),[hist,H]=useState([]),[chapter,C]=useState("0.3"),[filter,Q]=useState(""),[statusFilter,T]=useState("all"),[dirty,D]=useState(false),[busy,B]=useState(false),[message,M]=useState(""),[error,E]=useState(false);
 const template=form&&templateFor(form.authority,form.kind,form.templateId),progress=template&&draftProgress(template,form.chapters),active=template?.chapters.find(c=>c.id===chapter)||template?.chapters[0],v=active?(form.chapters[active.id]||emptyChapter()):null;
 const validation=template&&validationProgress(template,form.chapters);
 const historical=!!saved&&hist.length>0&&saved.snapshot_no!==hist[0].snapshot_no;
 const controlledReviewReady=!!(saved&&!historical&&!dirty&&canExportControlledReview(saved)&&workspace?.documents.some(d=>d.id===saved.linked_doc&&d.document_number===saved.document_number&&d.revision===saved.revision&&d.kind===saved.kind));
 const outdated=!!form&&form.templateId!==templateFor(form.authority,form.kind)?.templateId,locked=historical||outdated||!workspace?.canAuthor,cover=form?.cover||emptyCover();
 function upgrade(){if(historical||busy||!outdated)return;F(f=>upgradeDraft(f));D(true);tell("Current template prepared. Save the new working snapshot before recording validation; previous snapshots are preserved.")}
 function updateCover(key,val){F(f=>({...f,cover:{...emptyCover(),...f.cover,[key]:val,...(key==="validated"?{}:{validated:false})},...(key==="validated"?{}:{chapters:Object.fromEntries(Object.entries(f.chapters).map(([id,c])=>[id,{...c,customerValidated:false}]))})}));D(true)}
 function tell(msg,err=false){M(msg);E(err)}
 async function loadIndex(){try{W(await getAuthoringWorkspace())}catch{tell("Unable to load the authorised draft register. Refresh or check your access.",true)}}
 useEffect(()=>{loadIndex()},[]);
 function canLeave(){return !dirty||window.confirm("Discard unsaved changes to this working draft?")}
 function newDraft(){if(!workspace?.canAuthor||!canLeave())return;F(start());S(null);H([]);C("0.3");Q("");T("all");D(true);tell("New unpublished draft. Select the profile and enter its document identity.")}
 async function open(id,version=null){if(busy||!canLeave())return;B(true);try{const r=await openAuthoringDraft(id,version);S(r.snapshot);F({...r.snapshot.payload,change:""});H(r.history);C("0.3");Q("");T("all");D(false);tell("Opened saved snapshot "+r.snapshot.snapshot_no)}catch{tell("Unable to open authorised snapshot.",true)}finally{B(false)}}
 function update(key,val){F(f=>({...f,[key]:val,...(["number","title","issue","revision","requiredAuthorities"].includes(key)?{cover:{...emptyCover(),...f.cover,validated:false},chapters:Object.fromEntries(Object.entries(f.chapters).map(([id,c])=>[id,{...c,customerValidated:false}]))}:{})}));D(true)}
 function profile(authority,kind){if(saved||authority===form.authority&&kind===form.kind)return;if(Object.keys(form.chapters).length&&!window.confirm("Switching profile clears this draft's chapter content. Continue?"))return;F({...start(authority,kind),number:form.number,issue:form.issue,revision:form.revision});C("0.3");Q("");T("all");D(true)}
 function amend(key,value){F(f=>({...f,chapters:{...f.chapters,[active.id]:{...emptyChapter(),...f.chapters[active.id],[key]:value,...(key==="customerValidated"?{}:{customerValidated:false})}}}));D(true)}
 function linkDoc(id){const d=workspace.documents.find(x=>x.id===id&&x.kind===form.kind);F(f=>({...f,linkedDoc:d?.id||null,cover:{...emptyCover(),...f.cover,validated:false},...(d?{number:d.document_number,revision:d.revision,title:d.title}:{}),chapters:Object.fromEntries(Object.entries(f.chapters).map(([id,c])=>[id,{...c,customerValidated:false}]))}));D(true)}
 async function save(){if(busy||locked||!form)return;B(true);tell("Saving unpublished snapshot…");
 try{const result=await saveAuthoringDraft(saved?.draft_id||null,saved?.snapshot_no||0,form);if(!result.ok){tell(result.error,true);return}
  S(result.snapshot);F({...result.snapshot.payload,change:""});H(result.history);D(false);
  W(w=>({...w,drafts:[result.snapshot,...w.drafts.filter(x=>x.draft_id!==result.snapshot.draft_id)]}));tell("Snapshot "+result.snapshot.snapshot_no+" saved. No DMS release or regulatory approval has been recorded.");
 }catch{tell("Save could not be confirmed. Refresh the draft register before retrying.",true)}finally{B(false)}}
 async function exportPdf(){if(!saved||dirty||busy)return;B(true);tell("Generating the saved draft PDF…");try{
  const out=await generateDraftPdf(saved,workspace.name);dl(out.bytes,"application/pdf",filename()+".pdf");tell("Draft PDF exported: "+out.pageCount+" pages, with generated contents and a page register covering every page.");
 }catch(e){tell("PDF export failed. "+String(e.message||"Use the HTML export for Unicode text."),true)}finally{B(false)}}
 async function exportControlledReview(){
  if(!controlledReviewReady||busy)return;B(true);tell("Checking the current saved snapshot and DMS draft…");
  try{
   const [current,index]=await Promise.all([openAuthoringDraft(saved.draft_id),getAuthoringWorkspace()]);
   if(current.snapshot.snapshot_no!==saved.snapshot_no||!canExportControlledReview(current.snapshot)||!index.documents.some(d=>d.id===current.snapshot.linked_doc&&d.document_number===current.snapshot.document_number&&d.revision===current.snapshot.revision&&d.kind===current.snapshot.kind))throw Error("The linked DMS draft or latest validation has changed. Reopen the current authoring draft before exporting.");
   const out=await generateControlledReviewPdf(current.snapshot,index.name);dl(out.bytes,"application/pdf",filename("CONTROLLED-REVIEW")+".pdf");
   tell("Controlled review copy exported: "+out.pageCount+" pages. Upload the exact file to the linked DMS draft. Independent review, signature, applicable authority disposition and controlled release remain required.");
  }catch(e){tell("Controlled review export failed. "+String(e.message||"Reopen the current draft."),true)}finally{B(false)}
 }
 function filename(suffix="DRAFT"){return (saved.document_number+"-rev-"+saved.revision+"-"+saved.authority+"-snapshot-"+saved.snapshot_no+"-"+suffix).replace(/[^\w.-]+/g,"_")}
 function exportHtml(){if(!saved||dirty||busy)return;try{dl(draftHtml(saved,workspace.name),"text/html;charset=utf-8",filename()+".html");tell("Unicode HTML draft exported. The PDF is required for the generated page register.")}catch(e){tell(e.message,true)}}
 const navChapters=template?.chapters.filter(c=>[c.id,c.title,...c.clauses].join(" ").toLowerCase().includes(filter.trim().toLowerCase())&&(statusFilter==="all"||(statusFilter==="awaiting-validation"?!chapterValidated(form.chapters[c.id]):chapterState(form.chapters[c.id])===statusFilter)))||[];
 return <main className={styles.shell}>
 <div className={styles.top}><Link href="/portal/aerospace/preview?workspace=3">← Expositions &amp; Manuals</Link><Link href="/portal/documents?section=register">Document Control ↗</Link></div>
 <header className={styles.hero}><div><p>AEROSPACE · CONTROLLED DRAFT AUTHORING</p><h1>MOE &amp; POE Authoring Studio</h1><p>Create and revise authority-specific working drafts, then export a controlled-page preview for independent review.</p></div><button className={styles.primary} disabled={!workspace?.canAuthor||busy} onClick={newDraft}>+ New manual draft</button></header>
 {message&&<div className={error?styles.error:styles.notice} role="status">{message}</div>}
 {!workspace?<p>{error?"The authoring register could not be opened.":"Loading authorised drafts…"}</p>:<>
 <section className={styles.register}><h2>Draft register <span>{workspace.drafts.length}</span></h2>
 {!workspace.drafts.length?<p>No authorised authoring drafts available.</p>:<div className={styles.scroll}><table><thead><tr>{["Document","Profile","Revision","Snapshot","Last saved",""].map((x,i)=><th key={i}>{x}</th>)}</tr></thead><tbody>{workspace.drafts.map(d=><tr key={d.draft_id} className={saved?.draft_id===d.draft_id?styles.selected:""}><td><b>{d.document_number}</b><small>{d.title}</small></td><td>{d.authority} · {d.kind}</td><td>{d.revision}</td><td>{d.snapshot_no}</td><td>{d.created_at.slice(0,10)}</td><td><button disabled={busy} onClick={()=>open(d.draft_id)}>Open draft</button></td></tr>)}</tbody></table></div>}</section>
 {form&&template&&<div className={styles.work}>
 <section className={styles.meta}><div className={styles.heading}><div><h2>{form.kind} · {form.authority}</h2><p>{template.outline}</p></div><span className={styles.draft}>{historical?"HISTORICAL SNAPSHOT":outdated?"LEGACY TEMPLATE":dirty?"UNSAVED WORKING DRAFT":"SAVED WORKING DRAFT"}</span></div>
 {outdated&&<div className={styles.notice}><b>Historical template</b><p>Existing snapshot exports remain unchanged. Upgrade the latest snapshot before editing or using it in a current release assessment. All customer validations must be performed again.</p>{!historical&&<button disabled={busy} onClick={upgrade}>Prepare current template upgrade</button>}</div>}
 <div className={styles.grid}>
 <label>Authority<select disabled={!!saved||busy} value={form.authority} onChange={e=>profile(e.target.value,form.kind)}><option>UK CAA</option><option>EASA</option></select></label>
 <label>Approval scope<select disabled={locked||busy} value={(form.requiredAuthorities||[form.authority]).length===2?"dual":"single"} onChange={e=>update("requiredAuthorities",e.target.value==="dual"?["UK CAA","EASA"]:[form.authority])}><option value="single">{form.authority} only</option><option value="dual">UK CAA and EASA</option></select></label>
 <label>Exposition type<select disabled={!!saved||busy} value={form.kind} onChange={e=>profile(form.authority,e.target.value)}><option>MOE</option><option>POE</option></select></label>
 <label>Document number<input maxLength={60} disabled={locked||busy} value={form.number} onChange={e=>update("number",e.target.value)}/></label>
 <label>Manual title<input maxLength={160} disabled={locked||busy} value={form.title} onChange={e=>update("title",e.target.value)}/></label>
 <label>Issue<input maxLength={20} disabled={locked||busy} value={form.issue} onChange={e=>update("issue",e.target.value)}/></label>
 <label>Revision<input maxLength={20} disabled={locked||busy} value={form.revision} onChange={e=>update("revision",e.target.value)}/></label>
 <label className={styles.wide}>Link existing DMS draft (required for controlled release)<select disabled={locked||busy} value={form.linkedDoc||""} onChange={e=>linkDoc(e.target.value)}><option value="">Unlinked authoring draft</option>{form.linkedDoc&&!workspace.documents.some(d=>d.id===form.linkedDoc)&&<option value={form.linkedDoc}>Previously linked DMS record (not currently available)</option>}{workspace.documents.filter(d=>d.kind===form.kind).map(d=><option key={d.id} value={d.id}>{d.document_number} · Rev {d.revision} · {d.title}</option>)}</select></label>
 {form.linkedDoc&&<Link href={"/portal/documents/"+form.linkedDoc}>Open linked controlled document ↗</Link>}
 <label className={styles.wide}>Snapshot change summary<textarea rows={2} maxLength={500} disabled={locked||busy} value={form.change} onChange={e=>update("change",e.target.value)} placeholder="Describe what changed in this draft snapshot"/></label>
 </div>
 {!outdated&&<section className={styles.source}>
 <h2>Document identity and submission cover</h2><p>Enter the actual organisation details and evidence. For an initial application, record the application reference, not an invented approval number. This does not establish regulatory approval.</p>
 <div className={styles.grid}>
 {COVER_FIELDS.map(([key,label,max])=><label key={key} className={key==="principalAddress"||key==="evidence"?styles.wide:undefined}>{label}{key==="principalAddress"||key==="evidence"?<textarea rows={2} maxLength={max} disabled={locked||busy} value={cover[key]} onChange={e=>updateCover(key,e.target.value)}/>:<input maxLength={max} disabled={locked||busy} value={cover[key]} onChange={e=>updateCover(key,e.target.value)}/>}</label>)}
 <label>Approval reference status<select disabled={locked||busy} value={cover.approvalState} onChange={e=>updateCover("approvalState",e.target.value)}><option value="">Not recorded</option><option value="certificate">Existing approval certificate</option><option value="initial_application">Initial application; approval pending</option></select></label>
 <label>Issue date<input type="date" disabled={locked||busy} value={cover.issueDate} onChange={e=>updateCover("issueDate",e.target.value)}/></label>
 <label>Revision date<input type="date" disabled={locked||busy} value={cover.revisionDate} onChange={e=>updateCover("revisionDate",e.target.value)}/></label>
 </div>
 <label className={styles.checkbox}><input type="checkbox" disabled={locked||busy||saved&&saved.template_id!==form.templateId||coverMissing(cover).length>0} checked={coverValidated(cover)} onChange={e=>updateCover("validated",e.target.checked)}/> I have checked the cover identity against the actual certificate or application and objective evidence.</label>
 <small>{coverMissing(cover).length?"Outstanding cover fields: "+coverMissing(cover).join("; "):coverValidated(cover)?"Identity validation recorded; independent review still required.":"Identity validation outstanding."}</small>
 </section>}
 <div className={styles.source}><b>{template.reg}</b><p><a target="_blank" rel="noreferrer" href={template.url}>{template.guidance} ↗</a></p><small>Guidance-based drafting scaffold; confirm applicability and additional subclauses, supplements and source currency. It does not generate verified operational procedures. The customer is responsible for confirming applicability, supplying objective evidence, validating procedures and obtaining any required authority approvals.</small></div></section>
 <div className={styles.metrics}>{[[progress.total,"Authorable chapters"],[progress.drafted,"Drafted"],[progress.proposedNA,"Proposed N/A"],[progress.unwritten,"Not written"],[validation.validated,"Customer validated"],[validation.outstanding,"Awaiting customer validation"]].map(([n,l])=><div key={l}><strong>{n}</strong><span>{l}</span></div>)}</div>
 <section className={styles.editor}>
 <aside className={styles.nav}><h2>Chapter navigator</h2><small>0.1 Contents and 0.2 draft page register are generated on PDF export.</small><input aria-label="Search chapters" placeholder="Find chapter or clause…" value={filter} onChange={e=>Q(e.target.value)}/><select aria-label="Chapter state filter" value={statusFilter} onChange={e=>T(e.target.value)}><option value="all">All chapters</option><option value="unwritten">Not written</option><option value="drafted">Drafted</option><option value="proposed-na">Proposed N/A</option><option value="awaiting-validation">Awaiting customer validation</option></select><div className={styles.chapterList}>{navChapters.map(c=><button key={c.id} className={active.id===c.id?styles.active:""} onClick={()=>C(c.id)}><span><b>{c.id}</b> {c.title}</span><small className={styles[chapterState(form.chapters[c.id])]}>{chapterValidated(form.chapters[c.id])?"Customer validated":stateText[chapterState(form.chapters[c.id])]}</small></button>)}</div></aside>
 <article className={styles.body}><div className={styles.heading}><h2>{active.id} {active.title}</h2><span className={styles.draft}>{stateText[chapterState(v)]}</span></div>
 {active.clauses.length?<div className={styles.clauses}>{active.clauses.map(c=><span key={c}>{c}</span>)}</div>:<p className={styles.muted}>Supporting guidance topic. Confirm the applicable detailed regulations and AMC/GM.</p>}
 <p className={styles.prompt}>Describe your organisation's actual arrangement: accountable role, steps and responsibilities, timing, records, evidence and escalation. Use controlled references where detailed procedures are held separately.</p>
 {active.conditional&&<label className={styles.checkbox}><input type="checkbox" disabled={locked||busy} checked={v.proposedNA} onChange={e=>amend("proposedNA",e.target.checked)}/> Propose not applicable (requires scope rationale and independent verification)</label>}
 <label>Working procedure text<textarea className={styles.text} rows={14} maxLength={12000} disabled={locked||busy||v.proposedNA} value={v.body} onChange={e=>amend("body",e.target.value)} placeholder="Write your organisation-specific procedure or summary here…"/></label>
 <label>Controlled cross-references and evidence<textarea rows={4} maxLength={1500} disabled={locked||busy} value={v.references} onChange={e=>amend("references",e.target.value)} placeholder="Document number, revision, section, register or evidence record"/></label>
 <label>Applicability rationale / review notes<textarea rows={4} maxLength={1500} disabled={locked||busy} value={v.rationale} onChange={e=>amend("rationale",e.target.value)} placeholder="If proposed N/A, explain the scope and evidence; otherwise note matters requiring review"/></label>
 <div className={styles.source}><b>Customer validation</b><p>Verify the actual arrangement against all applicable regulatory requirements and guidance. Provide controlled objective evidence references above, including the basis for any proposed N/A.</p>
 <label className={styles.checkbox}><input type="checkbox" disabled={locked||busy||saved&&saved.template_id!==form.templateId||!v.references.trim()||chapterState(v)==="unwritten"} checked={chapterValidated(v)} onChange={e=>amend("customerValidated",e.target.checked)}/> I have validated this chapter against our organisation's actual arrangements and supporting evidence. Independent verification is still required.</label>
 <small>Editing a chapter or changing the document identity clears the customer validation for the affected content.</small></div>
 <div className={styles.pager}><button disabled={template.chapters[0].id===active.id} onClick={()=>C(template.chapters[template.chapters.indexOf(active)-1].id)}>← Previous</button><button disabled={template.chapters.at(-1).id===active.id} onClick={()=>C(template.chapters[template.chapters.indexOf(active)+1].id)}>Next →</button></div>
 </article></section>
 <section className={styles.release}><div><h2>Draft snapshot &amp; export</h2><p>Save an immutable working snapshot before export. PDF includes its actual contents and draft page register. Export does not establish an effective issue, release or regulator approval.</p><p><b>Controlled review copy:</b> available only for the latest saved linked draft with every chapter and the cover customer-validated. It has a release-status warning on each page, not an approval stamp. Complete the detailed clause evidence review, obtain required signatures and submit the exact controlled revision to the applicable authority. If the file changes, re-establish the applicable file-specific review and release evidence.</p><p><b>Release pathway:</b> customer validation → DMS independent verification and internal approval (one combined reviewer or separate roles) → signed Accountable Manager evidence → submit to the applicable authority (both for dual scope) → record approval or authorised amendment disposition in Expositions &amp; Manuals → DMS controlled release. Submission is performed by the customer.</p>{dirty&&<small>Unsaved changes: save before export.</small>}{historical&&<small>Historical snapshot is read-only. Reopen the latest to edit.</small>}</div>
 <div className={styles.buttons}><button className={styles.primary} disabled={busy||locked||!dirty} onClick={save}>{busy?"Working…":"Save draft snapshot"}</button><button disabled={busy||!saved||dirty} onClick={exportPdf}>Export draft PDF</button><button disabled={busy||!controlledReviewReady} onClick={exportControlledReview}>Export controlled review PDF</button><button disabled={busy||!saved||dirty} onClick={exportHtml}>Export Unicode HTML</button></div></section>
 {hist.length>0&&<section className={styles.register}><h2>Snapshot history</h2><p>Recorded drafting changes, not regulatory approval history.</p><div className={styles.scroll}><table><thead><tr><th>Snapshot</th><th>Revision</th><th>Saved UTC</th><th>Change summary</th><th></th></tr></thead><tbody>{hist.map(h=><tr key={h.snapshot_no}><td>{h.snapshot_no}</td><td>{h.revision}</td><td>{h.created_at}</td><td>{h.change_summary}</td><td><button disabled={busy} onClick={()=>open(saved.draft_id,h.snapshot_no)}>{saved.snapshot_no===h.snapshot_no?"Viewing":"Open"}</button></td></tr>)}</tbody></table></div></section>}
 </div>}</>}
 </main>
}


