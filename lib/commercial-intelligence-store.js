import 'server-only';
import {createClient} from './supabase/server';
import {createAdminClient} from './supabase/admin';
import {commercialAccess} from './commercial-access.mjs';
import {initialStudioState, studioError} from './commercial-intelligence.mjs';

const TABLE='commercial_intelligence_studio';
export async function intelligenceContext(){
  const client=await createClient();
  const {data:{user},error}=await client.auth.getUser();
  if(error||!user)throw studioError('Sign in to open the Studio.',401);
  if(!commercialAccess(user))throw studioError('Commercial Studio unavailable to this account.',404);
  const {data:state,error:mfaError}=await client.rpc('rpg_mfa_state');
  if(mfaError||state!=='verified')throw studioError('Verified MFA is required.',403);
  return {user,admin:createAdminClient()};
}
export async function loadStudio({admin,user}){
  const {data,error}=await admin.from(TABLE).select('revision,state').eq('user_id',user.id).maybeSingle();
  if(error)throw studioError('Studio storage is not ready. Complete the controlled database migration.',503);
  return data||{revision:0,state:initialStudioState()};
}
export async function saveStudio({admin,user},expected,state){
  const record={state,revision:expected+1,updated_at:new Date().toISOString()};
  let result;
  if(expected===0)result=await admin.from(TABLE).insert({user_id:user.id,...record}).select('revision,state').single();
  else result=await admin.from(TABLE).update(record).eq('user_id',user.id).eq('revision',expected).select('revision,state').maybeSingle();
  if(result.error?.code==='23505'||(!result.error&&!result.data))throw studioError('Studio changed in another session. Refresh and try again.',409);
  if(result.error)throw studioError('Studio could not save the change.',503);
  return result.data;
}
