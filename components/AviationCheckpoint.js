"use client";
import {useState} from "react";
import {decisions,utc} from "../lib/aviation-notice.mjs";
export default function AviationCheckpoint({plan}){
 const [decision,setDecision]=useState(""),[aware,setAware]=useState("");
 const date=utc(aware);
 const due=date&&new Date(+date+72*3600000);
 return <fieldset style={{borderLeft:"5px solid #167d82",background:"#f4fafb"}}>
 <legend>Aviation · EASA / UK CAA</legend>
 <p>Select at least one reporting area above. Level 1 and Level 2 describe authority findings. Assess occurrence reporting separately.</p>
 <div className="incidentGrid">
 <label>Authority<select name="av_authority" required defaultValue=""><option value="">Choose authority</option>{["UK CAA","EASA","Other competent authority","To confirm"].map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Authority finding classification<select name="av_finding" required defaultValue=""><option value="">Choose classification</option><option>No finding / pending assessment</option><option>Level 1</option><option>Level 2</option></select></label>
 <label>Organisation first aware (UTC)<input type="datetime-local" required name="av_aware" value={aware} onChange={e=>setAware(e.target.value)}/></label>
 <label>ECCAIRS2 reporting checkpoint<select required name="av_decision" value={decision} onChange={e=>setDecision(e.target.value)}><option value="">Confirm reporting status</option>{decisions.map(x=><option key={x}>{x}</option>)}</select></label>
 {decision===decisions[0]&&<><label>Submission time (UTC)<input type="datetime-local" name="av_sent" required/></label><label>ECCAIRS2 reference<input name="av_reference" required maxLength={120}/></label></>}
 {decision===decisions[4]&&<label>Reason for decision<textarea name="av_reason" required minLength={5} maxLength={500}/></label>}
 </div>
 <p role="status"><b>72-hour checkpoint · {due?due.toUTCString():"Enter awareness time"}</b> {due&&+due<=Date.now()&&!["Already submitted","Assessed as not reportable"].includes(decision)&&"Time elapsed. Escalate now."}</p>
 <p>Report qualifying occurrences as soon as possible. Follow any earlier or immediate reporting duties. RPG does not submit to ECCAIRS2. <a href="https://eccairs.icao.int/reporting" target="_blank" rel="noreferrer">Open ECCAIRS2 →</a></p>
 <p>Submitting this form triggers internal email alerts to the Accountable Manager, Safety Manager, Compliance Monitoring Manager, Site Directors and Incident Director Approvers.</p>
 <div className="incidentNotice">{plan.error?"Recipient checks unavailable. Contact managers directly.":<>
 {plan.count} unique email recipients. {!plan.configured&&"Email service unavailable. "}
 {plan.missing.length>0&&<>Missing coverage · {plan.missing.join(", ")}. </>}
 {plan.invalid>0&&"Some email addresses are invalid. "}
 <a href="/portal/aerospace/preview?workspace=7" target="_blank" rel="noreferrer">Review appointments →</a></>}</div>
 </fieldset>
}
