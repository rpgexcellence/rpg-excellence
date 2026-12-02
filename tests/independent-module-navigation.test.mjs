import assert from "node:assert/strict";
import test from "node:test";
import { navigationForAccess, portalGroupActive } from "../lib/portalNavigation.js";
import { allowedTaskSources } from "../lib/task-module-access.mjs";
import { platformAccessLevels, STANDARD_PLATFORM_ACCESS } from "../lib/people-access.js";

const findingsFor = groups => navigationForAccess({ groups }).find(group => group.id === "findings");

test("independent NC and inspection links respect their respective grants", () => {
  const nc = findingsFor(["findings", "nonconformity"]);
  assert.equal(nc.href, "/portal/internal-audit-actions");
  assert.deepEqual(nc.children.map(child => child.label), ["NC Register", "NC Management Board"]);
  const inspections = findingsFor(["findings", "inspection"]);
  assert.equal(inspections.href, "/portal/internal-audit-actions?source=workplace_inspection");
  assert.deepEqual(inspections.children.map(child => child.label), ["Workplace Inspection findings", "Workplace Inspections"]);
  assert.equal(portalGroupActive(inspections, "/portal/internal-audit-actions", "source=workplace_inspection"), true);
  assert.equal(findingsFor(["audits", "health"]), undefined);
});

test("inspection work is separate from general risk tasks and training navigation", () => {
  assert.deepEqual([...allowedTaskSources({ workspaceGroups: ["inspection"] })], ["inspection"]);
  assert.deepEqual([...allowedTaskSources({ workspaceGroups: ["health"] })], ["risk", "permit", "moc"]);
  assert.equal(allowedTaskSources({ groups: ["inspection"], workspaceGroups: [] }).has("inspection"), false);
});

test("the permissions grid describes standard access and offers only read-only POWRA supervision", () => {
  assert.ok(STANDARD_PLATFORM_ACCESS.dashboard);
  assert.ok(STANDARD_PLATFORM_ACCESS.training);
  assert.deepEqual(platformAccessLevels("powra_supervision").map(([level]) => level), ["none", "view"]);
  assert.ok(platformAccessLevels("nonconformity").some(([level]) => level === "approve"));
});
