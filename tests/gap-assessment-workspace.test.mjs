import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { allowsGapAssessment, gapAssessmentLevel } from "../lib/gap-assessment-permissions.mjs";
import { workspaceDestination, workspaceRequestAllowed } from "../lib/company-workspace-selection.mjs";

const company = { id: "company", owner_id: "owner" };
const actor = { id: "member" };
const person = { id: "person", user_id: actor.id, organization_id: company.id, account_status: "active", account_type: "system" };
const grant = { person_id: person.id, organization_id: company.id, module_key: "assessments", scope_type: "organisation", access_level: "admin" };
const context = { user: actor, organization: company, person, permissions: [grant] };
const assessment = { id: "11111111-1111-4111-8111-111111111111", organization_id: company.id, owner_id: company.owner_id };
const foreign = { ...assessment, id: "22222222-2222-4222-8222-222222222222", organization_id: "other-company" };
const standalone = { ...assessment, id: "33333333-3333-4333-8333-333333333333", workspace_type: "soa_only" };

const code = await readFile(new URL("../lib/assessment-organization-access.js", import.meta.url), "utf8");
const makeAccess = new Function(
  "requireSelectedCompanyWorkspace", "getOrganizationAccess", "createClient", "createAdminClient",
  "allowsGapAssessment", "gapAssessmentLevel", "getUserSubscription", "hasActiveSubscription",
  "getAssessmentAccessState", "redirect",
  code.replace(/^import .*;$/gm, "").replace(/^export /gm, "") +
    "\nreturn { getAssessmentOrganizationAccess, requireWorkspaceAssessmentWrite };",
);

function setup(workspace, selected = true, active = true) {
  const calls = [];
  const client = {
    from(table) {
      assert.equal(table, "assessments");
      const filters = new Map();
      return {
        select() { return this; },
        eq(key, value) { filters.set(key, value); return this; },
        async maybeSingle() {
          calls.push(filters);
          return { data: [assessment, foreign, standalone].find(row =>
            [...filters.entries()].every(([key, value]) => row[key] === value)) ?? null };
        },
      };
    },
  };
  const session = { from: client.from };
  const access = makeAccess(
    async () => selected ? { access: workspace } : null, async () => workspace,
    async () => session, () => client, allowsGapAssessment, gapAssessmentLevel,
    async ownerId => { assert.equal(ownerId, company.owner_id); return { active }; },
    subscription => subscription.active,
    async () => ({ canEditAssessment: true, canManageRemediation: true }),
    destination => { throw new Error(destination); },
  );
  return { access, calls };
}

test("selected workspace exposes only implemented Gap Assessment routes", () => {
  for (const path of ["/portal/history?view=completed", ...["", "/summary", "/findings", "/report", "/executive-report/pdf"].map(
    suffix => "/portal/assessments/" + assessment.id + suffix
  )]) {
    assert.equal(workspaceRequestAllowed(path), true);
    assert.equal(workspaceDestination(path, true), path);
  }
  assert.equal(workspaceRequestAllowed("/portal/assessments/" + assessment.id + "/soa"), false);
  assert.equal(workspaceRequestAllowed("/portal/assessments/invalid-id"), false);
});

test("an active company member needs an explicit organisation-wide assessment grant", async () => {
  for (const snapshot of [
    { ...context, permissions: [], isCompanyAdministrator: true },
    { ...context, permissions: [{ ...grant, scope_type: "site" }] },
    { ...context, permissions: [{ ...grant, organization_id: foreign.organization_id }] },
    { ...context, person: { ...person, account_status: "suspended" } },
  ]) {
    const { access, calls } = setup(snapshot);
    assert.equal((await access.getAssessmentOrganizationAccess(assessment.id)).allowed, false);
    assert.equal(calls.length, 0);
  }
});

test("member admin sees same-company records with the record owner preserved", async () => {
  for (const selected of [true, false]) {
    const { access, calls } = setup(context, selected);
    const result = await access.requireWorkspaceAssessmentWrite(assessment.id, "approve", true);
    assert.equal(result.user.id, actor.id);
    assert.equal(result.recordOwnerId, assessment.owner_id);
    assert.notEqual(result.referenceClient, result.client);
    assert.equal(calls[0].get("organization_id"), company.id);
    assert.equal((await access.getAssessmentOrganizationAccess(foreign.id)).allowed, false);
    assert.equal((await access.getAssessmentOrganizationAccess(standalone.id)).allowed, false);
  }
});

test("viewers cannot write, contributors cannot verify and expired plans retain read access", async () => {
  for (const level of ["view", "contribute"]) {
    const { access } = setup({ ...context, permissions: [{ ...grant, access_level: level }] });
    assert.equal((await access.getAssessmentOrganizationAccess(assessment.id)).allowed, true);
    await assert.rejects(access.requireWorkspaceAssessmentWrite(assessment.id, "review", true), /assessment_access/);
  }
  const { access } = setup(context, true, false);
  assert.equal((await access.getAssessmentOrganizationAccess(assessment.id)).allowed, true);
  await assert.rejects(access.requireWorkspaceAssessmentWrite(assessment.id), /read-only/);
});

test("legacy owner access remains available and an explicit selection restricts record reads", async () => {
  const owner = { ...context, user: { id: company.owner_id }, person: null, permissions: [] };
  const legacy = setup(owner, false);
  const ownerRecord = await legacy.access.requireWorkspaceAssessmentWrite(assessment.id);
  assert.equal(ownerRecord.isOwner, true);
  assert.equal(ownerRecord.referenceClient, ownerRecord.client);
  assert.equal(legacy.calls[0].get("owner_id"), company.owner_id);
  const selected = setup(owner);
  assert.equal((await selected.access.getAssessmentOrganizationAccess(foreign.id)).allowed, false);
});
