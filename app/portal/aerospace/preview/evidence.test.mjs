import test from 'node:test';
import assert from 'node:assert/strict';
import {bucket, selectEvidence} from './evidence.mjs';
const today='2026-12-16',now=Date.parse(today+'T10:00Z');
const item=(due,extra={})=>selectEvidence([{id:'uat',title:'Aviation',status:'open',intake_details:{aviation:{due}},...extra}],3,5)[0].due;
for(const [due,expected] of [
 ['2026-12-16T09:59:59Z','Overdue'],['2026-12-16T10:00:00Z','Overdue'],
 ['2026-12-16T10:00:01Z','Today'],['2026-12-16T10:30:00+01:00','Overdue'],
 ['2027-01-15T22:00:00Z','Next 30 days'],['2027-01-16T00:00:00Z','Later'],
 [today,'Today'],[null,'Undated']
])test('Reporting deadline '+due,()=>assert.equal(bucket(item(due),today,now),expected));
test('Reported and closed records have no active deadline',()=>{
 for(const r of [{regulatory_reported_at:today},{status:'closed'}])assert.equal(item(today,r),null);
});
test('Ordinary review dates stay date-only',()=>assert.equal(bucket(today,today,now),'Today'));
