"use client";
import {useState} from "react";
import {baselineFor,coverage,getMatrix,REVIEW_STATES,STATE_LABELS,matrixCsv} from "./exposition-matrix.mjs";
const display=x=>x||"—";
export function MatrixSummary({record}){
 const baseline=baselineFor(record.a,record.kind);
 if(!baseline)return "Select an authority";
 const counts=coverage(baseline,getMatrix(baseline,record.check));
 return counts.mapped+" / "+counts.total+" mapped";
}
function Source({baseline}){
 return <div><p><b>{baseline.reg}</b><br/><a href={baseline.url} target="_blank" rel="noreferrer">{baseline.guidance} ↗</a></p><small>Baseline {baseline.id}. Expanded candidate checklist, not exhaustive; verify source currency, approval scope, applicable AMC/GM and any additional requirements. EASA foreign MOE guidance is not a universal template for every EU approval.</small></div>;
}
export function MatrixView({record}){
 const baseline=baselineFor(record.a,record.kind);
 if(!baseline)return <article><h2>Clause assessment</h2><p>Register the applicable authority using Record evidence to start its separate matrix. No assessment has been inferred.</p></article>;
 const rows=getMatrix(baseline,record.check),counts=coverage(baseline,rows);
 function download(){const url=URL.createObjectURL(new Blob(["\uFEFF",matrixCsv(baseline,record,record.check)],{type:"text/csv;charset=utf-8"}));const link=document.createElement("a");link.href=url;link.download=(record.document_number+"-"+record.revision+"-"+record.a+"-clause-matrix").replace(/[^a-zA-Z0-9_.-]/g,"_")+".csv";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 return <article style={{marginTop:14}}><h2>{record.kind} · {record.a} · clause assessment</h2><p>{record.document_number} · Revision {record.revision} · {record.title}</p><Source baseline={baseline}/><div className="flex">
 {[[counts.total,"Baseline requirements"],[counts.mapped,"Evidence mapped"],[counts.not_applicable,"Rationale recorded"],[counts.gap,"Identified gaps"],[counts.unreviewed,"Not assessed"]].map(([n,label])=><div key={label} style={{minWidth:112,padding:"10px 14px",background:"#edf4fa",borderRadius:6}}><strong style={{display:"block",fontSize:22}}>{n}</strong><small>{label}</small></div>)}</div>
 <p className="alert">{Object.keys(rows).length?"Mapping is an evidence index — independent verification, signature and authority acceptance remain separate.":"No matching matrix for this file revision and baseline. Review from the beginning; historical evidence is not carried forward automatically."}</p>
 <div className="flex"><button onClick={download}>Export clause assessment CSV</button></div><div style={{overflowX:"auto"}}><table><thead><tr>{["Requirement and topic","Suggested reference","Assessment","Manual section","Evidence","Gap / applicability rationale"].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{baseline.rows.map(req=>{const item=rows[req.id]||{};return <tr key={req.id}><td><strong>{req.clause}</strong><small>{req.topic}</small></td><td>{req.section}</td><td><strong style={{color:item.status==="gap"?"#9c261c":item.status==="mapped"?"#00736c":"#49647a"}}>{STATE_LABELS[item.status]||STATE_LABELS.unreviewed}</strong></td><td>{display(item.section)}</td><td>{display(item.evidence)}</td><td>{display(item.rationale)}</td></tr>})}</tbody></table></div></article>;
}
function MatrixEditor({baseline,rows}){
 if(!baseline)return <p>Select the relevant authority to open the clause assessment.</p>;
 return <section><h3>Structured clause evidence</h3><Source baseline={baseline}/>
 <input type="hidden" name="matrixBaseline" value={baseline.id}/>
 <p>Open each requirement to enter its manual/DMS cross-reference. Select Gap identified and describe the missing action, or record a scope-based rationale and objective evidence where non-applicability is permitted.</p>
 {baseline.rows.map(req=>{const item=rows[req.id]||{},prefix="matrix:"+req.id+":";return <details key={req.id} style={{borderBottom:"1px solid #dce6ee",padding:"7px 0"}}><summary style={{cursor:"pointer"}}><strong>{req.clause}</strong> · {req.topic}<small>{req.section}</small></summary>
 <label>Assessment<select name={prefix+"status"} defaultValue={item.status||"unreviewed"}>{REVIEW_STATES.filter(s=>s!=="not_applicable"||req.conditional).map(s=><option key={s} value={s}>{STATE_LABELS[s]}</option>)}</select></label>
 <label>Manual section / DMS cross-reference<textarea name={prefix+"section"} maxLength={300} defaultValue={item.section||""}/></label>
 <label>Implementation evidence reference<textarea name={prefix+"evidence"} maxLength={600} defaultValue={item.evidence||""}/></label>
 <label>Gap, required action or applicability rationale<textarea name={prefix+"rationale"} maxLength={600} defaultValue={item.rationale||""}/></label>
 </details>})}
 </section>;
}
export function ExpositionReviewForm({record,fields,onSubmit,saving}){
 const [authority,setAuthority]=useState(record.a==="Unassigned"?"":record.a);
 const check=record.checks.find(x=>x.authority===authority),e=check?.match?check.evidence:{};
 const baseline=baselineFor(authority,record.kind);
 return <form onSubmit={onSubmit}><p className="alert">Saving records evidence for this revision and authority. It does not sign a statement or confer approval. For studio-authored manuals, controlled release requires the linked validated snapshot, the completed matrix and recorded regulatory disposition for every applicable authority.</p>
 <label>Authority<select required name="authority" value={authority} onChange={ev=>setAuthority(ev.target.value)}><option value="">Select authority</option><option>UK CAA</option><option>EASA</option></select><small>Save your review before switching authority; unsaved entries will be cleared.</small></label>
 <div key={authority}>
 {Object.entries(fields).map(([k,v])=><label key={k}>{v}<textarea name={k} maxLength={600} defaultValue={e[k]||""}/></label>)}
 <label>Change route<select name="route" defaultValue={e.route||""}><option value="">Pending assessment</option><option>Authority approval recorded</option><option>Approved procedure applied</option></select></label>
 <label>Effective date <input type="date" name="effective" defaultValue={e.effective||""}/></label>
 <section style={{background:"#edf4fa",padding:12,borderRadius:8}}>
 <h3>Regulatory submission and release evidence</h3>
 <p>Customer submits the manual to the applicable competent authority. This tool records evidence only; it never submits, signs or grants approval. Initial issues require approval; eligible amendments require the approved change procedure and evidence that copies were submitted. The detailed organisation-specific regulatory checklist and independent review must be referenced; this starter matrix cannot determine legal compliance.</p>
 {record.authoring?.filter(s=>s.authority===authority).map(s=><p key={s.draftId}>Linked snapshot {s.snapshotNo}: {s.progress.validated}/{s.progress.total} chapters customer validated · {s.currentTemplate?"Current template":"Upgrade required"} · {s.identityValidated?"Identity validated":"Identity validation pending"} · scope {s.scope.join(" + ")}</p>)}
 {!record.authoring?.some(s=>s.authority===authority)&&<p><b>No linked authoring snapshot for this authority.</b> Link while the DMS document remains a draft.</p>}
 <label>Independent compliance review / pre-audit evidence reference<textarea name="independentReviewRef" maxLength={600} defaultValue={e.independentReviewRef||""}/></label>
 <label>Authority submission reference and evidence<textarea name="submissionRef" maxLength={600} defaultValue={e.submissionRef||""}/></label>
 <label>Accountable Manager signature date<input type="date" name="signatureOn" defaultValue={e.signatureOn||""}/></label>
 <label>Submission date<input type="date" name="submittedOn" defaultValue={e.submittedOn||""}/></label>
 <label>Approval decision / authorised amendment disposition date<input type="date" name="dispositionOn" defaultValue={e.dispositionOn||""}/></label>
 <label><input type="checkbox" name="customerResponsibility" value="yes"/> The customer has validated detailed applicable clauses, AMC/GM, supplementary requirements, applicability and objective evidence, including N/A decisions.</label>
 <label><input type="checkbox" name="approvedFileConfirmed" value="yes"/> I verified that the attached DMS file is the exact approved or correctly notified operational revision, not the unapproved RPG working-draft export.</label>
 <label><input type="checkbox" name="releaseConfirmed" value="yes"/> Record completed release evidence for this authority after independent DMS verification, Accountable Manager endorsement and authority disposition. Unchecked saves an incomplete evidence review only.</label>
 {e.releaseGate&&<p>Previous release evidence recorded for snapshot {e.releaseGate.snapshotNo}. Reconfirm when saving a new review.</p>}
 </section>
 <MatrixEditor baseline={baseline} rows={getMatrix(baseline,check)}/>
 <label><input type="checkbox" name="confirmed" value="yes"/> I verified the original evidence for this revision and authority.</label>
 </div><button disabled={saving||!baseline} className="main">{saving?"Saving…":"Save review and matrix"}</button></form>;
}

