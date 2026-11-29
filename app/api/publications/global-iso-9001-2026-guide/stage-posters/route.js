import { createHash, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "../../../../../lib/supabase/admin";
import { GLOBAL_ISO9001_FILES, getPrivateGlobalIso9001Storage, globalIso9001Path } from "../../../../../lib/global-iso9001-publication-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const deadline = Date.parse("2026-11-29T13:03:15.650759+00:00");
const tokenHash = Buffer.from("cc2044f0cdfa9db2943f3bb9c7e054769930ee516e611356fb84de8a1f692a75", "hex");
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const parts = [{"size": 3600000, "sha256": "ac779ec60906f7363fb7886041e355d71433effefb3a7ac862f2c1008cd28a25"}, {"size": 3609009, "sha256": "0044002ca6a81fe3d059a5074db4e81b78e0f9563710af08531b58d0bad53a66"}];
const expectedDigest = "e02f38c78f8ac3e9ad16ea2a79b9e7d18424f75ff9c150bf4ccdde0c16a67f97";
const file = GLOBAL_ISO9001_FILES.posters;
const path = globalIso9001Path(file);
const partPaths = parts.map((_, index) => path + ".part-" + index);
const reply = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

async function read(bucket, key) {
  const { data, error } = await bucket.download(key);
  return error || !data ? null : Buffer.from(await data.arrayBuffer());
}

export async function POST(request) {
  const authorization = request.headers.get("authorization") ?? "";
  if (Date.now() >= deadline || !/^Bearer [0-9a-f]{64}$/.test(authorization) ||
      !timingSafeEqual(tokenHash, Buffer.from(digest(authorization.slice(7)), "hex"))) {
    return reply({ error: "Not found." }, 404);
  }

  const step = new URL(request.url).searchParams.get("step");
  if (!["0", "1", "finish"].includes(step)) return reply({ error: "Unknown stage." }, 400);
  try {
    const storage = createAdminClient().storage;
    const { error: bucketError } = await storage.getBucket(file.bucket);
    if (bucketError) await storage.createBucket(file.bucket, { public: false, fileSizeLimit: "10MB", allowedMimeTypes: [file.type] });
    const bucket = await getPrivateGlobalIso9001Storage(file);
    if (!bucket) return reply({ error: "Private storage unavailable." }, 503);

    if (step !== "finish") {
      const index = Number(step);
      const part = parts[index];
      if (Number(request.headers.get("content-length")) !== part.size) return reply({ error: "Unexpected size." }, 400);
      const payload = Buffer.from(await request.arrayBuffer());
      if (payload.length !== part.size || digest(payload) !== part.sha256) return reply({ error: "Unexpected part." }, 400);
      await bucket.upload(partPaths[index], payload, { contentType: file.type, upsert: false });
      const stored = await read(bucket, partPaths[index]);
      return stored && digest(stored) === part.sha256 ? reply({ verifiedPart: index }) : reply({ error: "Part not verified." }, 503);
    }

    const existing = await read(bucket, path);
    if (existing && digest(existing) !== expectedDigest) return reply({ error: "Different file already present." }, 409);
    if (!existing) {
      const storedParts = await Promise.all(partPaths.map((key) => read(bucket, key)));
      if (storedParts.some((bytes, index) => !bytes || digest(bytes) !== parts[index].sha256)) {
        return reply({ error: "Missing or invalid part." }, 409);
      }
      const payload = Buffer.concat(storedParts);
      if (digest(payload) !== expectedDigest || payload.length !== file.size) return reply({ error: "Unexpected PDF." }, 409);
      await bucket.upload(path, payload, { contentType: file.type, upsert: false });
    }
    const stored = await read(bucket, path);
    if (!stored || digest(stored) !== expectedDigest) return reply({ error: "PDF not verified." }, 503);
    const { error: cleanupError } = await bucket.remove(partPaths);
    if (cleanupError) return reply({ error: "PDF verified but private parts not removed." }, 503);
    return reply({ verified: true, bytes: stored.length });
  } catch {
    return reply({ error: "Cannot stage PDF." }, 503);
  }
}
