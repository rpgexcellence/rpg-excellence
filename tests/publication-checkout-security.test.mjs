import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

test("guest checkout C-Test: source route handlers, payment boundaries and all 34 download assets", () => {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const runner = fileURLToPath(new URL("./fixtures/publication-checkout-security-assurance.mjs", import.meta.url));
  const result = spawnSync(process.execPath, ["--experimental-vm-modules", runner], {
    cwd:root, encoding:"utf8", timeout:45000, maxBuffer:2*1024*1024,
  });
  assert.equal(result.status, 0, result.stdout + "\n" + result.stderr);
  const summary = JSON.parse(result.stdout);
  assert.deepEqual(summary.stats, {pass:190,fail:0,finding:0,"unexpected-pass":0});
  assert.equal(summary.products,17);
  assert.equal(summary.assetLinks,34);
});
