import {createAdminClient} from '../../../lib/supabase/admin';
import {commercialAccess} from '../../../lib/commercial-access.mjs';
import {schedulerAuthorized,runStudioSchedule} from '../../../lib/commercial-intelligence-scheduler.mjs';
import {saveStudio} from '../../../lib/commercial-intelligence-store';

export const dynamic='force-dynamic';
export const runtime='nodejs';
export const maxDuration=45;
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export async function GET(request){
  if(!schedulerAuthorized(request.headers.get('authorization'),process.env.CRON_SECRET))return reply({error:'Unauthorized'},401);
  if(process.env.RPG_COMMERCIAL_STUDIO_CRON_ENABLED!=='true')return reply({status:'Disabled — acceptance required'});
  try{
    const admin=createAdminClient();
    const {data,error}=await admin.from('commercial_intelligence_studio').select('user_id,revision,state').limit(10);
    if(error||data.length===10)return reply({error:'Storage unavailable or unexpected account count'},503);
    const summary=await runStudioSchedule({rows:data,eligible:async id=>{
      const {data:{user},error}=await admin.auth.admin.getUserById(id);
      return !error&&commercialAccess(user)&&user.factors?.some(f=>f.factor_type==='totp'&&f.status==='verified');
    },save:(id,revision,state)=>saveStudio({admin,user:{id}},revision,state)});
    return reply(summary,summary.failed?503:200);
  }catch{return reply({error:'Scheduled simulation could not complete'},503);}
}
