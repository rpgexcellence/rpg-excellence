import {NextResponse} from "next/server";
import {timingSafeEqual} from "node:crypto";
import {createAdminClient} from "../../../lib/supabase/admin";
import {SOURCES,fetchListing} from "../../../lib/aviation-regulatory-monitor.mjs";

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
 const db=createAdminClient(),started=new Date().toISOString();
 const results=await Promise.all(SOURCES.map(async source=>{
  let items=null,err=null;
  try{items=await fetchListing(source)}catch(e){err=String(e?.message||"Source unavailable").slice(0,200)}
  try{
   const {data,error}=await db.rpc("record_aviation_regulatory_scan",{p_source:source.id,p_started:started,p_items:items,p_error:err});
   if(error)return {source:source.id,status:"Persistence failed"};
   return {source:source.id,status:err?"Scan failed":"Recorded",observations:data};
  }catch{return {source:source.id,status:"Persistence failed"}}
 }));
 return NextResponse.json({started,results},{status:results.every(x=>x.status==="Recorded")?200:503});
}
