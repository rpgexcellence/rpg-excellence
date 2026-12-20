export function sourceHealth(state,now=Date.now()){
 if(!state)return "Not scanned";
 if(state.status==="error")return "Scan failed";
 if(!state.last_success_at||!Number.isFinite(Date.parse(state.last_success_at))||now-Date.parse(state.last_success_at)>36*3600000)return "Stale";
 return "Current scan";
}
export const REVIEW_STATES=["Applicable — action required","Not applicable","Further assessment required","Monitor proposal"];
export const HANDOFFS=["Audit programme","Exposition / document control","Management of change","Approvals & capability","Training & authorisations","Safety management","Supplier assurance","No handoff"];
export function validateReview(input){
 if(!input||!REVIEW_STATES.includes(input.decision)||!HANDOFFS.includes(input.handoff))throw Error("Select a review decision and handoff");
 const rationale=String(input.rationale||"").trim(),owner=String(input.owner||"").trim(),reference=String(input.reference||"").trim(),target=String(input.target||"");
 if(rationale.length<10||rationale.length>2000||owner.length>160)throw Error("Provide a concise review rationale");
 if(!reference||reference.length>160)throw Error("Provide a controlled objective evidence reference for every assessment decision");
 if(target&&(!/^\d{4}-\d{2}-\d{2}$/.test(target)||!Number.isFinite(Date.parse(target))||new Date(target).toISOString().slice(0,10)!==target))throw Error("Invalid review target");
 if(input.decision===REVIEW_STATES[0]&&(!owner||!target||input.handoff==="No handoff"))throw Error("Applicable changes require a named owner, internal target and handoff");
 return {decision:input.decision,handoff:input.handoff,rationale,owner,reference,target:target||null};
}
