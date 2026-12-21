import {templateFor,chapterState,draftProgress,chapterValidated,validationProgress,validUuid} from "./exposition-builder-model.mjs";

import {coverValidated,emptyCover} from "./exposition-cover-model.mjs";

const PAGE_WIDTH=595.28,PAGE_HEIGHT=841.89,LEFT=52,RIGHT=52;
const BODY_WIDTH=PAGE_WIDTH-LEFT-RIGHT,ROWS=35,LINES=43;
const chunk=(rows,n)=>Array.from({length:Math.ceil(rows.length/n)},(_,i)=>rows.slice(i*n,(i+1)*n));
export function wrapLines(value,width,measure){
 const lines=[];
 for(const paragraph of String(value??"").replace(/\r\n?/g,"\n").replace(/\t/g,"    ").split("\n")){
  if(!paragraph.trim()){lines.push("");continue}
  let line="";
  for(const word of paragraph.match(/\S+/g)||[]){
   const trial=line?line+" "+word:word;
   if(measure(trial)<=width){line=trial;continue}
   if(line){lines.push(line);line=""}
   let piece="";
   for(const char of word){if(piece&&measure(piece+char)>width){lines.push(piece);piece=char}else piece+=char}
   line=piece;
  }
  if(line)lines.push(line);
 }
 return lines;
}
function ensure(snapshot){
 const data=snapshot?.payload,t=templateFor(data?.authority,data?.kind,data?.templateId);
 if(!data||!t||data.templateId!==t.templateId||!snapshot.snapshot_no||!snapshot.created_at)throw Error("Save a current-template draft snapshot before exporting.");
 return {data,t};
}
// A review copy is an immutable candidate, never an approval or release.
export function canExportControlledReview(snapshot){
 const d=snapshot?.payload,t=templateFor(d?.authority,d?.kind);
 return !!(t&&validUuid(snapshot.draft_id)&&Number.isSafeInteger(snapshot.snapshot_no)&&snapshot.snapshot_no>0&&snapshot.created_at&&
  snapshot.template_id===t.templateId&&d.templateId===t.templateId&&snapshot.authority===d.authority&&snapshot.kind===d.kind&&
  snapshot.document_number===d.number&&snapshot.revision===d.revision&&validUuid(snapshot.linked_doc)&&d.linkedDoc===snapshot.linked_doc&&
  d.validationComplete===true&&coverValidated(d.cover)&&validationProgress(t,d.chapters).outstanding===0);
}
export function planDraftPages(snapshot,measure,{controlledReview=false}={}){
 if(controlledReview&&!canExportControlledReview(snapshot))throw Error("A linked, current-template, fully customer-validated saved snapshot is required for a controlled review copy.");
 const {data,t}=ensure(snapshot),body=[],modern=t.templateId.endsWith("-author-v2"),rowsPerPage=modern?32:ROWS;
 for(const c of t.chapters){
  const v=data.chapters[c.id]||{},state=chapterState(v);
  const text=(controlledReview?[
   state==="proposed-na"?"CUSTOMER-ASSESSED NOT APPLICABLE - see rationale":"CUSTOMER VALIDATION RECORDED",
   "",v.body||"",...(v.references?["","Controlled references:",v.references]:[]),...(v.rationale?["","Applicability / assessment rationale:",v.rationale]:[])
  ]:[state==="proposed-na"?"PROPOSED NOT APPLICABLE - awaiting independent verification":state==="unwritten"?"NOT YET AUTHORED - complete before regulatory review":"WORKING DRAFT - not independently verified",chapterValidated(v)?"CUSTOMER VALIDATION RECORDED - independent review pending":"CUSTOMER VALIDATION NOT RECORDED", "",v.body||"", ...(v.references?["","Controlled references:",v.references]:[]),...(v.rationale?["","Applicability / assessment rationale:",v.rationale]:[])]).join("\n");
  const pages=chunk(wrapLines(text,BODY_WIDTH,measure),modern?39:LINES);
  pages.forEach((lines,i)=>body.push({type:"chapter",label:c.id+" "+c.title,chapter:c.id,continuation:i>0,lines,clauses:c.clauses}));
 }
 const tocCount=Math.ceil((t.chapters.length+2)/rowsPerPage);
 let lepCount=1;
 while(Math.ceil((1+tocCount+lepCount+body.length)/rowsPerPage)!==lepCount){lepCount=Math.ceil((1+tocCount+lepCount+body.length)/rowsPerPage)}
 const firstBody=2+tocCount+lepCount;
 const registerLabel=controlledReview?"0.2 Controlled page register":"0.2 Draft page register";
 const toc=[{label:"0.1 Contents",page:2},{label:registerLabel,page:2+tocCount},...t.chapters.map(c=>({label:c.id+" "+c.title,page:firstBody+body.findIndex(p=>p.chapter===c.id)}))];
 const head=[{type:"cover",label:"Cover"},...chunk(toc,rowsPerPage).map((rows,i)=>({type:"toc",label:"0.1 Contents"+(i?" (continued)":""),rows})),...Array.from({length:lepCount},(_,i)=>({type:"lep",label:registerLabel+(i?" (continued)":""),rows:[]}))];
 const pages=[...head,...body].map((p,i)=>({...p,page:i+1}));
 const register=pages.map(p=>({page:p.page,label:p.label,issue:data.issue,revision:data.revision,date:t.templateId.endsWith("-author-v2")?(data.cover?.revisionDate||"Not recorded"):snapshot.created_at.slice(0,10)}));
 const groups=chunk(register,rowsPerPage);pages.filter(p=>p.type==="lep").forEach((p,i)=>p.rows=groups[i]);
 return {pages,toc,register};
}
const FONT_ASSETS={regular:"/fonts/exposition/DejaVuSans.ttf",bold:"/fonts/exposition/DejaVuSans-Bold.ttf"};
async function localFont(path){
 const response=await fetch(path,{credentials:"same-origin",cache:"force-cache"});
 if(!response.ok)throw Error("The bundled exposition PDF font could not be loaded. Retry or use the Unicode HTML draft export.");
 return new Uint8Array(await response.arrayBuffer());
}
// The browser uses the pinned, same-origin, licensed fonts. An injected byte
// pair lets the regression suite exercise the exact same exporter in Node.
export async function generateDraftPdf(snapshot,orgName,{fontBytes}={}){
 return generatePdf(snapshot,orgName,{fontBytes,controlledReview:false});
}
export async function generateControlledReviewPdf(snapshot,orgName,{fontBytes}={}){
 if(!canExportControlledReview(snapshot))throw Error("A linked, current-template, fully customer-validated saved snapshot is required for a controlled review copy.");
 return generatePdf(snapshot,orgName,{fontBytes,controlledReview:true});
}
async function generatePdf(snapshot,orgName,{fontBytes,controlledReview}){

 const [{PDFDocument,rgb},{default:fontkit}]=await Promise.all([import("pdf-lib"),import("@pdf-lib/fontkit")]);
 const {data,t}=ensure(snapshot);
 const [regularBytes,boldBytes]=fontBytes?[fontBytes.regular,fontBytes.bold]:await Promise.all([localFont(FONT_ASSETS.regular),localFont(FONT_ASSETS.bold)]);
 const doc=await PDFDocument.create();
 doc.registerFontkit(fontkit);
 const options={subset:true,features:{liga:false,clig:false}};
 const [font,bold]=await Promise.all([doc.embedFont(regularBytes,options),doc.embedFont(boldBytes,options)]);
 const characterSets=new Map([[font,new Set(font.getCharacterSet())],[bold,new Set(bold.getCharacterSet())]]);
 const checkedText=(text,face)=>{
  const s=String(text);
  for(const ch of s){
   const cp=ch.codePointAt(0);
   // This layout is left-to-right; never generate a potentially reordered
   // controlled document. Preserve such content in the Unicode HTML export.
   if(/[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\u061C\u200E-\u200F\u202A-\u202E\u2066-\u2069]/u.test(ch))throw Error("Right-to-left or bidirectional text needs a layout review. Use the Unicode HTML draft export.");
   if(!characterSets.get(face).has(cp))throw Error("The bundled PDF font cannot render U+"+cp.toString(16).toUpperCase().padStart(4,"0")+". Use the Unicode HTML draft export; no substitute glyph was written.");
  }
  return s;
 };
 const width=(text,face,fs)=>face.widthOfTextAtSize(checkedText(text,face),fs);
 const navy=rgb(.045,.15,.26),teal=rgb(0,.39,.38),gray=rgb(.26,.35,.43),red=rgb(.62,.15,.12),light=rgb(.9,.94,.95);
 const size=10.5;
 const measure=s=>width(s,font,size);
 const plan=planDraftPages(snapshot,measure,{controlledReview});
 const draw=(p,s,x,y,fs=10,face=font,color=navy)=>{p.drawText(checkedText(s,face),{x,y,size:fs,font:face,color})};
 const wrapped=(p,s,x,y,fs=10,face=font,color=navy,maxWidth=BODY_WIDTH)=>{const lines=wrapLines(s,maxWidth,t=>width(t,face,fs));lines.forEach((l,i)=>draw(p,l,x,y-i*(fs+4),fs,face,color));return y-lines.length*(fs+4)};
 const fit=(p,s,x,y,fs,max,face=font,color=navy)=>{while(width(s,face,fs)>max&&fs>5.5)fs-=.25;if(width(s,face,fs)>max)throw Error("A header or index entry is too long for PDF export.");draw(p,s,x,y,fs,face,color)};
 const pcount=plan.pages.length,date=snapshot.created_at.slice(0,10),modern=t.templateId.endsWith("-author-v2"),c=data.cover||emptyCover();
 const display=v=>v||"NOT RECORDED";
 const docName=data.kind==="MOE"?"Part-145 Maintenance Organisation Exposition":"Part-21 Subpart G Production Organisation Exposition";
 const refLabel=c.approvalState==="initial_application"?"Initial application reference (approval pending)":"Approval reference";
 const coverRows=[[docName,data.title],["Official organisation name",c.legalName],["Principal place of business",c.principalAddress],["Telephone",c.telephone],["Fax",c.fax],["Organisation contact email",c.email],[refLabel,c.approvalRef],["Controlled copy / distribution ID",c.copyNumber],["Identity evidence reference",c.evidence]];
 doc.setTitle(data.title+(controlledReview?" - CONTROLLED REVIEW COPY":" - DRAFT"));doc.setAuthor(String(modern?c.legalName||"Organisation not recorded":orgName||"RPG Excellence"));doc.setSubject(controlledReview?"Controlled review copy; verify exact-file authority disposition and DMS release before use":"Unapproved exposition working draft");
 try{
 for(const x of plan.pages){
  const page=doc.addPage([PAGE_WIDTH,PAGE_HEIGHT]);
  page.drawRectangle({x:0,y:PAGE_HEIGHT-53,width:PAGE_WIDTH,height:53,color:navy});
  draw(page,"RPG EXCELLENCE  |  EXPOSITION AUTHORING",LEFT,PAGE_HEIGHT-(modern?21:33),10,bold,rgb(1,1,1));
  if(modern)fit(page,docName+" | "+data.title,LEFT,PAGE_HEIGHT-39,9,BODY_WIDTH,font,rgb(1,1,1));
  draw(page,controlledReview?"CONTROLLED REVIEW COPY - VERIFY RELEASE STATUS":"WORKING DRAFT - NOT APPROVED",LEFT,763,10,bold,red);
  fit(page,data.number+"  |  "+data.authority+" "+data.kind,LEFT,744,10,BODY_WIDTH);
  if(modern){
   fit(page,display(c.legalName),LEFT,728,10,BODY_WIDTH,bold);
   let footer=109;
   footer=wrapped(page,refLabel+": "+display(c.approvalRef)+" | "+data.requiredAuthorities.join(" + "),LEFT,footer,8,font,gray);
   footer=wrapped(page,"PPB: "+display(c.principalAddress).replace(/\s+/g," "),LEFT,footer,8,font,gray);
   footer=wrapped(page,"Tel "+display(c.telephone)+" | Fax "+display(c.fax)+" | "+display(c.email),LEFT,footer,8,font,gray);
   if(footer<35)throw Error("Page identity/contact information exceeds the printable area. Use a concise business address or Unicode HTML.");
  }
  page.drawLine({start:{x:LEFT,y:modern?40:48},end:{x:PAGE_WIDTH-RIGHT,y:modern?40:48},thickness:.7,color:teal});
  fit(page,modern?"Issue "+data.issue+" ("+display(c.issueDate)+") / Rev "+data.revision+" ("+display(c.revisionDate)+")":"Issue "+data.issue+" / Rev "+data.revision+" | Snapshot "+snapshot.snapshot_no+" | "+date,LEFT,31,8,390);
  if(modern)fit(page,"Snapshot "+snapshot.snapshot_no+" | "+date+" | Section "+(x.chapter||x.label.replace(/ .*/,"")),LEFT,19,8,390);
  draw(page,"Page "+x.page+" / "+pcount,PAGE_WIDTH-RIGHT-75,31,8,bold,gray);
  if(x.type==="cover"&&modern){
   let y=687;
   y=wrapped(page,data.title,LEFT,y,20,bold)-8;
   y=wrapped(page,docName,LEFT,y,10,bold,teal)-8;
   for(const [label,value] of coverRows.slice(1)){
    y=wrapped(page,label+": "+display(value),LEFT,y,10,font,navy)-2;
   }
   y=wrapped(page,"Issue "+data.issue+" / "+display(c.issueDate)+"   Revision "+data.revision+" / "+display(c.revisionDate),LEFT,y,10,bold)-6;
   y=wrapped(page,"Scope: "+data.requiredAuthorities.join(" + ")+" | "+(coverValidated(c)?"Customer identity validation recorded":"IDENTITY VALIDATION OUTSTANDING"),LEFT,y,10,bold,red)-6;
   y=wrapped(page,t.reg+" | "+t.guidance,LEFT,y,9,font,gray)-5;
   const progress=draftProgress(t,data.chapters),validation=validationProgress(t,data.chapters);
   y=wrapped(page,progress.drafted+" / "+progress.total+" drafted | "+validation.validated+" / "+validation.total+" customer validated.",LEFT,y,10,bold)-4;
   y=wrapped(page,"Snapshot change: "+data.change,LEFT,y,9,font,gray)-4;
   y=wrapped(page,controlledReview?"Verify the exact file, applicable authority disposition and current DMS release before operational use. Customer validation is recorded; this export does not establish independent approval, signature or regulatory acceptance.":"Working draft only. Verify scope, evidence and procedures; independently review and submit to the applicable authority. This is not an operational issue or approval.",LEFT,y,10,bold,red);
   if(y<124)throw Error("Cover cannot fit without clipping. Shorten references or use the Unicode HTML draft.");
  }else if(x.type==="cover"){
   let y=685;y=wrapped(page,data.title,LEFT,y,25,bold,navy)-15;
   y=wrapped(page,String(orgName||"Organisation"),LEFT,y,13,bold,teal)-24;
   y=wrapped(page,t.reg,LEFT,y,11,font,gray)-10;y=wrapped(page,t.guidance,LEFT,y,11,font,gray)-10;
   y=wrapped(page,t.outline,LEFT,y,10,font,gray)-25;
   const progress=draftProgress(t,data.chapters);y=wrapped(page,progress.drafted+" of "+progress.total+" chapters drafted; "+progress.proposedNA+" proposed N/A; "+progress.unwritten+" unwritten.",LEFT,y,12,bold,navy)-15;
   const validation=validationProgress(t,data.chapters);y=wrapped(page,validation.validated+" of "+validation.total+" chapters customer validated; independent review and regulatory disposition required.",LEFT,y,11,bold,navy)-15;
   y=wrapped(page,"Snapshot change: "+data.change,LEFT,y,11,font,navy)-22;
   y=wrapped(page,"This exported snapshot is an unapproved authoring record. The page register describes this generated PDF only. It is not an effective-date approval, signature, operational instruction or authority acceptance.",LEFT,y,11,bold,red);
   if(y<64)throw Error("The cover content cannot fit safely. Shorten the title or snapshot change summary, or use the Unicode HTML draft export.");
  }else if(x.type==="toc"||x.type==="lep"){
   draw(page,x.type==="toc"?"0.1 Contents":controlledReview?"0.2 Controlled page register":"0.2 Draft page register",LEFT,701,19,bold);
   const y0=677;draw(page,x.type==="toc"?"Chapter and title":"Page / section",LEFT,y0,9,bold);draw(page,x.type==="toc"?"Page":(modern?"Issue / Rev / Revision date":"Issue / Rev / Snapshot date"),x.type==="toc"?PAGE_WIDTH-RIGHT-35:PAGE_WIDTH-RIGHT-157,y0,9,bold);
   x.rows.forEach((r,i)=>{const y=y0-20-i*16;if(i%2===0)page.drawRectangle({x:LEFT-3,y:y-4,width:BODY_WIDTH+6,height:15,color:light});
    if(x.type==="toc"){fit(page,r.label,LEFT,y,9,BODY_WIDTH-50);draw(page,String(r.page),PAGE_WIDTH-RIGHT-27,y,9,bold)}
    else {fit(page,r.page+"  "+r.label,LEFT,y,8.5,BODY_WIDTH-169);fit(page,r.issue+" / "+r.revision+" / "+r.date,PAGE_WIDTH-RIGHT-157,y,8,157);}
   });
  }else{
   let y=wrapped(page,x.label+(x.continuation?" (continued)":""),LEFT,modern?702:710,17,bold,navy)-9;
   // The body begins on a fixed line grid; chapter titles are short enough for two lines.
   let textY=Math.min(651,y);x.lines.forEach((l,i)=>draw(page,l,LEFT,textY-i*13.5,size,font,navy));
  }
 }
 }catch(e){throw Error("PDF export could not encode or lay out this content. Use the Unicode HTML draft export or shorten document identifiers. "+String(e.message||"").slice(0,140))}
 return {bytes:await doc.save(),pageCount:pcount,register:plan.register};
}
const esc=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
export function draftHtml(snapshot,orgName){
 const {data,t}=ensure(snapshot),c=data.cover,modern=t.templateId.endsWith("-author-v2");
 const meta=modern?'<h2>Document identity</h2><dl>'+[["Official organisation name",c?.legalName],["Principal place of business",c?.principalAddress],["Telephone",c?.telephone],["Fax",c?.fax],["Contact email",c?.email],[c?.approvalState==="initial_application"?"Initial application reference (approval pending)":"Approval reference",c?.approvalRef],["Controlled copy",c?.copyNumber],["Identity evidence",c?.evidence],["Issue date",c?.issueDate],["Revision date",c?.revisionDate],["Authority scope",data.requiredAuthorities?.join(" + ")],["Customer identity validation",coverValidated(c)?"Recorded":"Outstanding"]].map(([label,v])=>'<dt>'+esc(label)+'</dt><dd style="white-space:pre-wrap">'+esc(v||"NOT RECORDED")+'</dd>').join("")+'</dl>':"";
 return '<!doctype html><html lang="en"><meta charset="utf-8"><title>'+esc(data.title)+' - DRAFT</title><style>body{font:15px Arial,sans-serif;max-width:900px;margin:auto;padding:32px;color:#15334c}h1,h2{color:#083a55}section{border-top:1px solid #b7ced8;padding:16px 0;break-before:page}pre{white-space:pre-wrap;font:inherit;overflow-wrap:anywhere}.warning{color:#9d251c;font-weight:bold}a{color:#006b68}@media print{body{padding:0}}</style><body><p class="warning">WORKING DRAFT - NOT APPROVED</p><h1>'+esc(data.title)+'</h1><p>'+esc(orgName)+' | '+esc(data.authority)+' '+esc(data.kind)+' | '+esc(data.number)+' | Issue '+esc(data.issue)+' / Rev '+esc(data.revision)+' | Snapshot '+esc(snapshot.snapshot_no)+' | '+esc(snapshot.created_at)+'</p>'+meta+'<p>'+esc(t.reg)+' | '+esc(t.guidance)+'</p><p>'+esc(t.outline)+'</p><p>Snapshot change: '+esc(data.change)+'</p><p>This Unicode draft is not a page-controlled PDF. Generate the PDF for its actual draft page register.</p><h2>0.1 Contents</h2><ol>'+t.chapters.map(c=>'<li><a href="#c'+esc(c.id)+'">'+esc(c.id+' '+c.title)+'</a></li>').join('')+'</ol>'+t.chapters.map(c=>{const v=data.chapters[c.id]||{};return '<section id="c'+esc(c.id)+'"><h2>'+esc(c.id+' '+c.title)+'</h2><p class="warning">'+esc(chapterState(v)==="proposed-na"?"PROPOSED N/A - awaiting verification":chapterState(v)==="drafted"?"WORKING DRAFT":"NOT YET AUTHORED")+'</p><p>'+esc(chapterValidated(v)?'Customer validation recorded - independent review pending':'Customer validation not recorded')+'</p><pre>'+esc(v.body)+'</pre><h3>Controlled references</h3><pre>'+esc(v.references)+'</pre><h3>Applicability / assessment rationale</h3><pre>'+esc(v.rationale)+'</pre></section>'}).join('')+'</body></html>';
}

