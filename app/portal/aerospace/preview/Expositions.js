"use client";
import {useState} from "react";
import Link from "next/link";
import {recordExposition} from "./exposition-actions";
import {MatrixSummary,MatrixView,ExpositionReviewForm} from "./ExpositionMatrix";
import {baselineFor,coverage,getMatrix} from "./exposition-matrix.mjs";
const labels=["Register","Scope of approval","Signatures","Amendments","Staff access","Clause mapping"];
const fields={scope:"Sites, activities and limitations",schedule:"Certificate and schedule reference",am:"Signed Accountable Manager statement · reference and date",counter:"Countersignature reference or documented basis if inapplicable",mapping:"Applicable clause, manual section and implementation evidence",impact:"Change assessment / MoC reference",decision:"Authority decision or procedure and notification evidence"};
const show=x=>x||"Unverified";
export default function Expositions({data,go,refresh}){
 const [tab,T]=useState(0),[authority,A]=useState("All"),[kind,K]=useState("All"),[search,Q]=useState(""),[metric,M]=useState(0),[selected,S]=useState(""),[editing,E]=useState(false),[message,B]=useState("");
 if(!data||data.error)return <div role="status">{data?"Register unavailable. Check document access and organisation.":"Loading authorised records…"} <button onClick={refresh}>Refresh</button></div>;
 const rows=data.records.flatMap(d=>(d.authorities.length?d.authorities:["Unassigned"]).map(a=>{
 const check=d.checks.find(x=>x.authority===a),e=check?.evidence||{},current=d.status==="current",archive=["superseded","withdrawn"].includes(d.status);
 const baseline=baselineFor(a,d.kind),matrix=coverage(baseline,getMatrix(baseline,check));
 const gaps=[!baseline&&"Authority not assigned",baseline&&(matrix.unreviewed||matrix.gap)&&"Clause assessment outstanding",!check?.match&&"Revision evidence",(!e.am||!e.counter)&&"Signature evidence",!check?.ready&&"Scope or decision checks",d.authored&&!check?.evidence?.releaseGate&&"Controlled release evidence outstanding",d.distribution!=="company"&&"Distribution",(!d.review_date||d.review_date<data.today)&&"Review date",e.effective>data.today&&"Future effective date"].filter(Boolean);
 return {...d,key:d.id+a,a,check,e,current,archive,gaps};
 })).filter(r=>(authority==="All"||authority===r.a)&&(kind==="All"||kind===r.kind)&&[r.document_number,r.title,r.revision,r.e.scope,r.e.schedule,r.status].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
 const filters=[r=>true,r=>!r.archive&&r.gaps.length,r=>!r.archive&&(!r.e.am||!r.e.counter||!r.check?.match),r=>r.current&&(r.total!==r.ack||!r.total||r.distribution!=="company")];
 const list=rows.filter(filters[metric]),r=list.find(x=>x.key===selected)||list[0];
 const cols=[["Status","Review due"],["Scope","Schedule"],["AM statement","Countersignature"],["Change review","Decision"],["Distribution","Acknowledged"],["Structured matrix","Legacy mapping note"]][tab];
 function cells(x){return [[x.status,x.review_date],[x.e.scope,x.e.schedule],[x.e.am,x.e.counter],[x.e.impact,x.e.route],[x.distribution,x.total?x.ack+" / "+x.total:"No visible recipients"],[<MatrixSummary record={x}/>,x.e.mapping]][tab]}
 async function save(ev){ev.preventDefault();if(message==="Saving…")return;const v=Object.fromEntries(new FormData(ev.currentTarget));B("Saving…");try{const result=await recordExposition(r.id,v.authority,r.file_sha256,v);if(result?.ok===false){B(result.error);return}E(false);A("All");M(0);S(r.id+v.authority);B("Review recorded");refresh()}catch{B("Save unconfirmed. Refresh and check the review history before retrying.")}}
 return <div className="expoRpg">
 <style>{`
 .expoRpg{color:#102c47;font:14px/1.5 Arial,sans-serif;margin:16px auto}
 .expoRpg :is(article,aside){background:white;border:1px solid #cbdbe7;padding:18px;border-radius:10px;min-width:0}
 .expoRpg .flex{display:flex;flex-wrap:wrap;gap:9px;align-items:center;margin:12px 0}
 .expoRpg :is(button,input,select,textarea){font:inherit;border:1px solid #b8cddd;background:white;color:#103552;border-radius:6px;padding:9px;max-width:100%}
 .expoRpg button{font-weight:bold;cursor:pointer}.expoRpg button:hover,.expoRpg button[aria-pressed=true]{outline:2px solid #078680}
 .expoRpg button.main,.expoRpg nav button[aria-pressed=true]{color:white;background:#006967}
 .expoRpg .metrics button{background:linear-gradient(115deg,#0d2846,#184861);color:white;text-align:left;flex:1 1 175px;padding:16px;border-left:5px solid #3bc9bc}
 .expoRpg .metrics strong{display:block;font-size:30px}.expoRpg .split{display:grid;grid-template-columns:minmax(0,1.85fr) minmax(320px,1fr);gap:14px}
 .expoRpg table{width:100%;border-collapse:collapse;text-align:left;font-size:13px}.expoRpg :is(th,td){padding:12px 8px;border-bottom:1px solid #dce6ee;overflow-wrap:anywhere;min-width:90px}
 .expoRpg th{background:#edf4fa}.expoRpg .picked{background:#e2f6f4}.expoRpg h2{font:bold 21px Georgia;margin:6px 0 14px}.expoRpg small{display:block;color:#49647a}
 .expoRpg a{color:#006668;text-decoration:underline}.expoRpg aside{overflow-wrap:anywhere}.expoRpg p{margin:10px 0}.expoRpg .alert{background:#fff1d5;color:#7c4100;padding:10px}
 .expoRpg label{display:block;margin:10px 0}.expoRpg form :is(textarea,select){width:100%}
 @media(max-width:1050px){.expoRpg .split{grid-template-columns:1fr}}
 @media print{body *{visibility:hidden}.expoRpg aside,.expoRpg aside *{visibility:visible}.expoRpg aside{position:absolute;inset:0;height:max-content}.expoRpg aside button,.expoRpg aside form{display:none}}
 `}</style>
 <div className="flex"><button onClick={()=>go(0)}>Regulatory Compliance Intelligence</button><button aria-pressed>Expositions &amp; Manuals</button><Link href="/portal/aerospace/preview/exposition-builder" style={{fontWeight:700}}>Open MOE / POE Authoring Studio ↗</Link><Link href="/portal/documents?section=register">Document register ↗</Link><button onClick={refresh}>Refresh</button></div>
 <div className="flex"><select aria-label="Authority" value={authority} onChange={ev=>A(ev.target.value)}><option value="All">All authorities</option><option>UK CAA</option><option>EASA</option><option>Unassigned</option></select><select aria-label="Manual" value={kind} onChange={ev=>K(ev.target.value)}><option value="All">All manuals</option><option>MOE</option><option>POE</option></select><input style={{flex:"1 1 210px"}} type="search" aria-label="Search manuals" value={search} placeholder="Reference, title, scope or status" onChange={ev=>Q(ev.target.value)}/><button onClick={()=>{A("All");K("All");Q("");M(0);T(0)}}>Reset</button></div>
 <div className="flex metrics">{["Visible revisions","Checks outstanding","Signature checks","Access follow-up"].map((x,i)=><button key={x} style={{borderLeftColor:i&&rows.some(filters[i])?"#ffbc58":"#38c8bb"}} aria-pressed={metric===i} onClick={()=>{M(i);T([0,3,2,4][i])}}>{x} ↗<strong>{new Set(rows.filter(filters[i]).map(y=>y.id)).size}</strong></button>)}</div>
 <small>MOE and POE candidates by document number or title, including visible related revisions. Each authority is reviewed separately. Counts use unique revisions. Internal approvals do not establish regulatory acceptance.</small>
 <nav className="flex">{labels.map((x,i)=><button key={x} aria-pressed={tab===i} onClick={()=>T(i)}>{x}</button>)}</nav>
 <div className="split"><article><h2>{labels[tab]}</h2><div style={{overflowX:"auto"}}><table><thead><tr>{["Manual / revision","Authority",...cols,"Checks"].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{list.map(x=><tr className={x===r?"picked":""} key={x.key}><td><button onClick={()=>{S(x.key);E(false);B("")}}>{x.document_number} · {x.revision}</button><small>{x.title} · {x.status}</small></td><td>{x.a}</td>{cells(x).map((v,i)=><td key={i}>{show(v)}</td>)}<td>{x.archive?"Archived":x.gaps.length?"Review":"Recorded"}</td></tr>)}</tbody></table></div>
 {!list.length&&<p>No matching visible revisions. Check filters and DMS naming.</p>}
 <h2 style={{marginTop:24}}>Management attention</h2>
 {list.filter(x=>!x.archive&&(x.gaps.length||filters[3](x))).map(x=><p key={x.key}><button onClick={()=>{S(x.key);E(false);T(filters[3](x)?4:3)}}>{x.document_number} · {x.a} →</button> {[...x.gaps,filters[3](x)&&"Confirm staff access"].filter(Boolean).join(" · ")}</p>)}
 <div className="flex"><button onClick={()=>go(4)}>Approvals &amp; Capability</button><button onClick={()=>go(2)}>Independent Monitoring</button><button onClick={()=>go(8)}>Management of Change</button><button onClick={()=>go(7)}>People &amp; Authorisations</button></div></article>
 {r&&<aside><h2>{r.kind} · {r.a}</h2><b>{data.name} · {r.document_number} · Rev {r.revision} · {r.status}</b><p>{r.title}</p><Link href={"/portal/documents/"+r.id}>Open DMS revision ↗</Link>
 <p className="alert">{r.gaps.join(" · ")||"Existing release evidence checks recorded. Review the structured clause matrix separately and confirm actual approval conditions."}</p>
 {r.authored&&<p><b>Studio-authored manual:</b> {r.check?.match&&r.e.releaseGate?"Release evidence recorded (DMS rechecks exact revision before release)":"Release held pending customer validation and regulatory disposition"}.</p>}
 <p>Review due · {show(r.review_date)}<br/>Effective date · {show(r.e.effective)}<br/>Route · {show(r.e.route)}</p>
 {Object.entries(fields).map(([k,v])=><p key={k}><b>{v}</b><br/>{show(r.e[k])}</p>)}
 <p>{r.kind==="MOE"?"CEO countersignature required if different from AM.":"Check applicable AMC for countersignature by the Chief Executive or senior company manager if different."}</p>
 <p>Internal reviews · {r.decisions.join(", ")||"None visible"}<br/>Distribution · {r.distribution}<br/>Visible acknowledgements · {r.ack} / {r.total}. Verify point-of-use access and task competence separately.</p>
 <small>Inspection summary · {data.today} UTC · {r.check?.checked_at||"No authority review recorded"} · Verify original evidence in the DMS.</small>
 <div className="flex"><button onClick={()=>window.print()}>Print inspection summary</button><button onClick={()=>T(5)}>Open clause matrix</button>{!r.archive&&<button className="main" onClick={()=>E(!editing)}>{editing?"Cancel":"Record evidence"}</button>}</div>
 {editing&&<ExpositionReviewForm key={r.key} record={r} fields={fields} onSubmit={save} saving={message==="Saving…"}/>}<p role="status">{message}</p>
 <details><summary>Review history ({r.checks.length})</summary>{r.checks.map(x=><details key={x.seq}><summary>{x.authority} · {x.checked_at}</summary>{Object.entries(x.evidence).filter(([k])=>k!=="matrix"&&k!=="releaseGate").map(([k,v])=><p key={k}>{fields[k]||k} · {show(v)}</p>)}{x.evidence.matrix&&<p>Structured matrix saved · {x.evidence.matrix.baseline}</p>}{x.evidence.releaseGate&&<p>Release evidence recorded · snapshot {x.evidence.releaseGate.snapshotNo} · submission {x.evidence.releaseGate.submittedOn} · disposition {x.evidence.releaseGate.dispositionOn}</p>}</details>)}</details></aside>}</div>{tab===5&&r&&<MatrixView record={r}/>}</div>
}
