import {createHash} from "node:crypto";

import {SOURCES} from "./aviation-regulatory-sources.mjs";
export {SOURCES};
const clean=s=>String(s??"").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi," ").replace(/<[^>]*>/g," ").replace(/&(?:amp|lt|gt|quot|apos|nbsp|#\d+|#x[\da-f]+);/gi,m=>{const k=m.slice(1,-1).toLowerCase();if(k[0]==="#"){const n=k[1]==="x"?parseInt(k.slice(2),16):Number(k.slice(1));return n>0&&n<=0x10ffff?String.fromCodePoint(n):" ";}return {amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "}[k]||" ";}).replace(/\s+/g," ").trim();
const hash=s=>createHash("sha256").update(s).digest("hex");
export function officialLink(source,href){
 try {
  const u=new URL(String(href).replaceAll("&amp;","&"),source.url), base=new URL(source.url);
  if(u.origin!==base.origin||u.protocol!=="https:"||u.username||u.password)return null;
  const path=u.pathname.replace(/\/$/,"");
  if(![source.path,source.alternatePath].filter(Boolean).some(prefix=>u.pathname.startsWith(prefix)&&path!==prefix.replace(/\/$/,"")))return null;
  // Pagination, filters, and attached files outside the source family are not publications.
  u.hash="";u.search="";u.pathname=path;return u.href;
 }catch{return null}
}
const topicRules=[["Part 21 / Design & production",/\bpart[\s–-]*21\b|748\/2012|initial airworthiness|design approval|production organisation|\bETSO\b/i],["Part 145 / Maintenance",/\bpart[\s–-]*145\b|maintenance organisation|maintenance organization/i],["Continuing airworthiness",/1321\/2014|continuing airworthiness|\bCAMO\b|\bpart[\s–-]*(?:M|ML|CAO)\b/i],["Part-IS / Information security",/\bpart[\s–-]*IS\b|2022\/1645|2023\/203|information security|cybersecurity|cyber security/i],["Occurrence & safety management",/376\/2014|occurrence report|safety management|\bSMS\b/i],["Air operations",/air operations|965\/2012|aircrew|flight crew/i],["Certification specifications",/certification specifications|\bCS[\s-]*(?:23|25|27|29|E|ETSO)\b/i],["ATM / ANS",/ATM\s*\/\s*ANS|air traffic management/i],["Aerodromes",/aerodrome|139\/2014/i],["UAS",/unmanned aircraft|\bUAS\b|drones|2019\/947/i]];
export function classifyPublication(title,excerpt=""){
 const str=title+" "+excerpt;
 return topicRules.filter(([,rx])=>rx.test(str)).map(([tag])=>tag);
}
function attr(markup,name){return markup.match(new RegExp("\\b"+name+"\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))","i"))?.slice(1).find(v=>v!==undefined)||""}
function dateText(s){return s.match(/\b\d{1,2}\/\d{1,2}\/\d{4}\b|\b\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{4}\b|\b\d{1,2}-[A-Za-z]{3,9}-\d{4}\b|\b\d{4}-\d{2}-\d{2}\b/i)?.[0]||""}
const generic=/^(view|read more|download|pdf|open|more|details|link|image)$/i;
function make(source,url,title,excerpt="",published=""){
 title=clean(title).slice(0,420);excerpt=clean(excerpt).slice(0,900);published=clean(published).slice(0,70);
 if(!title||generic.test(title)||title.length<8)return null;
 const kind=source.id==="ukcaa-skywise"&&/\bconsultation\b|\bpropos(?:ed|al)\b/i.test(title)?"Consultation / proposal":source.kind;
 return {url,title,excerpt,published,kind,tags:classifyPublication(title,excerpt),fingerprint:hash(JSON.stringify([title,excerpt,published,kind]))};
}
const anchors=html=>[...html.matchAll(/<a\b([^>]*?)>([\s\S]*?)<\/a\s*>/gi)];
const pubAnchors=(source,html)=>anchors(html).map(a=>({url:officialLink(source,attr(a[1],"href")),title:clean(a[2]),index:a.index,end:a.index+a[0].length})).filter(a=>a.url);
function dedupe(items){const m=new Map();for(const item of items.filter(Boolean)){const old=m.get(item.url);if(!old||item.excerpt.length+item.title.length>old.excerpt.length+old.title.length)m.set(item.url,item);}return [...m.values()].slice(0,100)}
export function parseListing(source,html){
 if(typeof html!=="string"||html.length<50)throw Error("Empty publication response");
 // Prefer precise list/table records; treat changed or empty layout as failure, never as all-clear.
 const items=[];
 if(/<(?:rss|feed)\b/i.test(html)){
  for(const m of html.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)){
   const value=k=>m[2].match(new RegExp("<"+k+"\\b[^>]*>([\\s\\S]*?)<\\/"+k+">","i"))?.[1]||"";
   const url=officialLink(source,clean(value("link"))||attr(m[2].match(/<link\b[^>]*\/?\s*>/i)?.[0]||"","href"));
   if(url)items.push(make(source,url,value("title"),value("description")||value("summary"),value("pubDate")||value("published")||value("updated")));
  }
 }else{
  for(const m of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
   const cells=[...m[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(x=>clean(x[1]));
   const links=pubAnchors(source,m[1]);if(!links.length)continue;
   const title=links.find(a=>!generic.test(a.title)&&a.title.length>8)?.title||cells.filter(v=>!generic.test(v)&&v.length>8&&!/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(v)).sort((a,b)=>b.length-a.length)[0];
   for(const a of links)items.push(make(source,a.url,title,cells.filter(v=>!generic.test(v)).join(" · "),dateText(cells.join(" "))));
  }
  // Heading-linked cards (SkyWise / Easy Access) capture a bounded adjacent excerpt.
  // Deduplicate menu and repeated icons, and use only publication-family links.
  const links=pubAnchors(source,html).filter(a=>a.title.length>=8&&!generic.test(a.title));
  const rowUrls=new Set(items.filter(Boolean).map(x=>x.url));
  for(let i=0;i<links.length;i++){
   const a=links[i];if(rowUrls.has(a.url))continue;
   const end=Math.min(links[i+1]?.index??html.length,a.end+1800);
   const adjacent=html.slice(a.end,end).split(/<\/(?:article|li)>|<(?:footer|nav)\b/i)[0];
   const raw=clean(adjacent),pub=dateText(raw);
   // Avoid fingerprinting list footer/navigation, changing buttons, or pagination.
   const excerpt=raw.split(/\b(?:read more|view all|load more|next page|previous page)\b/i)[0].slice(0,380);
   items.push(make(source,a.url,a.title,pub?excerpt:"",pub));
  }
 }
 const rows=dedupe(items);
 if(!rows.length)throw Error("No recognised official publications; verify source layout");
 return rows;
}
async function boundedText(res,maxBytes){
 if(!res.body)throw Error("Empty response body");
 const reader=res.body.getReader();let bytes=0;const decoder=new TextDecoder();let output="";
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>maxBytes)throw Error("Response size limit exceeded");output+=decoder.decode(value,{stream:true})}return output+decoder.decode()}finally{await reader.cancel().catch(()=>{})}
}
export async function fetchListing(source,fetcher=fetch){
 if(!SOURCES.some(s=>s.id===source.id&&s.url===source.url))throw Error("Source not registered");
 const res=await fetcher(source.url,{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(12000),headers:{"User-Agent":"RPG-Excellence-Regulatory-Monitor/1.0","Accept":"text/html,application/rss+xml,application/xml"}});
 if(!res.ok)throw Error("Official source HTTP "+res.status);
 if(!/html|xml|rss/i.test(res.headers.get("content-type")||""))throw Error("Unexpected publication format");
 return parseListing(source,await boundedText(res,3*1024*1024));
}
export {sourceHealth,REVIEW_STATES,HANDOFFS,validateReview} from "./aviation-regulatory-review.mjs";
