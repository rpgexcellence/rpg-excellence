export const groups=["Leadership","Engineering & airworthiness","Independent assurance","Supply chain & defence"];
export const frameworks=["UK CAA","EASA","FAA","MAA","AS9100","AS9110","AS9120","UK Part 21G","UK Part 21J","UK Part 145","EASA Part 21G","EASA Part 21J","EASA Part 145","Part-IS","AQAP","DAOS","MAOS"];
export const roles=[
[0,"Accountable Manager","Provide resources, review safety performance and resolve escalations."],
[0,"Deputy Accountable Manager","Act within documented delegation during absence."],
[0,"Compliance Monitoring Manager","Plan independent monitoring and escalate unresolved findings."],
[0,"Safety Manager","Coordinate hazard reporting, risk reviews and safety performance."],
[0,"Quality Manager","Maintain the quality system and coordinate corrective actions."],
[0,"Nominated Person","Oversee the operational area named in the appointment."],
[0,"Regulatory Affairs Manager","Maintain approvals and coordinate correspondence with authorities."],
[1,"Head of Design Organisation","Oversee design assurance and approved design activities."],
[1,"Head of Production Organisation","Maintain production controls and conformity oversight."],
[1,"Maintenance Manager","Coordinate maintenance resources and approved work scope."],
[1,"Continuing Airworthiness Manager","Oversee continuing airworthiness records and programmes."],
[1,"Chief Engineer","Maintain engineering governance and review technical decisions."],
[1,"Certifying Staff","Exercise only the release privileges documented in the formal authorisation."],
[1,"Support Staff","Provide assigned maintenance support and record evidence."],
[1,"Airworthiness Review Staff","Perform reviews within the documented scope of appointment."],
[1,"Independent Design Verifier","Independently verify assigned design compliance evidence."],
[1,"Configuration Manager","Maintain baselines, change records and traceability."],
[1,"Product Safety Manager","Coordinate product safety risks and escalate concerns."],
[2,"Aviation Compliance Auditor","Conduct independent audits and record evidence."],
[2,"Aviation Safety Investigator","Investigate occurrences and identify contributing factors."],
[2,"Safety Risk Owner","Review assigned hazards and monitor risk controls."],
[2,"Safety Action Owner","Implement safety actions and provide closure evidence."],
[2,"Occurrence Reporting Coordinator","Track reporting decisions, deadlines and submissions."],
[2,"Aviation Human Factors Lead","Review human factors and coordinate learning."],
[2,"Exposition Manager","Maintain controlled expositions and amendment histories."],
[2,"Regulatory Approval Coordinator","Track scope changes and authority decisions."],
[3,"Aerospace Supplier Quality Engineer","Monitor supplier quality and resolve escapes."],
[3,"Special Process Coordinator","Maintain qualification evidence and surveillance schedules."],
[3,"First Article Inspection Coordinator","Coordinate inspection records and review completion."],
[3,"Counterfeit Parts Prevention Coordinator","Monitor traceability and escalate suspect material."],
[3,"Defence Quality Representative","Coordinate contractual quality assurance activities."],
[3,"Export Control Officer","Review export permissions and escalate restrictions."],
[3,"Aviation Information Security Manager","Coordinate aviation information security risk and reporting."]
].map(([group,name,duty])=>({group,name,duty,key:"aviation_"+name.toLowerCase().replaceAll(" ","_")}));
export const lookup=key=>roles.find(r=>r.key===key);
export const scoped=a=>!!lookup(a.function_key)||a.function_key==="regulatory_verifier"||
(a.standards_scope||[]).some(x=>frameworks.includes(x)||/as[_ -]?91(?:00|10|20)|part[_ -]?(?:21|145|is)|aqap|maa|daos|maos/i.test(x));
export function classify(a,person,today){
 if(["withdrawn","suspended"].includes(a.status))return a.status;
 if(a.status==="expired"||a.expires_at&&a.expires_at<today)return "expired";
 if(person?.account_status!=="active")return "inactive";
 if(a.status!=="authorised"||!a.authorised_at||!a.authorised_by)return "proposed";
 if(a.aviation_details?.effective>today)return "scheduled";
 return "current";
}
export const due=(a,today)=>!!a.expires_at&&a.expires_at>=today&&Date.parse(a.expires_at)-Date.parse(today)<=30*86400000;
