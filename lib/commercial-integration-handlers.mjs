const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'}});
const safeStates=new Set(['available','connected','configuration_required','authorised_configuration_required','configured_not_tested','storage_required','disconnected','expired','unavailable','disabled','manual_only','limited','not_connected','not_mapped','identity_mismatch']);
const stateOf=value=>safeStates.has(value?.state)?value.state:'unavailable';
export function integrationStatusOnly(data){
 return Object.fromEntries(['microsoft','linkedin','openai','search','analytics','stripe','kdp','scheduler'].map(key=>{
  const item=data?.[key];
  return [key,{state:stateOf(item),...(typeof item?.stored==='boolean'?{stored:item.stored}:{}),...(typeof item?.configured==='boolean'?{configured:item.configured}:{}),...(typeof item?.expired==='boolean'?{expired:item.expired}:{})}];
 }));
}
export function createCommercialIntegrationHandlers({context,diagnostics,evidence,linkedinProfileCheck}){
 async function GET(request){
  try{
   const ctx=await context();
   const query=new URL(request.url).searchParams;
   if([...query.keys()].some(key=>key!=='check')||query.getAll('check').length>1||(query.has('check')&&!['read-only','linkedin'].includes(query.get('check'))))return reply({error:'Unsupported diagnostic request.'},400);
   if(query.get('check')==='linkedin'){
    const result=await linkedinProfileCheck(ctx);
    return reply({checkedAt:new Date().toISOString(),checks:{linkedin:{state:stateOf(result)}}});
   }
   if(query.has('check')){
    const data=await evidence();
    return reply({checkedAt:new Date().toISOString(),checks:Object.fromEntries(['search','analytics','checkouts','invoices'].map(key=>[key,{state:stateOf(data?.[key])}]))});
   }
   return reply({integrations:integrationStatusOnly(await diagnostics(ctx))});
  }catch(e){const status=[401,403,404].includes(e.status)?e.status:503;return reply({error:status===503?'Integration diagnostics unavailable.':'Access restricted.'},status);}
 }
 return {GET};
}
