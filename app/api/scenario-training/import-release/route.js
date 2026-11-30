import { createHash, timingSafeEqual } from "node:crypto";
import { scenarioTrainingBucket, SCENARIO_DOCUMENTS, SCENARIO_RELEASE_DIR } from "../../../../lib/scenario-training-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const expires = Date.parse("2026-11-30T17:30:00Z");
const permitDigest = Buffer.from("b20c9d283ae8c2420e203b0a7bacc89666ffd209c6bc18737c46581d592a283d", "hex");
const digests = {
  lead: "770e411f9e937315386b1c1d918a49bc016cdb0b63a3929217def0a9c5bd9ab5",
  audit: "80f45724bb1e10d117a5c31bf8bc50a067306a709a945ed6e8be725591c979d1",
  inspect: "b14d2b44eff0c0035caf698fcbf30c5a3f870e569085df48415b9d89c5ea37a2",
};
const expectedSize = Object.values(SCENARIO_DOCUMENTS).reduce((total, size) => total + size, 0);
const sha256 = bytes => createHash("sha256").update(bytes).digest();
const response = (result, status) => Response.json(result, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  const authorization = request.headers.get("authorization") ?? "";
  if (Date.now() >= expires || !/^Bearer [a-f0-9]{64}$/.test(authorization) ||
      !timingSafeEqual(permitDigest, sha256(authorization.slice(7)))) return new Response(null, { status: 404 });

  if (request.headers.get("content-type") !== "application/octet-stream" ||
      Number(request.headers.get("content-length")) !== expectedSize) {
    return response({ error: "Unexpected release size or format." }, 400);
  }
  const body = Buffer.from(await request.arrayBuffer());
  let offset = 0;
  const files = Object.entries(SCENARIO_DOCUMENTS).map(([track, size]) => {
    const bytes = body.subarray(offset, offset + size);
    offset += size;
    return { track, bytes };
  });
  if (body.length !== expectedSize || files.some(({ track, bytes }) => sha256(bytes).toString("hex") !== digests[track])) {
    return response({ error: "Training documents did not match the release." }, 400);
  }

  const bucket = await scenarioTrainingBucket();
  if (!bucket) return response({ error: "Private training storage is unavailable." }, 503);

  const results = await Promise.all(files.map(async ({ track, bytes }) => {
    const path = SCENARIO_RELEASE_DIR + "/" + track + ".html";
    await bucket.upload(path, bytes, { contentType: "text/html", upsert: false });
    const { data } = await bucket.download(path);
    const verified = data && sha256(Buffer.from(await data.arrayBuffer())).toString("hex") === digests[track];
    return [track, verified ? "verified" : "verification_failed"];
  }));
  return response(Object.fromEntries(results), results.every(([, state]) => state === "verified") ? 200 : 503);
}
