import {randomUUID} from "node:crypto";
export const bucket="aviation-personnel-evidence";
const types={"application/pdf":[37,80,68,70,45],"image/jpeg":[255,216,255],"image/png":[137,80,78,71,13,10,26,10]};
export async function prepare(files){
 if(files.length>10||files.reduce((n,f)=>n+f.size,0)>4000000)return null;
 const pending=[];
 for(const f of files){
  const sig=types[f.type];
  if(!Array.isArray(sig)||!f.size||!f.name.toLowerCase().match(({"application/pdf":/\.pdf$/,"image/jpeg":/\.jpe?g$/,"image/png":/\.png$/})[f.type]))return null;
  const bytes=Buffer.from(await f.arrayBuffer());
  if(bytes.length<=sig.length||!sig.every((v,i)=>bytes[i]===v))return null;
  pending.push({bytes,meta:{id:randomUUID(),name:f.name.replace(/[\\/\r\n]/g,"_").slice(-180),type:f.type,size:f.size,added:new Date().toISOString()}});
 }
 return pending;
}
export async function attach(admin,org,input,pending,paths){
 const {data,error}=await admin.from("organization_people").select("id").eq("organization_id",org).eq("id",input.person).single();
 if(error||!data)return false;
 const storage=admin.storage;
 let result=await storage.getBucket(bucket);
 if(!result.data){
  await storage.createBucket(bucket,{public:false,fileSizeLimit:4000000,allowedMimeTypes:Object.keys(types)});
  result=await storage.getBucket(bucket);
 }
 if(result.data?.public!==false)return false;
 for(const {bytes,meta} of pending){
  const path=[org,data.id,input.keys[0],meta.id].join("/");
  const {error}=await storage.from(bucket).upload(path,bytes,{contentType:meta.type,upsert:false});
  if(error)return false;
  paths.push(path);
  input.details.attachments.push(meta);
 }
 return true;
}