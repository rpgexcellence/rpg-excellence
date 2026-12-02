import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import { canAccessExecutiveWorkspace } from "../lib/executive-workspace.js";

const company = { id: "company" };
const user = { id: "member" };
const person = { user_id: user.id, organization_id: company.id, account_type: "system", account_status: "active" };
const context = { user, organization: company, person };

test("the executive workspace is visible to active system users in their own company", () => {
  assert.equal(canAccessExecutiveWorkspace(context), true);
  assert.equal(canAccessExecutiveWorkspace({ ...context, isOwner: true, person: null }), true);
  assert.equal(canAccessExecutiveWorkspace({ ...context, user: null }), false);
  assert.equal(canAccessExecutiveWorkspace({ ...context, organization: null }), false);
  assert.equal(canAccessExecutiveWorkspace({ ...context, organization: { id: "other" } }), false);
  assert.equal(canAccessExecutiveWorkspace({ ...context, user: { id: "other" } }), false);
  assert.equal(canAccessExecutiveWorkspace({ ...context, person: { ...person, account_type: "directory" } }), false);
  assert.equal(canAccessExecutiveWorkspace({ ...context, isCompanyAdministrator: true, person: { ...person, account_status: "suspended" } }), false);
});

const asset = (file) => readFile(new URL(`../private-assets/executive-workspace/${file}`, import.meta.url), "utf8");
const [data, script] = await Promise.all([asset("data.js"), asset("app.js")]);

function preview(canEdit) {
  const elements = new Map();
  function element(id) {
    if (id === "trend") return null;
    if (!elements.has(id)) elements.set(id, {
      innerHTML: "", dataset: {}, addEventListener() {}, querySelector: element,
      classList: { toggle() {} }, showModal() { this.open = true; },
    });
    return elements.get(id);
  }
  const runtime = vm.createContext({
    document: {
      body: { dataset: { embedded: "true", initialView: "review", canEdit } },
      getElementById: element, querySelectorAll: () => [], addEventListener() {},
    },
    window: { addEventListener() {} },
  });
  vm.runInContext(data, runtime);
  vm.runInContext(script, runtime);
  return { runtime, element, run: (statement) => vm.runInContext(statement, runtime) };
}

test("readers can inspect the evidence pack but cannot open or submit editing forms", () => {
  const { element, run } = preview("false");
  assert.match(element("content").innerHTML, /Review input pack/);
  assert.doesNotMatch(element("content").innerHTML, /data-open="(?:capture|decision)"/);
  run("showDetails('sources')");
  assert.equal(element("dialog-title").textContent, "Module sources");
  run("showDetails('capture'); showDetails('decision', 0)");
  assert.equal(element("dialog-title").textContent, "Module sources");
  for (const formId of ["snapshot-form", "decision-form"]) {
    let prevented = false;
    const save = run("saveOutput");
    save({ target: { id: formId }, preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
  }
  assert.equal(run("state.snapshots.length + state.decisions.length"), 0);
});

test("editors retain the review snapshot and draft decision forms", () => {
  const { element, run } = preview("true");
  assert.match(element("content").innerHTML, /data-open="capture"/);
  assert.match(element("content").innerHTML, /data-open="decision"/);
  run("showDetails('capture')");
  assert.match(element("dialog-body").innerHTML, /snapshot-form/);
  run("showDetails('decision', 0)");
  assert.match(element("dialog-body").innerHTML, /decision-form/);
});
