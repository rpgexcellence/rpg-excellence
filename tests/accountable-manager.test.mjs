import test from "node:test";
import assert from "node:assert/strict";
import {measures,aggregatePosition,regulatoryCoverage,matchesFramework,trendMonths} from "../app/portal/aerospace/preview/executive-metrics.mjs";
const baseline={rows:[],audits:[],findings:[],actions:[],people:null,suppliers:null,currentApproval:()=>false,currentPerson:()=>false,day:"2026-12-14",now:Date.parse("2026-12-14")};
test("empty registers never create green assurance",()=>{
 const {cards}=measures(baseline);
 assert.equal(cards.length,12);
 assert.ok(cards.every(x=>x.state==="neutral"));
 assert.equal(aggregatePosition(cards).state,"neutral");
});
test("known unacceptable risks remain visible when coverage is incomplete",()=>{
 const {cards}=measures({...baseline,rows:[{source:1,status:"open",executive:{pass:1,total:2,unknown:1}},{source:1,status:"open"}]});
 assert.equal(cards[1].state,"alert");assert.equal(cards[1].value,"1+");assert.equal(cards[1].total,0);
 assert.ok(aggregatePosition(cards).gaps.includes(cards[1]));
});
test("partial regulatory finding classification preserves open graded exceptions",()=>{
 const {cards}=measures({...baseline,findings:[{status:"open",aviation_grade:"Level 1"},{status:"open"}]});
 assert.equal(cards[2].state,"alert");assert.equal(cards[2].value,"1+");
});
test("confirmed assessed zero differs from missing evidence",()=>{
 const {cards}=measures({...baseline,rows:[{source:1,status:"open",executive:{pass:0,total:4,unknown:0}}]});
 assert.equal(cards[1].value,"0");assert.equal(cards[1].state,"good");
});
test("UK CAA and EASA framework matches stay separate",()=>{
 assert.ok(matchesFramework("UK CAA Part 145","UK Part 145"));
 assert.ok(!matchesFramework("EASA Part 145","UK Part 145"));
 const rows=[{source:0,rule:"UK CAA Part 145",executive:{total:4,pass:3}},{source:0,rule:"EASA Part 145",executive:{total:10,pass:10}}];
 const r=regulatoryCoverage(rows,[]);
 assert.equal(r.find(x=>x.name==="UK Part 145").coverage,75);
 assert.equal(r.find(x=>x.name==="EASA Part 145").coverage,100);
 assert.equal(r.find(x=>x.name==="AS9100").coverage,null);
});
test("rolling months retain empty evidence and exclude out-of-period dates",()=>{
 const trend=trendMonths([{when:"2026-12-07",pass:true},{when:"2026-12-09",pass:false},{when:"2025-12-01",pass:true}],"2026-12-14");
 assert.equal(trend.length,12);assert.equal(trend[0].month,"2026-01");
 assert.equal(trend[0].total,0);assert.equal(trend[11].n,1);assert.equal(trend[11].total,2);
});
test("supplier approval evidence required for validated coverage",()=>{
 const {cards}=measures({...baseline,suppliers:{suppliers:[{id:1,criticality:"high"}],regulatoryApprovals:null}});
 assert.equal(cards[7].state,"neutral");
});
test("verified supplier not applicable only when all providers classified noncritical",()=>{
 const {cards}=measures({...baseline,suppliers:{suppliers:[{id:1,criticality:"low"}],regulatoryApprovals:[]}});
 assert.equal(cards[7].state,"na");
});
