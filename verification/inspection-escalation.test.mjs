import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

const id = n => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
const company = id(1), otherCompany = id(2), owner = id(3), verifier = id(4);
const ownerPerson = id(5), verifierPerson = id(6);
const version = "2026-12-25T10:00:00Z";
const migration = name => readFile(new URL("../supabase/migrations/" + name, import.meta.url), "utf8");

test("inspection dispositions, independent closure and CAPA traceability", async t => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role;
      create table organization_people(id uuid primary key,organization_id uuid,user_id uuid,account_status text,account_type text default 'system',created_at timestamptz default now());
      create table hs_workplace_inspections(
        id uuid primary key,organization_id uuid,owner_id uuid,status text,administration_location_id uuid,
        updated_at timestamptz,updated_by_user_id uuid,closed_at timestamptz,closed_by_user_id uuid,closure_requested_at timestamptz
      );
      create table hs_workplace_inspection_findings(
        id uuid primary key,organization_id uuid,inspection_id uuid,finding_reference text,title text,description text,
        finding_type text,priority text,stop_work_applied boolean,status text,updated_at timestamptz
      );
      create table hs_workplace_inspection_actions(
        id uuid primary key,organization_id uuid,inspection_id uuid,finding_id uuid,action_reference text,
        status text,created_by_user_id uuid,updated_by_user_id uuid,updated_at timestamptz,responsible_person_id uuid,
        verifier_person_id uuid,completion_evidence text,completion_comment text,completed_at timestamptz,completed_by_user_id uuid,
        verification_result text,effectiveness_result text,verification_comment text,verified_at timestamptz,verified_by_user_id uuid
      );
      create table hs_workplace_inspection_history(
        organization_id uuid,inspection_id uuid,event_type text,actor_user_id uuid,reason text,before_values jsonb,after_values jsonb
      );
      create table rca_cases(
        id uuid primary key default gen_random_uuid(),case_reference text default 'DEMO-CAPA',owner_id uuid,organization_id uuid,
        source_type text constraint rca_cases_source_type_check check (source_type in ('standalone','assessment_finding')),
        title text,problem_statement text,severity text,status text,method text,case_type text,capa_current_stage text,
        leader_person_id uuid,accountable_person_id uuid,effectiveness_verifier_person_id uuid,target_close_date date,
        administration_location_id uuid,closed_at timestamptz,updated_at timestamptz default now(),closure_summary text,
        assessment_finding_id uuid,assessment_id uuid
      );
      create table rca_case_events(case_id uuid,owner_id uuid,event_type text,discipline integer,summary text,event_data jsonb);
      create table rca_capa_stages(id uuid primary key default gen_random_uuid(),case_id uuid,owner_id uuid,stage text,stage_order int,narrative text,
        evidence_reference text,review_data jsonb,decision text,completed_at timestamptz,completed_by uuid,updated_at timestamptz,due_date date);
      create table assessments(id uuid,organization_id uuid,owner_id uuid);
      create table assessment_findings(id uuid,assessment_id uuid,owner_id uuid,linked_rca_case_id uuid,
        status text,closure_approved_at timestamptz,closure_approved_by_person_id uuid,updated_at timestamptz);
    `);
    await db.exec(await migration("202612241110_capa_atomic_effectiveness_decision.sql"));
    await db.exec(await migration("202612251100_workplace_finding_escalation.sql"));
    await db.query("insert into organization_people(id,organization_id,user_id,account_status) values ($1,$2,$3,'active'),($4,$2,$5,'active')",
      [ownerPerson, company, owner, verifierPerson, verifier]);

    async function finding(n, type = "unsafe_condition", priority = "low") {
      const inspection = id(n), finding = id(n + 1);
      await db.query("insert into hs_workplace_inspections (id,organization_id,owner_id,status,updated_at) values($1,$2,$3,'in_progress',$4)",
        [inspection, company, owner, version]);
      await db.query(`insert into hs_workplace_inspection_findings
        (id,organization_id,inspection_id,finding_reference,title,description,finding_type,priority,stop_work_applied,status,updated_at)
        values($1,$2,$3,$4,'Demo finding','Synthetic evidence',$5,$6,false,'open',$7)`,
        [finding, company, inspection, "WPI-F-" + n, type, priority, version]);
      return { inspection, finding };
    }
    async function status(record) {
      const { rows } = await db.query(`select f.status, f.disposition, f.updated_at, i.status as inspection,
        (select count(*)::int from rca_cases where workplace_inspection_finding_id=f.id) as cases,
        (select count(*)::int from hs_workplace_inspection_history h
          where h.event_type='finding_closed' and h.after_values->>'finding_id'=f.id::text) as closures
        from hs_workplace_inspection_findings f join hs_workplace_inspections i on i.id=f.inspection_id
        where f.id=$1`, [record.finding]);
      return rows[0];
    }
    const assess = async (record, options = {}) => {
      const {
        classification = "isolated_minor", signals = [], method = null, cause = null, override = null,
        organization = company, lead = method && ownerPerson, reviewer = method && verifierPerson,
        expected = (await status(record)).updated_at,
      } = options;
      return db.query("select assess_workplace_finding($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)",
        [organization, record.inspection, record.finding, verifier, expected, classification, signals,
          "Reviewed the simulated risk and control evidence.", cause, override, method, lead, reviewer, method && "2027-01-25"]);
    };
    const addAction = (record, n) => db.query(`insert into hs_workplace_inspection_actions
      (id,organization_id,inspection_id,finding_id,action_reference,status,created_by_user_id,responsible_person_id,verifier_person_id)
      values($1,$2,$3,$4,$5,'open',$6,$7,$8)`,
      [id(n), company, record.inspection, record.finding, "WPI-A-" + n, owner, ownerPerson, verifierPerson]);
    const approve = record => db.query("update hs_workplace_inspections set status='actions_open' where id=$1", [record.inspection]);
    const submit = (record, n, actor = owner) => db.query(
      "select submit_workplace_inspection_action($1,$2,$3,$4,'Synthetic evidence',null)", [company, record.inspection, id(n), actor]);
    const verify = (record, n, result = "effective", actor = verifier) => db.query(
      "select verify_workplace_inspection_action($1,$2,$3,$4,$5,'Synthetic independent verification')",
      [company, record.inspection, id(n), actor, result]);

    await t.test("records good practice without opening a case and requires cause evaluation for Level 2", async () => {
      const positive = await finding(10, "positive_practice");
      await assess(positive, { classification: "positive_practice" });
      assert.equal((await status(positive)).status, "closed");
      assert.equal((await status(positive)).cases, 0);
      const improvement = await finding(20, "opportunity_for_improvement");
      await assert.rejects(assess(improvement, { classification: "improvement_accepted" }), /cause evaluation/);
      await assess(improvement, { classification: "improvement_accepted", cause: "Review the signage issue before rollout." });
      assert.equal((await status(improvement)).disposition, "managed_improvement");
      assert.equal((await status(improvement)).cases, 0);
    });

    await t.test("closes a low-risk finding once after both independently verified actions pass", async () => {
      const local = await finding(30);
      await addAction(local, 32);
      await addAction(local, 33);
      await assess(local);
      await approve(local);
      await assert.rejects(submit(local, 32, verifier), /assigned owner/);
      await submit(local, 32);
      await assert.rejects(verify(local, 32, "effective", owner), /independent verifier/);
      await verify(local, 32);
      assert.equal((await status(local)).status, "assigned");
      assert.equal((await status(local)).closures, 0);
      await submit(local, 33);
      await verify(local, 33);
      await assert.rejects(verify(local, 33), /not open for verification/);
      const result = await status(local);
      assert.equal(result.status, "closed");
      assert.equal(result.inspection, "completed");
      assert.equal(result.closures, 1);
      assert.equal(result.cases, 0);
    });

    await t.test("enforces the escalation criteria and checks scope and assessment revision", async () => {
      const mandatory = await finding(40, "unsafe_condition", "high");
      await assert.rejects(assess(mandatory, { organization: otherCompany, method: "capa" }), /no rows/);
      await assert.rejects(assess(mandatory, { override: "managed_improvement" }), /CAPA method/);
      await assess(mandatory, { method: "capa" });
      await assert.rejects(assess(mandatory, { method: "capa", expected: version }), /changed/);
      await assess(mandatory, { method: "capa" });
      assert.equal((await status(mandatory)).cases, 1);
      const criteria = ["statutory_breach","recurrence","multiple_areas","critical_control_failure","systemic_failure","ineffective_action","significant_harm","serious_danger"];
      for (const [index, criterion] of criteria.entries()) {
        const flagged = await finding(100 + index * 10);
        await assess(flagged, { signals: [criterion], method: "8d" });
        assert.equal((await status(flagged)).disposition, "formal_capa");
      }
    });

    await t.test("ineffective local verification requires formal reassessment and retires duplicate local work", async () => {
      const failed = await finding(50);
      await addAction(failed, 52);
      await assess(failed);
      await approve(failed);
      await submit(failed, 52);
      await verify(failed, 52, "not_effective");
      await assert.rejects(submit(failed, 52), /finding assessment/);
      await assert.rejects(assess(failed), /CAPA method/);
      await assess(failed, { method: "8d" });
      assert.equal((await db.query("select status from hs_workplace_inspection_actions where id=$1", [id(52)])).rows[0].status, "cancelled");
      assert.equal((await status(failed)).status, "assigned");
    });

    await t.test("the existing CAPA closure RPC closes its source inspection finding and writes one closure entry", async () => {
      const linked = await finding(60);
      await assess(linked, { override: "formal_capa", method: "capa" });
      await approve(linked);
      const { rows: [capa] } = await db.query("select id from rca_cases where workplace_inspection_finding_id=$1", [linked.finding]);
      await db.query("update rca_cases set status='effectiveness_review',capa_current_stage='effectiveness_review',updated_at=$1 where id=$2", [version, capa.id]);
      for (const [index, stage] of ["correction", "cause_analysis", "corrective_action", "effectiveness_review"].entries()) {
        await db.query("insert into rca_capa_stages(case_id,owner_id,stage,stage_order,completed_at,completed_by) values($1,$2,$3,$4,$5,$6)",
          [capa.id, owner, stage, index + 1, index < 3 ? version : null, index < 3 ? owner : null]);
      }
      const close = () => db.query(`select complete_capa_effectiveness_review(
        $1,$2,$3,$4,$5,'complete','effective','Independent findings','Evidence sample','Challenge check',
        'Three cycles','The inspection evidence meets the defined criteria.',null)`, [capa.id, company, owner, verifier, version]);
      await close();
      await close();
      assert.equal((await status(linked)).inspection, "completed");
      assert.equal((await status(linked)).closures, 1);
      assert.equal((await db.query("select count(*)::int n from rca_case_events where case_id=$1 and event_type='capa_closed'", [capa.id])).rows[0].n, 1);
    });
  } finally {
    await db.close();
  }
});
