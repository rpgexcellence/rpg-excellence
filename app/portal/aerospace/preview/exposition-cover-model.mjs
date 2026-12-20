// Structured customer-supplied document identity; never infer certificate
// ownership or regulatory approval from a filled cover.
export const COVER_FIELDS=[
 ["legalName","Official organisation name",160],
 ["principalAddress","Principal place of business address",320],
 ["telephone","Telephone",60],
 ["fax","Fax (or documented N/A)",60],
 ["email","Organisation contact email",160],
 ["approvalRef","Approval or initial application reference",120],
 ["copyNumber","Controlled copy / distribution identifier",60],
 ["evidence","Identity / certificate or pending application evidence reference",300]
];
export const validDate=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
export function emptyCover(){return {...Object.fromEntries(COVER_FIELDS.map(([k])=>[k,""])),issueDate:"",revisionDate:"",approvalState:"",validated:false}}
export function coverMissing(c){
 const x=c||{},missing=COVER_FIELDS.filter(([k])=>typeof x[k]!=="string"||!x[k].trim()).map(([,label])=>label);
 if(!validDate(x.issueDate))missing.push("Issue date");
 if(!validDate(x.revisionDate)||x.revisionDate<x.issueDate)missing.push("Revision date (not before issue date)");
 if(!["certificate","initial_application"].includes(x.approvalState))missing.push("Approval reference status");
 if(x.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.email))missing.push("Valid contact email");
 return missing;
}
export function readCover(raw){
 if(raw!=null&&(typeof raw!=="object"||Array.isArray(raw)))throw Error("Invalid cover metadata.");
 const x=raw||{},result=emptyCover();
 for(const [k,label,max] of COVER_FIELDS){
  const value=x[k]??"";
  if(typeof value!=="string"||value.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value))throw Error(label+" is invalid or exceeds "+max+" characters.");
  result[k]=value.trim();
 }
 for(const k of ["issueDate","revisionDate"]){const value=x[k]??"";if(value!==""&&!validDate(value))throw Error("Invalid issue or revision date.");result[k]=value}
 if(result.issueDate&&result.revisionDate&&result.revisionDate<result.issueDate)throw Error("Revision date must not precede issue date.");
 result.approvalState=x.approvalState??"";
 if(!["","certificate","initial_application"].includes(result.approvalState))throw Error("Invalid approval reference status.");
 result.validated=x.validated===true;
 if(result.validated&&coverMissing(result).length)throw Error("Complete and substantiate document identity before validating the cover.");
 return result;
}
export function coverValidated(c){return c?.validated===true&&!coverMissing(c).length}
