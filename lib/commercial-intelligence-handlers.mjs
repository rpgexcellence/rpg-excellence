import {randomUUID} from 'node:crypto';
import {applyStudioAction} from './commercial-intelligence.mjs';
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'}});
const fail=e=>reply({error:[400,401,403,404,409,413,503].includes(e.status)?e.message:'Studio request could not complete.'},[400,401,403,404,409,413,503].includes(e.status)?e.status:503);
export function createIntelligenceHandlers({intelligenceContext,loadStudio,saveStudio,diagnostics,portfolioMarketingEvidence,publicationMarketingEvidence,publicationSlugs}){
async function GET(request){
 try{
  const ctx=await intelligenceContext(), query=new URL(request.url).searchParams;
  if(query.has('portfolio')){
    if(query.get('portfolio')!=='1'||query.has('publication'))return reply({error:'Choose one evidence scope.'},400);
    return reply({portfolioEvidence:await portfolioMarketingEvidence()});
  }
  if(query.has('publication')){
    const slug=query.get('publication');
    if(!publicationSlugs.has(slug))return reply({error:'Select a valid publication slug.'},400);
    return reply({evidence:await publicationMarketingEvidence(slug)});
  }
  const [studio,integrations]=await Promise.all([loadStudio(ctx),diagnostics(ctx)]);
  return reply({...studio,integrations});
 }catch(e){return fail(e);}
}
async function POST(request){
 try{
  const ctx=await intelligenceContext();
  if(request.headers.get('origin')!==new URL(request.url).origin)return reply({error:'Submit from the Commercial Hub.'},403);
  if(Number(request.headers.get('content-length')||0)>16000)return reply({error:'Request is too large.'},413);
  const reader=request.body?.getReader();if(!reader)return reply({error:'Missing body.'},400);
  let length=0;const parts=[];
  while(true){const {value,done}=await reader.read();if(done)break;length+=value.byteLength;if(length>16000){await reader.cancel();return reply({error:'Request is too large.'},413);}parts.push(value);}
  let input;try{input=JSON.parse(Buffer.concat(parts).toString('utf8'));}catch{return reply({error:'Invalid JSON.'},400);}
  const current=await loadStudio(ctx);
  if(!Number.isSafeInteger(input?.expectedRevision)||input.expectedRevision!==current.revision)return reply({error:'Studio changed in another session. Refresh before changing it.'},409);
  const next=applyStudioAction(current.state,input,{id:randomUUID()});
  return reply(await saveStudio(ctx,current.revision,next));
 }catch(e){return fail(e);}
}

 return {GET,POST};
}
