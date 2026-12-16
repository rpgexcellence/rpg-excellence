import {createAdminClient} from "../../../lib/supabase/admin";
import {processDue} from "../../../lib/communication-server";
export async function POST(req){
 const {ticket}=await req.json().catch(()=>({}))||{};
 if(typeof ticket!=='string'||!/^[a-f0-9-]{36}$/.test(ticket))return new Response(null,{status:403});
 const {data}=await createAdminClient().from('communication_wakes').delete().eq('token',ticket).gt('expires_at',new Date().toISOString()).select('token');
 if(!data?.length)return new Response(null,{status:403});
 return Response.json({processed:await processDue(createAdminClient())});
}