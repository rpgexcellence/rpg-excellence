import {linkedinConfiguration,openLinkedInToken,linkedInMember} from './commercial-linkedin.mjs';

// Read-only OIDC identity check: use the previously granted profile scope and
// the connected member's own encrypted token. This cannot verify post permission.
export function createLinkedInProfileCheck({memberConnection,configuration=linkedinConfiguration,decode=openLinkedInToken,member=linkedInMember,now=Date.now}){
 return async function checkLinkedInProfile(ctx){
  try{
   const config=configuration();
   if(!config)return {state:'configuration_required'};
   const {data,error}=await memberConnection(ctx);
   if(error)return {state:'storage_required'};
   if(!data)return {state:'disconnected'};
   const expiry=Date.parse(data.expires_at);
   if(!Number.isFinite(expiry)||expiry<=now())return {state:'expired'};
   if(!data.member_id||!data.access_token)return {state:'unavailable'};
   const accessToken=decode(data.access_token,config.key,ctx.user.id,data.member_id);
   if(typeof accessToken!=='string'||!accessToken)return {state:'unavailable'};
   const profile=await member(accessToken);
   return {state:profile.memberId===data.member_id?'available':'identity_mismatch'};
  }catch{return {state:'unavailable'};}
 };
}
