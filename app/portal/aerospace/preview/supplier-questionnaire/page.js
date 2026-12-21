import Frame from "../../../../supplier-access/[token]/AssessmentFrame";
import {SupplierResponseForm} from "../../../../supplier-access/[token]/SupplierResponseForm";
import {applicableQuestions,ASSURANCE_QUESTIONS} from "../../../../../lib/supplier-assurance";
import {aviationQuestions} from "../../../../../lib/supplier-onboarding.mjs";
import Link from "next/link";
export default async function Preview({searchParams}){
 const narrow=(await searchParams)?.size==="phone";
 const types=["aviation_civil"];
 const questionnaire=aviationQuestions(applicableQuestions(["uk_part145","as9100"],types),ASSURANCE_QUESTIONS,types).map(({id,question,evidence,blocker})=>({id,question,evidence,blocker,onboarding:2}));
 return <div style={{padding:12}}>
   <p style={{padding:12,background:"#fff4d7",color:"#183855"}}>Read-only demonstration · Civil aviation · UK Part 145 and AS9100. Sample data only. Saving and submission are disabled. <Link href={narrow?"?size=desktop":"?size=phone"}>{narrow?"Full width":"Phone width"}</Link></p>
   <div style={{maxWidth:narrow?375:"100%",margin:"auto"}}>
    <Frame><SupplierResponseForm token="" invitation={{answers:{},questionnaire,evidenceNames:[]}} document={{document_reference:"Sample Code of Conduct",version:"Preview",sections:[]}}/></Frame>
   </div>
 </div>
}
