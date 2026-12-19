import {NextResponse} from "next/server";
import {timingSafeEqual} from "node:crypto";
import {createAdminClient} from "../../../lib/supabase/admin";
import {runRegulatoryScan} from "../../../lib/aviation-regulatory-scan-job.mjs";

export const runtime="nodejs";
export const maxDuration=60;
export const dynamic="force-dynamic";
function authorized(req){
 const secret=process.env.CRON_SECRET,header=req.headers.get("authorization")||"";
 if(!secret)return false;
 const expected=Buffer.from("Bearer "+secret),actual=Buffer.from(header);
 return expected.length===actual.length&&timingSafeEqual(expected,actual);
}
export async function GET(request){
 if(!authorized(request))return NextResponse.json({error:"Unauthorized"},{status:401});
 if(process.env.AVIATION_REGULATORY_MONITOR_ENABLED!=="true")return NextResponse.json({status:"Disabled — acceptance required"});
 try{
  const result=await runRegulatoryScan(createAdminClient(),{origin:"scheduled"});
  return NextResponse.json(result,{status:result.status==="Completed"||result.status==="Rate limited"?200:503});
 }catch{return NextResponse.json({status:"Scanner storage unavailable"},{status:503})}
}
