import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

const sql = name => readFile(new URL(`../supabase/migrations/${name}`, import.meta.url), "utf8");
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const company = id(1), owner = id(2), reviewer = id(3), person = id(4), assessment = id(5);
const version = "2026-12-24T10:00:00.000Z";

test("CAPA effectiveness decisions remain authorised, atomic and retry-safe", async t => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role;
      create schema auth;
      create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
      create function auth.role() returns text language sql as $$ select current_user::text $$;
      create table public.organization_people (
        id uuid primary key, organization_id uuid, user_id uuid, account_type text, account_status text,
        created_at timestamptz default now()
      );
      create table public.assessments (id uuid primary key, organization_id uuid, owner_id uuid);
      create table public.rca_cases (
        id uuid primary key, organization_id uuid, owner_id uuid, case_type text, status text,
        assessment_id uuid, assessment_finding_id uuid, updated_at timestamptz, closed_at timestamptz,
        capa_current_stage text, closure_summary text, workflow_profile text default 'general_8d',
        check (status <> 'closed' or (closed_at is not null and nullif(btrim(closure_summary), '') is not null))
      );
      create table public.rca_capa_stages (
        id uuid default gen_random_uuid() primary key, case_id uuid, owner_id uuid,
        stage text, stage_order integer, narrative text, evidence_reference text, review_data jsonb,
        completed_at timestamptz, completed_by uuid, due_date date, decision text, updated_at timestamptz
      );
      create table public.assessment_findings (
        id uuid primary key, assessment_id uuid, owner_id uuid, linked_rca_case_id uuid,
        status text, closure_approved_at timestamptz, closure_approved_by_person_id uuid, updated_at timestamptz
      );
      create table public.rca_case_events (
        case_id uuid, owner_id uuid, event_type text, discipline integer, summary text, event_data jsonb
      );
      create function public.set_case_updated_at() returns trigger language plpgsql as
        $$ begin new.updated_at := clock_timestamp(); return new; end $$;
      create trigger update_case_timestamp before update on public.rca_cases
        for each row execute function public.set_case_updated_at();
      grant select, update on public.rca_cases, public.rca_capa_stages, public.assessment_findings to service_role;
      grant select on public.organization_people, public.assessments, public.rca_case_events to service_role;
      grant insert on public.rca_case_events to service_role;
    `);
    const integrity = await sql("20261029_rca_workflow_integrity.sql");
    for (const fn of ["rca_guard_child_write", "rca_guard_case_write", "rca_after_capa_revision", "rca_check_capa_completion"]) {
      const start = integrity.indexOf("create or replace function public." + fn + "(");
      await db.exec(integrity.slice(start, integrity.indexOf("end $$;", start) + "end $$;".length));
    }
    await db.exec(`
      create trigger guard_case before update on public.rca_cases
        for each row execute function public.rca_guard_case_write();
      create trigger guard_stage before insert or update on public.rca_capa_stages
        for each row execute function public.rca_guard_child_write();
      create trigger complete_stage before insert or update on public.rca_capa_stages
        for each row execute function public.rca_check_capa_completion();
      create trigger revise_stage after update on public.rca_capa_stages
        for each row execute function public.rca_after_capa_revision();
    `);
    await db.exec(await sql("202612241110_capa_atomic_effectiveness_decision.sql"));
    await db.query("insert into public.organization_people (id,organization_id,user_id,account_type,account_status) values ($1,$2,$3,'system','active')", [person, company, reviewer]);
    await db.query("insert into public.assessments values ($1,$2,$3)", [assessment, company, owner]);

    async function addCase(n) {
      const caseId = id(n), findingId = id(n + 100);
      await db.exec("reset role");
      await db.query(`insert into public.rca_cases (id,organization_id,owner_id,case_type,status,assessment_id,
        assessment_finding_id,updated_at,capa_current_stage)
        values ($1,$2,$3,'capa','effectiveness_review',$4,$5,$6,'effectiveness_review')`,
      [caseId, company, owner, assessment, findingId, version]);
      await db.query("insert into public.assessment_findings values ($1,$2,$3,$4,'verification',null,null,null)", [findingId, assessment, owner, caseId]);
      const names = ["correction", "cause_analysis", "corrective_action", "effectiveness_review"];
      for (const [index, stage] of names.entries()) {
        await db.query(`insert into public.rca_capa_stages (case_id,owner_id,stage,stage_order,
          narrative,evidence_reference,completed_at,completed_by)
          values ($1,$2,$3,$4,'Evidence-supported record','Fixture reference',$5,$6)`,
        [caseId, owner, stage, index + 1, index < 3 ? version : null, index < 3 ? owner : null]);
      }
      return caseId;
    }

    async function submit(caseId, options = {}) {
      const { role = "service_role", outcome = "effective", actor = reviewer, scope = company,
        summary = "Controls passed the monitoring sample.", expected = version, intent = "complete" } = options;
      await db.exec(role === "authenticated" ? "reset role; set role authenticated" : "reset role; set role service_role");
      try {
        return await db.query(`select public.complete_capa_effectiveness_review(
          $1,$2,$3,$4,$5,$6,$7,'Independent conclusion','Test sample','Trace and challenge','Three cycles',$8,null)`,
        [caseId, scope, owner, actor, expected, intent, outcome, summary]);
      } finally {
        await db.exec("reset role");
      }
    }

    async function state(caseId) {
      const { rows } = await db.query(`select c.status, c.capa_current_stage as stage, c.closure_summary,
        f.status as finding, f.closure_approved_by_person_id as approver, r.decision, r.completed_by,
        (select count(*)::integer from public.rca_capa_stages x where x.case_id=c.id and x.completed_at is not null) as completed,
        (select count(*)::integer from public.rca_case_events e where e.case_id=c.id
          and e.event_type in ('capa_closed','capa_effectiveness_rejected')) as decisions
        from public.rca_cases c join public.rca_capa_stages r on r.case_id=c.id and r.stage='effectiveness_review'
        join public.assessment_findings f on f.id=c.assessment_finding_id where c.id=$1`, [caseId]);
      return rows[0];
    }

    await t.test("effective decision closes the case and linked finding once, even on retry", async () => {
      const caseId = await addCase(10);
      await submit(caseId);
      await submit(caseId);
      assert.deepEqual(await state(caseId), {
        status: "closed", stage: "closed", closure_summary: "Controls passed the monitoring sample.",
        finding: "closed", approver: person, decision: "effective", completed_by: reviewer,
        completed: 4, decisions: 1,
      });
    });

    await t.test("ineffective decision unlocks corrective action and retains the open finding", async () => {
      const caseId = await addCase(11);
      await submit(caseId, { outcome: "ineffective", summary: null });
      await submit(caseId, { outcome: "ineffective", summary: null });
      assert.deepEqual(await state(caseId), {
        status: "active", stage: "corrective_action", closure_summary: null,
        finding: "verification", approver: null, decision: "ineffective", completed_by: null,
        completed: 2, decisions: 1,
      });
    });

    await t.test("saving a provisional ineffective decision leaves the case awaiting review", async () => {
      const caseId = await addCase(14);
      await submit(caseId, { outcome: "ineffective", summary: null, intent: "save" });
      const saved = await state(caseId);
      assert.equal(saved.status, "effectiveness_review");
      assert.equal(saved.stage, "effectiveness_review");
      assert.equal(saved.completed, 3);
      assert.equal(saved.decision, null);
      assert.equal(saved.decisions, 0);
      const { rows: [draft] } = await db.query(
        "select review_data->>'draft_decision' as decision from public.rca_capa_stages where case_id=$1 and stage_order=4",
        [caseId],
      );
      assert.equal(draft.decision, "ineffective");
    });

    await t.test("missing summary, an implementer, stale form and cross-company requests are rejected", async () => {
      const caseId = await addCase(12);
      const before = await state(caseId);
      await assert.rejects(submit(caseId, { summary: "  " }), /closure summary/);
      await assert.rejects(submit(caseId, { actor: owner }), /cannot perform their own/);
      await assert.rejects(submit(caseId, { actor: id(700) }), /active access/);
      await assert.rejects(submit(caseId, { scope: id(701) }), /authorised company/);
      await assert.rejects(submit(caseId, { expected: "2026-12-24T09:00:00Z" }), /case has changed/);
      await assert.rejects(submit(caseId, { role: "authenticated" }), /permission denied/);
      assert.deepEqual(await state(caseId), before);
    });

    await t.test("an audit write failure rolls back the review, case and finding and can be retried", async () => {
      const caseId = await addCase(13);
      const before = await state(caseId);
      await db.exec("alter table public.rca_case_events add constraint test_audit_failure check (event_type <> 'capa_closed') not valid");
      await assert.rejects(submit(caseId), /test_audit_failure/);
      assert.deepEqual(await state(caseId), before);
      await db.exec("alter table public.rca_case_events drop constraint test_audit_failure");
      await submit(caseId);
      const result = await state(caseId);
      assert.equal(result.status, "closed");
      assert.equal(result.finding, "closed");
      assert.equal(result.decisions, 1);
    });
  } finally {
    await db.close();
  }
});
