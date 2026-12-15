"use client";

import { useActionState, useState } from "react";
import { saveSupplierResponse, supplierSignIn, supplierVerifyCode } from "./actions";

import {schemes,categories} from "../../../lib/supplier-onboarding.mjs";
const css = `
.supplierAccess form{display:grid;gap:12px}
.supplierAccess label{display:grid;gap:5px;font-weight:700}
.supplierAccess input,.supplierAccess textarea,.supplierAccess select{font:inherit;padding:9px;border:1px solid #c5d3e3;border-radius:6px;background:#fbfdff;color:#102748}
.supplierAccess fieldset,.supplierAccess article{display:grid;gap:12px;border:1px solid #d2dee9;border-radius:10px;padding:14px;margin:8px 0;min-width:0}
.supplierAccess legend{font-weight:700}
.supplierAccess button{font:inherit;background:#315fe6;color:white;border:0;border-radius:6px;padding:9px 14px;justify-self:start;cursor:pointer}
.supplierAccess button:disabled{opacity:.55}
.supplierAccess .supplierFeedback{color:#84351f}
.supplierAccess .supplierSuccess{color:#087450}
.supplierAccess .supplierActions{display:flex;flex-wrap:wrap;gap:8px}
.supplierAccess .supplierCheck{display:flex;align-items:center}

.supplierAccess *{box-sizing:border-box;min-width:0}
.supplierAccess form{line-height:1.5;gap:18px;margin-top:22px}
.supplierAccess fieldset{background:#f6fafc;padding:clamp(12px,2vw,24px);margin:0;border-radius:15px;gap:16px}
.supplierAccess legend{color:#075b5d;font-size:18px;padding:0 8px;max-width:100%}
.supplierAccess article{background:white;margin:0;padding:16px;align-items:start}
.supplierAccess label{font-size:14px;font-weight:600}
.supplierAccess input:not([type=checkbox]),.supplierAccess textarea,.supplierAccess select{width:100%;font-size:16px;font-weight:400;background:white;min-height:44px}
.supplierAccess textarea{resize:vertical}
.supplierAccess input[type=checkbox]{width:19px;height:19px;flex:none;accent-color:#076868}
.supplierAccess button{min-height:44px;background:#086765}
.supplierAccess button:disabled{cursor:wait}
.supplierAccess :focus-visible{outline:3px solid #2388bd;outline-offset:2px}
.supplierAccess .saGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:12px}
.supplierAccess .saRow{display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:1px solid #d2dee9;padding:8px 0}
.supplierAccess .saRow button{background:white;border:1px solid #d2dee9;color:#8d3018;flex:none}
.supplierAccess p{margin:4px 0}
.supplierAccess .saUpload{border:1px dashed #077c86;background:#edfaf8;padding:16px;border-radius:12px;display:grid;gap:10px}
.supplierAccess{container-type:inline-size}
@container(min-width:720px){.supplierAccess .saQuestion{grid-template-columns: minmax(162px,23%) 1fr}.supplierAccess .saQuestion strong{grid-column:1/-1}}
`;
function Feedback({ feedback }) {
  return <p role="status" className={feedback?.error ? "supplierFeedback" : "supplierSuccess"}>{feedback?.error || feedback?.message}</p>;
}
export function SupplierSignIn({ token }) {
  const [email, setEmail] = useState("");
  const [sent, send, sending] = useActionState(supplierSignIn.bind(null, token), {});
  const [verified, verify, verifying] = useActionState(supplierVerifyCode.bind(null, token), {});

  return <>
    <form className="loginForm" action={send}>
      <label htmlFor="supplier-invite-email">Invitation email address
        <input id="supplier-invite-email" name="email" autoComplete="email" type="email"
          placeholder="you@company.com" value={email} onChange={event => setEmail(event.target.value)} required />
      </label>
      <button className="primaryButton" type="submit" disabled={sending}>
        {sending ? "Requesting sign-in…" : "Request sign-in link or code →"}
      </button>
    </form>
    {sent.error && <p className="loginMessage" role="alert">{sent.error}</p>}
    {sent.message && <>
      <p className="supplierSignInNotice" role="status">{sent.message}</p>
      <details className="supplierCodeEntry">
        <summary>Enter a verification code</summary>
        <form className="loginForm" action={verify}>
          <label htmlFor="supplier-verify-email">Invitation email address
            <input id="supplier-verify-email" name="email" type="email" autoComplete="email"
              defaultValue={email} required />
          </label>
          <label htmlFor="supplier-verification-code">Verification code
            <input id="supplier-verification-code" name="code" inputMode="numeric" autoComplete="one-time-code"
              pattern="[0-9]{6,8}" minLength={6} maxLength={8} required />
          </label>
          <button className="primaryButton" type="submit" disabled={verifying}>
            {verifying ? "Verifying email…" : "Verify email →"}
          </button>
        </form>
        {verified.error && <p className="loginMessage" role="alert">{verified.error}</p>}
        {verified.message && <p className="supplierSignInNotice" role="status">{verified.message}</p>}
      </details>
    </>}
  </>;
}
export function SupplierResponseForm({ token, invitation, document }) {
  const [files,setFiles]=useState([]);
  const [category,setCategory]=useState(categories[0]);
  const [notice,setNotice]=useState("");
  const [saved,setSaved]=useState([]);
  const [progress,setProgress]=useState("");
  const [state,action,pending]=useActionState(async(prev,data)=>{
    if(!token)return {error:"Preview only. No data was saved."};
    let version=Number(data.get("responseVersion"));
    const intent=data.get("intent");
    try {
      for(const [i,item] of files.entries()){
        setProgress("Uploading "+(i+1)+" of "+files.length+" · "+item.file.name);
        data.set("intent","save");
        data.set("category",item.category);
        data.set("evidence",item.file);
        const result=await saveSupplierResponse(token,{},data);
        if(result.error)return {...result,version};
        version=result.version;
        data.set("responseVersion",String(version));
        setSaved(old=>[...old,result.saved]);
        setFiles(old=>old.filter(f=>f!==item));
      }
      data.delete("evidence");data.delete("category");data.set("intent",intent);
      setProgress("Saving assessment…");
      const result=await saveSupplierResponse(token,{},data);
      return {version,...result};
    }catch{return {version,error:"Connection interrupted. Check the saved draft before retrying."}}
    finally{setProgress("")}
  },{});
  const answers = invitation.answers;
  const savedNames=invitation.evidenceNames.map(f=>f.name);
  for(const name of saved)if(!savedNames.includes(name))savedNames.push(name);
  function choose(e){
    const added=Array.from(e.target.files);
    e.target.value="";
    if(added.length+files.length+savedNames.length>12)return setNotice("Choose fewer files. Maximum 12 per invitation.");
    if(added.some(f=>!f.size||f.size>4194304||!/[.](pdf|png|jpe?g)$/i.test(f.name)))return setNotice("Selection not added. Choose non-empty PDFs, PNGs or JPEGs up to 4 MB each.");
    setNotice("");
    setFiles(old=>[...old,...added.map(file=>({file,category}))]);
  }
  const [draft,setDraft] = useState({});
  const bind = (name,value) => ({ name, value:draft[name] ?? value ?? "", onChange:event=>setDraft(current=>({...current,[name]:event.target.value})) });
  const field = (name,label,value,area=false) => <label>{label}{area ? <textarea {...bind(name,value)} maxLength={2500} rows="3" /> : <input {...bind(name,value)} maxLength={2500} />}</label>;
  const sections=(Array.isArray(document.sections) ? document.sections : []);
  return <>
    <style>{css}</style>
    <form action={action}><input type="hidden" name="responseVersion" value={Math.max(state.version||0,answers.responseVersion||0)} />
      <fieldset disabled={pending}><legend>1. Supplier Profile</legend>
        {field("legalName","Legal supplier name",answers.profile?.legalName)}
        {field("registration","Company or registration number",answers.profile?.registration)}
        {field("address","Full registered address",answers.profile?.address,true)}
        {field("scope","Products, services or outsourced processes supplied",answers.profile?.scope,true)}
        {field("sites","Operating sites and the scope at each site",answers.profile?.sites,true)}
      </fieldset>
      <fieldset disabled={pending}><legend>2. Contact Details</legend>
        {field("primaryName","Primary contact name",answers.contact?.primaryName)}
        {field("title","Business title and department",answers.contact?.title)}
        {field("telephone","Telephone",answers.contact?.telephone)}
        {field("escalation","Secondary contact and escalation route",answers.contact?.escalation,true)}
      </fieldset>
      <fieldset disabled={pending}><legend>3. Standards &amp; Scope</legend>
        {field("certifications","Applicable standards, certificate numbers, certification bodies and expiry dates",answers.standards?.certifications,true)}
        {field("subtiers","Sub-tier suppliers, their scope and certifications",answers.standards?.subtiers,true)}
      </fieldset>
      {invitation.questionnaire.some(q=>q.onboarding===2&&/^AAD/.test(q.id))&&<fieldset disabled={pending}>
        <legend>Aviation approvals and contacts</legend>
        <div className="saGrid">{["safety","compliance"].map(key=><label key={key}>{key==="safety"?"Safety":"Compliance"} contact · name and work email<input {...bind(key,answers.declarations?.[key])} maxLength={300}/></label>)}</div>
        <p>Select all that apply. Include the certificate and schedule under Approval certificate below. RPG verifies each declaration separately.</p>
        {schemes.map((scheme,i)=>{
          const old=answers.declarations?.approvals?.find(a=>a.scheme===scheme);
          const tick=(name,initial,label)=><label className="supplierCheck"><input type="checkbox" name={name} checked={draft[name]??Boolean(initial)} onChange={e=>setDraft({...draft,[name]:e.target.checked})}/>{label}</label>;
          return <div key={scheme}>{tick("scheme"+i,old,scheme)}
            {(draft["scheme"+i]??Boolean(old))&&<article className="saGrid">
             <label>Issuer and reference<input {...bind("ref"+i,old?.reference)} maxLength={300}/></label>
             <label>Site, scope and limitations<input {...bind("scope"+i,old?.scope)} maxLength={300}/></label>
             <label>Expiry date<input type="date" {...bind("expiry"+i,old?.expiry)}/></label>
             {tick("perpetual"+i,old?.noExpiry,"No fixed expiry")}
            </article>}
          </div>
        })}
        <label className="supplierCheck"><input type="checkbox" name="noApproval" checked={draft.noApproval??Boolean(answers.declarations?.none)} onChange={e=>setDraft({...draft,noApproval:e.target.checked})}/>No applicable approvals</label>
      </fieldset>}
      <fieldset disabled={pending}><legend>4. Risk information</legend>
        {field("disruption","Disruption history and controls",answers.risk?.disruption,true)}
        {field("dependencies","Business dependencies and continuity arrangements",answers.risk?.dependencies,true)}
      </fieldset>
      <fieldset disabled={pending}><legend>5. Due Diligence</legend>
        {invitation.questionnaire.map(question => <article className="saQuestion" key={question.id}>
          <strong>{question.id} · {question.question}{question.blocker?" · Evidence notes required":""}</strong>
          <label>Response<select {...bind(question.id+"_response",answers.controls?.[question.id]?.response)}>
            <option value="">Select response</option><option value="yes">Yes</option><option value="partial">Partial</option><option value="no">No</option><option value="na">N/A</option>
          </select></label>
          {field(question.id+"_evidence","Evidence expected: "+question.evidence,answers.controls?.[question.id]?.evidence,true)}
        </article>)}
      </fieldset>
      <fieldset disabled={pending}><legend>Personnel qualifications and supporting evidence</legend>
        <div className="saUpload">
          <p>Select an evidence type, then choose one or more files. Repeat for another type. Use a staff reference in filenames and redact unrelated personal details.</p>
          <div className="saGrid">
            <label>Evidence type<select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
            <label>Add files<input multiple type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={choose}/></label>
          </div>
          <small>PDF, PNG or JPEG · 4 MB per file · {savedNames.length+files.length} of 12 slots used. Save a draft to store files before leaving.</small>
          {notice&&<p role="alert" className="supplierFeedback">{notice}</p>}
        </div>
        {savedNames.map((name,i)=><div key={i} className="supplierSuccess">Saved · {name}</div>)}
        {files.map(({file,category},i)=><div className="saRow" key={i}><span>{category} · {file.name} ({Math.ceil(file.size/1024)} KB)</span><button type="button" aria-label={"Remove "+file.name} onClick={()=>{setFiles(old=>old.filter((_,j)=>i!==j));setNotice("")}}>Remove</button></div>)}
        <p role="status">{progress}</p>
      </fieldset>
      <fieldset disabled={pending}><legend>6. Approval &amp; Monitoring</legend>
        {field("monitoringContact","Monitoring contact and availability",answers.monitoring?.contact,true)}
        {field("changes","Restrictions or changes to declare",answers.monitoring?.changes,true)}
        <p>RPG Excellence records the approval decision after evaluating your submission.</p>
      </fieldset>
      <fieldset disabled={pending}><legend>7. Code of Conduct</legend>
        <p>{document.document_reference} · Version {document.version}</p>
        <details><summary>Read the issued Code of Conduct</summary>
          {sections.map(section => <article key={section.id}>
            <h3>{section.title}</h3>
            {(section.paragraphs || []).map((paragraph,index) => <p key={index}>{paragraph}</p>)}
            <ul>{(section.requirements || []).map((requirement,index) => <li key={index}>{requirement}</li>)}</ul>
          </article>)}
        </details>
        <p>{document.declaration?.acknowledgement}</p>
        {field("signatory","Authorised supplier representative",answers.acknowledgement?.signatory)}
        <label className="supplierCheck"><input type="checkbox" name="acknowledged" checked={draft.acknowledged ?? Boolean(answers.acknowledgement)} onChange={event=>setDraft(current=>({...current,acknowledged:event.target.checked}))} /> I acknowledge this issued version on behalf of the supplier.</label>
      </fieldset>
      <Feedback feedback={pending?{message:progress}:state} />
      <div className="supplierActions">
        <button name="intent" value="save" disabled={pending||!token}>Save draft</button>
        <button name="intent" value="submit" disabled={pending||!token}>Submit for RPG review</button>
      </div>
    </form>
  </>;
}
