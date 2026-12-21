import * as vm from "node:vm";
import * as fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import assert from "node:assert/strict";

const root=process.cwd(), origin="https://www.rpgexcellence.com";
const state={admissions:new Map(),admissionCalls:[],admissionDenied:false,admissionError:false,createdSessions:new Map(),cookies:new Map(),orders:new Map(),user:null,authError:{name:"AuthSessionMissingError",status:400},created:[],retrieved:[],emails:[],files:[],dbWrites:[],sigCalls:[],event:null};
const fakePDF=Buffer.from("%PDF-MOCK-TEST-NO-CUSTOMER-DATA");
const stubFile={name:"mock.pdf",type:"application/pdf",size:fakePDF.length,bucket:"private",objectName:"mock.pdf"};
const assetMap=Object.fromEntries(["guide","toolkit","posters"].map(key=>[key,stubFile]));
const store={getBucket:async()=>({data:{public:false}}),from:()=>store,download:async p=>{state.files.push(p);return {data:new Blob([fakePDF])}},createSignedUrl:async()=>{state.files.push("mock-signed-url");return {data:{signedUrl:"https://example.invalid/signed"}}}};
const readFile=async p=>{state.files.push(p);return fakePDF;};
const Stripe=class {constructor(){this.checkout={sessions:{
retrieve:async(id,options)=>{state.retrieved.push({id,options});if(!state.orders.has(id))throw Object.assign(new Error("missing"),{code:"resource_missing"});return state.orders.get(id)},
create:async (body,options)=>{state.created.push({body,options});const key=options?.idempotencyKey;
if(key && state.createdSessions.has(key)){const prior=state.createdSessions.get(key);assert.equal(JSON.stringify(prior.body),JSON.stringify(body),"Stripe idempotency requires identical request");return prior.session;}
const session={id:"cs_test_mock"+(state.created.length+1000),url:"https://checkout.stripe.com/mock-only"};
if(key)state.createdSessions.set(key,{body,session});return session;},
update:async(id,body)=>{Object.assign(state.orders.get(id).metadata,body.metadata);},
}}; this.webhooks={constructEvent:(body,signature,secret)=>{state.sigCalls.push({body,signature,secret});if(signature!=="mock-verified-signature")throw Error("mock rejected");return state.event;}};}};
class NextResponse extends Response {
  constructor(body,options){super(body,options);this.cookieWrites=[];this.cookies={set:(name,value,opts)=>this.cookieWrites.push({name,value,opts})};}
  static json(body,opts={}){return new NextResponse(JSON.stringify(body),{...opts,headers:{"Content-Type":"application/json",...opts.headers}});}
}
const actualProcess={env:{NODE_ENV:"production",STRIPE_SECRET_KEY:"mock-no-real-key",PUBLICATION_GUEST_ACCESS_SECRET:"mock-signing-secret",RESEND_API_KEY:"mock-no-real-key",STRIPE_WEBHOOK_SECRET:"mock-webhook-secret"},cwd:()=>root};
const context=vm.createContext({Buffer,URL,URLSearchParams,Headers,Request,Response,Blob,TextEncoder,TextDecoder,ReadableStream,console:{log(){},info(){},error(){}},process:actualProcess,fetch:async(url,options)=>{state.emails.push({url,options});return {ok:true};},setTimeout,clearTimeout});
const cache=new Map();
const stubs={
 "stripe":{default:Stripe},
 "next/server":{NextResponse},
 "next/headers":{cookies:async()=>({get:key=>state.cookies.has(key)?{value:state.cookies.get(key)}:undefined})},
 "lib/supabase/server":{createClient:async()=>({auth:{getUser:async()=>({data:{user:state.user},error:state.authError})}})},
 "lib/supabase/admin":{createAdminClient:()=>({storage:store,rpc:async(name,args)=>{
  assert.equal(name,"rpg_admit_publication_checkout");state.admissionCalls.push(args);
  if(state.admissionError)return {data:null,error:{message:"mock outage"}};
  if(state.admissionDenied)return {data:[{allowed:false,issued_at:null,retry_after:147}]};
  if(!state.admissions.has(args.p_attempt_key))state.admissions.set(args.p_attempt_key,new Date(1766300000000+state.admissions.size*1000).toISOString());
  return {data:[{allowed:true,issued_at:state.admissions.get(args.p_attempt_key),retry_after:0}]};
},from:name=>({upsert:async row=>{state.dbWrites.push({name,row});return {};}})})},
 "lib/termsContent.json":{default:{version:"mock-terms"}},
 "lib/eight-d-publication-storage":{EIGHT_D_BUCKET:"private",EIGHT_D_FILES:{guide:"mock.pdf",posters:"mock-poster.pdf"},eightDFilePath:x=>x,eightDFilesAreReady:async()=>true},
 "lib/global-iso9001-publication-storage":{GLOBAL_ISO9001_FILES:assetMap,getPrivateGlobalIso9001Storage:async()=>store,globalIso9001Path:f=>f.objectName,globalIso9001FilesAreReady:async()=>true},
 "lib/iso14001-publication-storage":{ISO14001_DIRECTORY:"mock",ISO14001_FILES:assetMap,getPrivateIso14001Storage:async()=>store,iso14001BundleIsReady:async()=>true},
 "lib/iso19011-publication-storage":{iso19011FileName:"mock.pdf",readIso19011Pdf:async()=>readFile("mock-19011"),iso19011FileIsReady:async()=>true},
 "lib/iso45001-publication-storage":{ISO45001_FILES:assetMap,readIso45001File:async f=>readFile(f),iso45001BundleIsReady:async()=>true},
 "lib/iso17025-publication-storage":{downloadIso17025File:async file=>readFile(file.name),iso17025BundleIsReady:async()=>true,iso17025Files:assetMap},
 "node:fs/promises":{readFile,open:async p=>{state.files.push(p);return {createReadStream:()=>Readable.from([fakePDF])}}}
};
async function load(id){
 if(cache.has(id))return cache.get(id);
 const key=id.startsWith(root+"/")?path.relative(root,id):id;
 if(stubs[key]||id.startsWith("node:")){
   const ns=stubs[key]||await import(id);
   const m=new vm.SyntheticModule(Object.keys(ns),function(){for(const k of Object.keys(ns))this.setExport(k,ns[k]);},{context,identifier:id});cache.set(id,m);return m;
 }
 if(!fs.existsSync(id)){if(fs.existsSync(id+".js"))id+=".js";else if(fs.existsSync(id+".mjs"))id+=".mjs";}
 if(cache.has(id))return cache.get(id);
 const m=new vm.SourceTextModule(fs.readFileSync(id,"utf8"),{context,identifier:id});cache.set(id,m);return m;
}
async function linked(file){
 const m=await load(path.resolve(root,file));if(m.status==="unlinked")await m.link(async(spec,ref)=>load(spec.startsWith(".")?path.resolve(path.dirname(ref.identifier),spec):spec));if(m.status==="linked")await m.evaluate();return m.namespace;
}
const modules={order:await linked("lib/publication-guest-order.mjs"),basket:await linked("lib/publication-basket-order.mjs"),catalogue:await linked("lib/publication-basket-catalogue.mjs"),checkout:await linked("app/api/publications/basket/checkout/route.js"),access:await linked("app/api/publications/guest/access/route.js"),receipt:await linked("app/api/publications/guest/receipt/route.js"),webhook:await linked("app/api/stripe/webhook/route.js"),map:await linked("lib/publication-guest-downloads.mjs")};
const {guestOrderMetadata,guestCookieName,guestReceiptToken,newGuestBrowserToken}=modules.order;
const catalogue=modules.catalogue.basketCatalogue;
const fixture=(products,id,browser=newGuestBrowserToken())=>{
 const items=products.map(p=>({code:p.code,amount:p.amount}));
 const total=items.reduce((n,p)=>n+p.amount,0);
 const session={id,mode:"payment",status:"complete",payment_status:"paid",currency:"gbp",amount_total:total,customer_details:{email:"guest@example.invalid"},metadata:guestOrderMetadata(items,{name:"Test <guest>",locale:"en",browserToken:browser,termsVersion:"mock-terms"}),payment_intent:{status:"succeeded",currency:"gbp",amount:total,amount_received:total,latest_charge:{status:"succeeded",currency:"gbp",paid:true,captured:true,amount:total,amount_captured:total,amount_refunded:0,refunded:false,disputed:false}}};
 state.orders.set(id,session);return {session,browser};
};
const fixtures=catalogue.map((p,i)=>fixture([p],"cs_test_fixture"+(i+100)));
const req=(url,body,headers={})=>new Request(origin+url,body===undefined?{headers}:{method:"POST",headers:{"Content-Type":"application/json","Origin":origin,"Sec-Fetch-Site":"same-origin","x-vercel-forwarded-for":"192.0.2.5",...headers},body:JSON.stringify(body)});
const base="/api/publications/basket/checkout";
const body={slugs:[catalogue[0].slug],locale:"en",checkoutMode:"guest",checkoutAttempt:"900751f3-1705-4b5e-88e9-cb46a48bdfd7",name:"Security Test",email:"test@example.invalid",immediateSupply:true,consentVersion:"digital-immediate-v1"};
const authenticate=({session,browser})=>{state.cookies.clear();state.cookies.set(guestCookieName(session.id),"b."+browser);};
const results=[];
async function check(name,fn,expected="pass"){try{await fn();results.push({name,outcome:expected==="finding"?"unexpected-pass":"pass"});}catch(e){results.push({name,outcome:expected==="finding"?"finding":"fail",detail:e.message});}}
const status=async(res,code)=>assert.equal((await res).status,code);
const getRoute=async href=>{const u=new URL(href,origin);let pathname="app"+u.pathname;let clause;pathname=pathname.replace(/clauses\/(\d+)\//,(_,c)=>{clause=c;return "clauses/[clause]/"});const m=await linked(pathname+"/route.js");return m.GET(req(href),{params:Promise.resolve({clause})});};
await check("Guest checkout constrains catalog price, currency, quantity, locale and owner",async()=>{
 const input={...body,price:1,amount_total:1,currency:"usd",quantity:999,owner_id:"admin",metadata:{role:"admin"},locale:"../../portal",return_url:"https://example.invalid"};
 const response=await modules.checkout.POST(req(base,input));assert.equal(response.status,200);
 const checkout=state.created.at(-1).body;assert.equal(checkout.line_items[0].price_data.unit_amount,catalogue[0].amount);assert.equal(checkout.line_items[0].quantity,1);assert.equal(checkout.line_items[0].price_data.currency,"gbp");assert.equal(checkout.customer_email,body.email);assert.ok(!checkout.metadata.owner_id);assert.ok(!checkout.client_reference_id);assert.match(checkout.success_url,/^https:\/\/www\.rpgexcellence\.com\/en\/publications\/guest-order/);assert.ok(!checkout.metadata.guest_browser_hash.includes("mock"));
 const cookie=response.cookieWrites[0];assert.ok(cookie.opts.httpOnly&&cookie.opts.secure);assert.equal(cookie.opts.sameSite,"lax");assert.equal(cookie.opts.maxAge,2592000);
});
for(const [name,payload] of [["empty basket",{...body,slugs:[]}],["unknown product",{...body,slugs:["../private"]}],["duplicate product",{...body,slugs:[body.slugs[0],body.slugs[0]]}],["oversized basket",{...body,slugs:Array(21).fill(body.slugs[0])}],["missing name",{...body,name:""}],["multi-recipient email",{...body,email:"a@example.invalid,b@example.invalid"}],["invalid consent",{...body,immediateSupply:false}],["stale consent version",{...body,consentVersion:"old"}],["anonymous registered checkout",{...body,checkoutMode:"registered"}]])await check("Checkout blocks "+name,async()=>{let count=state.created.length;await status(modules.checkout.POST(req(base,payload)),name.includes("registered")?401:400);assert.equal(state.created.length,count);});

for(let i=0;i<catalogue.length;i++){
 const product=catalogue[i],f=fixtures[i],links=modules.map.guestDownloadLinks(product.slug,f.session.id);
 for(const link of links) {
  const label=product.slug+" / "+link.label;
  await check("No-cookie denial: "+label,async()=>{state.cookies.clear();const count=state.files.length;await status(getRoute(link.href),403);assert.equal(state.files.length,count);});
  await check("Cross-order-cookie denial: "+label,async()=>{authenticate(fixtures[(i+1)%fixtures.length]);const count=state.files.length;await status(getRoute(link.href),403);assert.equal(state.files.length,count);});
  await check("Unpurchased-product denial: "+label,async()=>{const other=fixtures[(i+1)%fixtures.length];authenticate(other);const count=state.files.length;const href=link.href.replace(f.session.id,other.session.id);await status(getRoute(href),403);assert.equal(state.files.length,count);});
  await check("Correct paid order: "+label,async()=>{authenticate(f);const response=await getRoute(link.href);assert.ok([200,303].includes(response.status),String(response.status));assert.match(response.headers.get("Cache-Control"),/no-store/);if(response.status===200)await response.arrayBuffer();});
 }
}
const f=fixtures[0], firstHref=modules.map.guestDownloadLinks(catalogue[0].slug,f.session.id)[0].href;
for(const [name,change] of [["unpaid",{payment_status:"unpaid"}],["wrong currency",{currency:"usd"}],["wrong total",{amount_total:1}],["full refund",{payment_intent:{...f.session.payment_intent,latest_charge:{...f.session.payment_intent.latest_charge,refunded:true,amount_refunded:f.session.amount_total}}}],["dispute",{payment_intent:{...f.session.payment_intent,latest_charge:{...f.session.payment_intent.latest_charge,disputed:true}}}],["wrong purchase type",{metadata:{...f.session.metadata,purchase_type:"publication_basket"}}],["missing consent",{metadata:{...f.session.metadata,guest_consent:""}}],["duplicate metadata product",{metadata:{...f.session.metadata,basket_count:"2",basket_item_1:f.session.metadata.basket_item_0}}]]){
 await check("Payment denial: "+name,async()=>{authenticate(f);state.orders.set(f.session.id,{...f.session,...change});try{await status(getRoute(firstHref),403);}finally{state.orders.set(f.session.id,f.session);}});
}
await check("Missing expanded charge fails closed",async()=>{authenticate(f);state.orders.set(f.session.id,{...f.session,payment_intent:null});try{await status(getRoute(firstHref),403);}finally{state.orders.set(f.session.id,f.session);}});
await check("Malformed session denied without Stripe lookup",async()=>{state.cookies.clear();const n=state.retrieved.length;await status(getRoute(firstHref.replace(f.session.id,"invalid")),403);assert.equal(state.retrieved.length,n);});
await check("Receipt exchange rejects forged token and never touches Stripe",async()=>{const n=state.retrieved.length;await status(modules.access.POST(req("/api/publications/guest/access",{sessionId:f.session.id,token:"A".repeat(43)})),403);assert.equal(state.retrieved.length,n);});
await check("Receipt exchange rejects token for different order",async()=>{const other=fixtures[1];await status(modules.access.POST(req("/api/publications/guest/access",{sessionId:other.session.id,token:guestReceiptToken(f.session.id)})),403);});
await check("Receipt exchange requires paid order; cookie is secure and scoped",async()=>{const r=await modules.access.POST(req("/api/publications/guest/access",{sessionId:f.session.id,token:guestReceiptToken(f.session.id)}));assert.equal(r.status,200);assert.equal(r.cookieWrites[0].name,guestCookieName(f.session.id));assert.ok(r.cookieWrites[0].opts.secure&&r.cookieWrites[0].opts.httpOnly);assert.equal((await r.json()).url,"/en/publications/guest-order?session_id="+f.session.id);assert.match(r.headers.get("Cache-Control"),/no-store/);});
await check("Receipt exchange isolated CSP and no referrer/caching",async()=>{const r=await modules.access.GET();assert.match(r.headers.get("Content-Security-Policy"),/frame-ancestors 'none'/);assert.equal(r.headers.get("Referrer-Policy"),"no-referrer");assert.match(r.headers.get("Cache-Control"),/no-store/);const html=await r.text();assert.ok(html.includes("location.hash")&&html.includes("history.replaceState"));});
await check("Unauthorized email resend is denied",async()=>{state.cookies.clear();const n=state.emails.length;await status(modules.receipt.POST(req("/api/publications/guest/receipt",{sessionId:f.session.id})),403);assert.equal(state.emails.length,n);});
await check("Authorized receipt uses verified destination, no customer-controlled recipient; idempotent",async()=>{authenticate(f);const n=state.emails.length;const nDB=state.dbWrites.length;const request=()=>req("/api/publications/guest/receipt",{sessionId:f.session.id,email:"attacker@example.invalid"});await status(modules.receipt.POST(request()),200);await status(modules.receipt.POST(request()),200);assert.equal(state.emails.length,n+1);const mail=JSON.parse(state.emails.at(-1).options.body);assert.equal(mail.to[0],"guest@example.invalid");assert.ok(mail.html.includes("&lt;guest&gt;"));assert.ok(!mail.html.includes("<guest>"));assert.equal(state.dbWrites.length,nDB);});
await check("Webhook rejects missing or invalid signature before fulfilment",async()=>{const n=state.emails.length;await status(modules.webhook.POST(req("/api/stripe/webhook",{})),400);await status(modules.webhook.POST(req("/api/stripe/webhook",{},{"stripe-signature":"forged"})),400);assert.equal(state.emails.length,n);});
await check("Webhook unpaid completion does not fulfil",async()=>{const n=state.emails.length;state.event={type:"checkout.session.completed",data:{object:{...fixtures[1].session,payment_status:"unpaid"}}};await status(modules.webhook.POST(req("/api/stripe/webhook",{},{"stripe-signature":"mock-verified-signature"})),200);assert.equal(state.emails.length,n);});
await check("Webhook paid event fulfils once; asynchronous event and replay do not duplicate receipt",async()=>{const n=state.emails.length;const nDB=state.dbWrites.length;state.event={type:"checkout.session.completed",data:{object:fixtures[1].session}};await status(modules.webhook.POST(req("/api/stripe/webhook",{},{"stripe-signature":"mock-verified-signature"})),200);state.event.type="checkout.session.async_payment_succeeded";await status(modules.webhook.POST(req("/api/stripe/webhook",{},{"stripe-signature":"mock-verified-signature"})),200);assert.equal(state.emails.length,n+1);assert.equal(state.dbWrites.length,nDB);});
await check("Guest cookie does not authorize registered route",async()=>{authenticate(f);state.user={id:"unrelated-registered-user",email:"registered@example.invalid"};state.authError=null;await status(getRoute(firstHref.replace("guest=1&","")),403);state.user=null;state.authError={name:"AuthSessionMissingError",status:400};});
await check("Anonymous cross-origin checkout request is rejected",async()=>{state.user=null;state.cookies.clear();await status(modules.checkout.POST(req(base,body,{Origin:"https://example.invalid"})),403);});
await check("Repeated identical checkout reuses one Stripe idempotency key and identical payload/cookie",async()=>{
 const n=state.createdSessions.size;
 const attempt={...body,checkoutAttempt:"159edeac-3d09-493a-a6cd-d68063ac138c"};
 const first=await modules.checkout.POST(req(base,attempt));const second=await modules.checkout.POST(req(base,attempt));
 assert.equal(first.status,200);assert.equal(second.status,200);assert.equal(state.createdSessions.size,n+1);
 assert.equal(state.created.at(-1).options.idempotencyKey,state.created.at(-2).options.idempotencyKey);
 assert.equal(JSON.stringify(first.cookieWrites),JSON.stringify(second.cookieWrites));
});
await check("Concurrent identical retries share one Stripe session",async()=>{
 const n=state.createdSessions.size;const a={...body,checkoutAttempt:"84fab502-1b53-4e28-a14b-9cc8bc453ac0"};
 const [r1,r2]=await Promise.all([modules.checkout.POST(req(base,a)),modules.checkout.POST(req(base,a))]);
 assert.equal(r1.status,200);assert.equal(r2.status,200);assert.equal(state.createdSessions.size,n+1);
 assert.equal(JSON.stringify(r1.cookieWrites),JSON.stringify(r2.cookieWrites));
});
await check("Changed basket or buyer creates a distinct idempotency key",async()=>{
 const a={...body,checkoutAttempt:"159edeac-3d09-493a-a6cd-d68063ac138c"};
 await modules.checkout.POST(req(base,a)); const k=state.created.at(-1).options.idempotencyKey;
 await modules.checkout.POST(req(base,{...a,email:"other@example.invalid"}));assert.notEqual(state.created.at(-1).options.idempotencyKey,k);
});
for (const [label,header] of [["origin lookalike",{Origin:"https://www.rpgexcellence.com.example.invalid"}],["null origin",{Origin:"null"}],["missing origin",{Origin:""}],["cross-site fetch metadata",{"Sec-Fetch-Site":"cross-site"}],["non-JSON content type",{"Content-Type":"text/plain"}]]) {
 await check("Checkout rejects "+label,async()=>{const n=state.created.length;await status(modules.checkout.POST(req(base,body,header)),403);assert.equal(state.created.length,n);});
}
await check("Checkout rejects oversized JSON before contacting payment processor",async()=>{const n=state.created.length;await status(modules.checkout.POST(req(base,{...body,padding:"x".repeat(17000)})),400);assert.equal(state.created.length,n);});
await check("Guest checkout requires valid browser attempt identifier",async()=>{const n=state.created.length;await status(modules.checkout.POST(req(base,{...body,checkoutAttempt:"invalid"})),400);assert.equal(state.created.length,n);});
await check("Rate limit returns 429 with Retry-After before Stripe creation",async()=>{const n=state.created.length;state.admissionDenied=true;try{const r=await modules.checkout.POST(req(base,body));assert.equal(r.status,429);assert.equal(r.headers.get("Retry-After"),"147");assert.equal(state.created.length,n);}finally{state.admissionDenied=false;}});
await check("Admission storage outage fails closed without Stripe creation",async()=>{const n=state.created.length;state.admissionError=true;try{await status(modules.checkout.POST(req(base,body)),503);assert.equal(state.created.length,n);}finally{state.admissionError=false;}});
await check("Checkout admission keys contain no raw customer identifiers",async()=>{const args=state.admissionCalls.at(-1);for(const val of Object.values(args))assert.match(val,/^[a-f0-9]{64}$/);assert.ok(!JSON.stringify(args).includes(body.email));});
for(const [label,patch] of [
 ["unexpanded payment intent",{payment_intent:"pi_mock"}],
 ["unexpanded charge",{payment_intent:{...f.session.payment_intent,latest_charge:"ch_mock"}}],
 ["uncaptured charge",{payment_intent:{...f.session.payment_intent,latest_charge:{...f.session.payment_intent.latest_charge,captured:false}}}],
 ["payment not succeeded",{payment_intent:{...f.session.payment_intent,status:"processing"}}],
 ["charge amount mismatch",{payment_intent:{...f.session.payment_intent,latest_charge:{...f.session.payment_intent.latest_charge,amount:1}}}],
 ["payment amount mismatch",{payment_intent:{...f.session.payment_intent,amount_received:1}}],
 ["missing refund field",{payment_intent:{...f.session.payment_intent,latest_charge:{...f.session.payment_intent.latest_charge,amount_refunded:undefined}}}],
 ["missing disputed field",{payment_intent:{...f.session.payment_intent,latest_charge:{...f.session.payment_intent.latest_charge,disputed:undefined}}}],
 ["incomplete session",{status:"open"}]
]) await check("Payment denial: "+label,async()=>{authenticate(f);state.orders.set(f.session.id,{...f.session,...patch});try{const n=state.files.length;await status(getRoute(firstHref),403);assert.equal(state.files.length,n);}finally{state.orders.set(f.session.id,f.session);}});
await check("Registered basket checkout uses existing account path, not guest limiter",async()=>{state.user={id:"registered-user",email:"registered@example.invalid"};state.authError=null;const n=state.admissionCalls.length;try{const r=await modules.checkout.POST(req(base,{slugs:body.slugs,locale:"en"}));assert.equal(r.status,200);const x=state.created.at(-1);assert.equal(x.body.metadata.owner_id,"registered-user");assert.equal(x.body.client_reference_id,"registered-user");assert.equal(x.body.metadata.purchase_type,"publication_basket");assert.equal(state.admissionCalls.length,n);}finally{state.user=null;state.authError={name:"AuthSessionMissingError",status:400};}});
const stats=Object.fromEntries(["pass","fail","finding","unexpected-pass"].map(x=>[x,results.filter(r=>r.outcome===x).length]));
console.log(JSON.stringify({stats,byCategory:Object.fromEntries([...new Set(results.map(x=>x.name.split(":")[0].split(" ").slice(0,2).join(" ")))].map(x=>[x,results.filter(y=>y.name.startsWith(x)).length])),findings:results.filter(r=>r.outcome!=="pass"),products:catalogue.length,assetLinks:catalogue.reduce((n,p)=>n+modules.map.guestDownloadLinks(p.slug,"cs_test_mock").length,0)},null,2));
if(process.env.C_TEST_OUTPUT)fs.writeFileSync(process.env.C_TEST_OUTPUT,JSON.stringify(results,null,2));
if(stats.fail || stats.finding || stats["unexpected-pass"])process.exitCode=1;
