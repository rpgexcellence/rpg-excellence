import test from "node:test";
import assert from "node:assert/strict";
import {SOURCES,officialLink,parseListing,fetchListing,classifyPublication,validateReview,sourceHealth} from "../lib/aviation-regulatory-monitor.mjs";
import {auditPortfolio,auditMatches,observationMatches,groupCounts} from "../app/portal/aerospace/preview/monitoring-model.mjs";
import {demoMonitoringAudits} from "../app/portal/aerospace/preview/monitoring-demo.mjs";
const source=SOURCES[0],link="/en/document-library/agency-decisions/ed-decision-2026012r";
const rows=(title="AMC &amp; GM for Part 145")=>`<table><tr><td>18/12/2026</td><td>${title}</td><td><a href="${link}">view</a></td></tr></table>`;
test("canonical authority-only publication URL",()=>{
 assert.equal(officialLink(source,link+"?tracking=yes#x"),source.url+"/ed-decision-2026012r");
 for(const x of ["https://example.com"+link,"http://www.easa.europa.eu"+link,source.url,"https://www.easa.europa.eu@evil.example"+link,"javascript:alert(1)"])assert.equal(officialLink(source,x),null)
});
test("EASA table view links resolve to title/metadata",()=>{
 const [a]=parseListing(source,rows());assert.equal(a.title,"AMC & GM for Part 145");assert.equal(a.published,"18/12/2026");assert.ok(a.tags.includes("Part 145 / Maintenance"));assert.equal(a.fingerprint.length,64);
});
test("fingerprints ignore formatting, detect changed metadata",()=>{
 assert.equal(parseListing(source,rows())[0].fingerprint,parseListing(source,rows("AMC  &amp;   GM for Part 145"))[0].fingerprint);
 assert.notEqual(parseListing(source,rows())[0].fingerprint,parseListing(source,rows("AMC &amp; GM for Part 145 revision 2"))[0].fingerprint)
});
test("EASA RSS uses item URL, preserves publication text",()=>{
 const xml=`<rss><channel><item><title><![CDATA[Part-IS AMC update]]></title><link>https://www.easa.europa.eu${link}</link><description>Guidance updated</description><pubDate>Fri, 18 Dec 2026</pubDate></item></channel></rss>`;
 const [r]=parseListing(source,xml);assert.equal(r.title,"Part-IS AMC update");assert.equal(r.published,"Fri, 18 Dec 2026");assert.ok(r.tags.includes("Part-IS / Information security"))
});
test("SkyWise proposed amendment is not classified as decision",()=>{
 const s=SOURCES.find(s=>s.id==="ukcaa-skywise");
 const html='<article><h3><a href="/alerts/consultation-test/">CAA Consultation: proposed Part 21 change</a></h3><p>18 December 2026</p><p>Draft changes</p></article>';
 const [r]=parseListing(s,html);assert.equal(r.kind,"Consultation / proposal");assert.ok(r.tags.includes("Part 21 / Design & production"))
});
test("invalid or blocked source produces error, not zero",()=>{
 assert.throws(()=>parseListing(source,"<html><body><h1>Access denied</h1><p>Please try again</p></body></html>"),/No recognised/);
 assert.throws(()=>parseListing(source,""),/Empty/);
});
test("HTTP restrictions",async()=>{
 await assert.rejects(fetchListing({...source,url:"https://example.com"},async()=>{throw Error("must not fetch")}),/not registered/);
 await assert.rejects(fetchListing(source,async(url,opts)=>{assert.equal(opts.redirect,"error");return new Response("blocked",{status:403})}),/HTTP 403/);
 await assert.rejects(fetchListing(source,async()=>new Response("blob",{headers:{"content-type":"application/pdf"}})),/Unexpected/);
 assert.equal((await fetchListing(source,async()=>new Response(rows(),{headers:{"content-type":"text/html"}}))).length,1);
});
test("classification is additive, unknown topic retained",()=>{
 assert.deepEqual(classifyPublication("Part 21 and Part-IS amendment"),["Part 21 / Design & production","Part-IS / Information security"]);
 assert.deepEqual(classifyPublication("Other announcement"),[]);
});
test("applicability requires rationale and action handoff",()=>{
 const p={decision:"Applicable — action required",rationale:"Assessed against company approved scope",handoff:"Audit programme",owner:"Compliance manager",target:"2027-01-15",reference:"AUD-1"};
 assert.equal(validateReview(p).target,p.target);assert.throws(()=>validateReview({...p,owner:""}),/named owner/);assert.throws(()=>validateReview({...p,target:"2027-02-30"}),/Invalid/);assert.throws(()=>validateReview({...p,rationale:"x"}),/rationale/);
});
test("source health differentiates not scanned, failures and stale",()=>{
 const now=Date.parse("2026-12-19T12:00:00Z");assert.equal(sourceHealth(undefined,now),"Not scanned");
 assert.equal(sourceHealth({status:"error",last_success_at:"2026-12-19T10:00:00Z"},now),"Scan failed");
 assert.equal(sourceHealth({status:"ok",last_success_at:"2026-12-17T10:00:00Z"},now),"Stale");
 assert.equal(sourceHealth({status:"ok",last_success_at:"2026-12-19T10:00:00Z"},now),"Current scan");
});
test("audit scoping and drilldown",()=>{
 const data=auditPortfolio(demoMonitoringAudits,"UK Part 145");assert.equal(data.audits.length,1);assert.equal(data.findings.length,1);assert.ok(auditMatches(data.audits[0],{attention:"overdue"},demoMonitoringAudits.asOf));
 assert.deepEqual(groupCounts(data.audits,r=>r.status),[["scheduled",1]]);
});
test("regulatory tickboxes OR within category, AND between categories",()=>{
 const r={id:"x",authority:"UK CAA",publication_kind:"CAA decision",tags:["Part 21"],change_kind:"new"};
 assert.ok(observationMatches(r,{authority:["UK CAA","EASA"],topic:["Part 21"],review:["Awaiting assessment"]}));
 assert.ok(!observationMatches(r,{authority:["EASA"],topic:["Part 21"]}));
 assert.ok(!observationMatches(r,{change:["Baseline"]}));
});

 test("every regulatory decision requires a non-empty controlled evidence reference",()=>{
 const base={rationale:"Original publication reviewed; rationale recorded",handoff:"No handoff",owner:"",target:"",reference:"DMS-EVID-001"};
 for(const decision of ["Applicable — action required","Not applicable","Further assessment required","Monitor proposal"]){
 const input={...base,decision,...(decision==="Applicable — action required"?{handoff:"Audit programme",owner:"Responsible manager",target:"2027-01-15"}:{})};
 assert.equal(validateReview(input).reference,"DMS-EVID-001");
 for(const reference of ["","   ",null,undefined,"x".repeat(161)])assert.throws(()=>validateReview({...input,reference}),/objective evidence reference/);
 }
 });
