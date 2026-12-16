import {pilotContext} from "../access";
import {bucket} from "../attachments";
import {lookup} from "../../../../../lib/aviation-roles.mjs";
import {createAdminClient} from "../../../../../lib/supabase/admin";
export async function GET(request){
 const missing=()=>new Response("Evidence unavailable",{status:404,headers:{"Cache-Control":"private, no-store"}});
 try{
  const {org,db}=await pilotContext("people");
  const params=new URL(request.url).searchParams,id=params.get("file");
  if(!/^[0-9a-f-]{36}$/.test(id))return missing();
  const {data:a}=await db.from("organization_person_authorizations").select("person_id,function_key,aviation_details").eq("organization_id",org.id).eq("id",params.get("record")).single();
  const file=a?.aviation_details?.attachments?.find(x=>x.id===id);
  if(!file||!lookup(a.function_key))return missing();
  const {data}=await createAdminClient().storage.from(bucket).download([org.id,a.person_id,a.function_key,id].join("/"));
  if(!data)return missing();
  return new Response(data,{headers:{"Cache-Control":"private, no-store","Content-Type":"application/octet-stream","X-Content-Type-Options":"nosniff","Content-Disposition":"attachment; filename*=UTF-8''"+encodeURIComponent(file.name).replace(/['()*]/g,c=>"%"+c.charCodeAt(0).toString(16))}});
 }catch{return missing()}
}