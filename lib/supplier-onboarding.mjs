export const schemes=["UK CAA Part 145","EASA Part 145","UK Part 21","EASA Part 21","FAA Part 145","AS9100","AS9110","AS9120","Nadcap","Other"];
export const categories=["Internal auditor","Personnel qualification","Training record","Authorisation","Approval certificate","Supporting evidence"];
export function aviationQuestions(questions,bank,types=[]){
 const byType={
  aerospace:[],aviation_civil:["AAD09","AAD11","AAD12","AAD13","AAD19"],
  aerospace_space:["AAD15","AAD16"],defence_military:["AAD05","AAD25"],
  aviation_distribution:["AAD06","AAD21"],aerospace_special_process:["AAD02","AAD20"]
 };
 const activities=types.filter(t=>Object.hasOwn(byType,t));
 if(!activities.length&&!questions.some(q=>/^AAD\d|^A0[1-5]$/.test(q.id)))return questions;
 const ids=new Set(["AAD08","AAD18","AAD23","AAD24","AAD26",...activities.flatMap(t=>byType[t])]);
 return bank.filter(q=>ids.has(q.id)||questions.some(item=>item.id===q.id));
}
export function readDeclarations(data,submit,fail){
 const read=k=>String(data.get(k)||"").trim().slice(0,300);
 const safety=read("safety"),compliance=read("compliance");
 const approvals=schemes.flatMap((scheme,i)=>{
  if(!data.has("scheme"+i))return [];
  const reference=read("ref"+i),scope=read("scope"+i),expiry=read("expiry"+i),noExpiry=data.has("perpetual"+i);
  if(expiry&&(!/^\d{4}-\d{2}-\d{2}$/.test(expiry)||!Number.isFinite(Date.parse(expiry))||new Date(expiry).toISOString().slice(0,10)!==expiry))throw fail("Check the expiry date for "+scheme);
  if(submit&&(!reference||!scope||Boolean(expiry)===noExpiry))throw fail("Provide the reference, scope and either an expiry date or no fixed expiry for "+scheme);
  return [{scheme,reference,scope,expiry,noExpiry}];
 });
 const none=data.has("noApproval");
 if(submit&&(!safety||!compliance||Boolean(approvals.length)===none))throw fail("Add safety and compliance contacts and select approvals or no applicable approvals.");
 return {safety,compliance,approvals,none};
}
