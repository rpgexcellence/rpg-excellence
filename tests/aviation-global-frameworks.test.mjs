import test from "node:test";
import assert from "node:assert/strict";
import {FRAMEWORKS,AUTHORITIES,coverageFor,validateCoverage,sourceStatus,frameworkSources,MANUAL_OUTCOMES,validateManualCheck,manualFollowups} from "../lib/aviation-global-frameworks.mjs";
import {SOURCES,officialLink,parseListing,fetchListing} from "../lib/aviation-regulatory-monitor.mjs";
import {validateScope,screenedChange,potentialChange} from "../lib/aviation-regulatory-notifications.mjs";
const source=id=>SOURCES.find(s=>s.id===id);
const scope={authorities:["FAA"],topics:["Unclassified","Airworthiness directives & safety publications"],coverageByAuthority:{FAA:["airworthiness"]}};
const rule={state:"active",created_at:"2026-12-19T00:00:00Z",settings:scope};
const observation={source_id:"faa-register",publication_kind:"Airworthiness directive / rule",change_kind:"new",tags:["Airworthiness directives & safety publications"],observed_at:"2026-12-20T00:00:00Z"};
test("all 24 distinct frameworks and 11 bounded source indexes",()=>{assert.equal(FRAMEWORKS.length,24);assert.equal(new Set(AUTHORITIES).size,24);assert.equal(SOURCES.length,11);for(const f of FRAMEWORKS)assert.ok(f.levels.length);assert.equal(frameworkSources("NATO STANAG").length,0)});
test("explicit framework coverage is validated and legacy rules retained",()=>{assert.deepEqual(validateScope(scope),scope);assert.throws(()=>validateCoverage(["FAA"],{}));assert.throws(()=>validateCoverage(["FAA"],{FAA:["defence"]}));assert.throws(()=>validateCoverage(["FAA"],{FAA:["guidance"],EASA:["guidance"]}));assert.deepEqual(validateScope({authorities:["EASA","UK CAA"],topics:["Unclassified"]}),{authorities:["EASA","UK CAA"],topics:["Unclassified"]});assert.ok(coverageFor("EASA",{authorities:["EASA"]}).includes("guidance"));assert.deepEqual(coverageFor("FAA",{authorities:["EASA"]}),[])});
test("notification match respects publication types, framework, topic and version",()=>{assert.ok(potentialChange(observation,rule));assert.equal(screenedChange({...observation,publication_kind:"Federal Register rule"},rule),false);assert.equal(screenedChange({...observation,source_id:"easa-decisions"},rule),false);assert.equal(screenedChange({...observation,change_kind:"baseline"},rule),false);assert.equal(potentialChange({...observation,observed_at:"2026-12-18T00:00:00Z"},rule),false)});
const doc={title:"Airworthiness Directives; Aircraft",document_number:"2026-12345",html_url:"https://www.federalregister.gov/documents/2026/12/19/2026-12345/airworthiness-directives",publication_date:"2026-12-19",type:"Rule",agencies:[{slug:"federal-aviation-administration"}]};
test("FAA adapter validates publication and authority rather than arbitrary links",()=>{const s=source("faa-register"),[r]=parseListing(s,JSON.stringify({results:[doc,{...doc,html_url:"https://example.com/documents/2026-12345/test"},{...doc,agencies:[{slug:"another-agency"}]}]}));assert.equal(r.title,doc.title);assert.equal(r.kind,"Airworthiness directive / rule");assert.ok(r.tags.includes("Airworthiness directives & safety publications"));assert.throws(()=>parseListing(s,JSON.stringify({results:[{...doc,agencies:[]}]})));assert.equal(officialLink(s,"https://evil.example/documents/2026-12345/x"),null)});
test("new sources parse only recognisable official index records",()=>{
const fixtures=[
 ["tcca-alerts",'<table><tr><th>CASA 2026-01</th><td>2026-12-19</td><td><a href="/en/aviation/reference-centre/civil-aviation-safety-alerts/test">Synthetic safety alert</a></td></tr></table>',"Safety alert"],
 ["caas-airworthiness",'<table><tr><td><a href="https://isomer-user-content.by.gov.sg/abc/test.pdf">Aircraft maintenance circular</a></td><td>AC-SAR-2</td><td>19 December 2026</td></tr></table>',"Advisory circular"],
 ["casa-consultations",'<article><a href="/policy/proposed-rules/">Proposed aviation regulations</a><p>19 December 2026</p></article>',"Consultation / proposal"],
 ["icao-announcements",'<article><a href="/news/proposed-annex-amendments">Proposed Annex amendments</a><p>19 December 2026</p></article>',"Consultation / proposal"],
 ["uk-maa-index",'<li><a href="/government/publications/notice-of-authorised-amendments">Notice of authorised amendments</a><p>19 December 2026</p></li>',"Military regulatory amendment"]
];for(const [id,html,kind] of fixtures){assert.equal(parseListing(source(id),html)[0].kind,kind,id);assert.throws(()=>parseListing(source(id),"<html><p>"+("Unrecognised index ".repeat(10))+"</p></html>"),undefined,id);}
});
test("manual evidence requirements and no false automated status",()=>{const s={authorities:["NATO AQAP"],coverageByAuthority:{"NATO AQAP":["defence"]}};const p={authority:"NATO AQAP",level:"defence",outcome:MANUAL_OUTCOMES[1],reference:"Synthetic publication ref",evidence:"Authorised copy reviewed",handoff:"TEST-001"};assert.deepEqual(validateManualCheck(p,s),p);assert.throws(()=>validateManualCheck({...p,handoff:""},s));assert.throws(()=>validateManualCheck({...p,level:"guidance"},s));assert.equal(sourceStatus([],[]),"Manual check");const ss=frameworkSources("FAA");assert.equal(sourceStatus(ss,[]),"Awaiting first validation scan");assert.equal(sourceStatus(ss,[{source_id:ss[0].id,status:"error"}]),"Source failure / manual follow-up");assert.equal(sourceStatus(ss,[{source_id:ss[0].id,status:"ok",last_success_at:"2026-12-20T00:00:00Z"}],Date.parse("2026-12-20T01:00:00Z")),"Automated index current")});
test("unregistered fetch destinations rejected",async()=>{await assert.rejects(fetchListing({...source("faa-register"),url:"https://example.com"},()=>{throw Error("unexpected fetch")} ),/not registered/)});

test("failed, disabled and unindexed selected coverage is visible even when evidence was previously recorded",()=>{
 const settings={authorities:["TCCA","ICAO"],coverageByAuthority:{TCCA:["airworthiness"],ICAO:["standards"]}};
 const now=Date.parse("2026-12-21T07:00:00Z");
 const health=[{source_id:"tcca-alerts",status:"error",last_success_at:"2026-12-20T06:30:00Z"}];
 const checks=[{created_at:"2026-12-21T06:00:00Z",settings:{authority:"TCCA",level:"airworthiness",outcome:MANUAL_OUTCOMES[2]}}];
 const rows=manualFollowups(settings,checks,health,true,now);
 assert.equal(rows.length,2);assert.equal(rows[0].check,checks[0]);assert.match(rows[0].status,/failure/);assert.equal(rows[1].check,null);
 assert.equal(manualFollowups(settings,[],health,false,now).length,2);
});
