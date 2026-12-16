import {createAdminClient} from "../../../lib/supabase/admin";
import {processDue} from "../../../lib/communication-server";
export async function GET(req){
 if(!process.env.CRON_SECRET||req.headers.get("authorization")!=="Bearer "+process.env.CRON_SECRET)return new Response(null,{status:403});
 return Response.json({processed:await processDue(createAdminClient())});
}