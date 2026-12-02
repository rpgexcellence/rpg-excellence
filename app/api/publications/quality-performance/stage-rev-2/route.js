import { createHash, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "../../../../../lib/supabase/admin";

export const runtime = "nodejs";
const expiresAt = Date.parse("2026-12-02T14:40:27.377107+00:00");
const expectedToken = Buffer.from("b4cb9fe2a4543c7f3c0ef43c4f6ca76fa67baf58f04e7b2ad6fa8a2ce9653c2b", "hex");
const expectedSize = 2027178;
const expectedDigest = "c4cc87aaa47a6632234cbe97740adf21b6fafb3606587cadfff465f7f7e11121";
const bucketName = "rpg-paid-publications";
const objectPath = "decoding-quality-performance/rev-2/RPG_Decoding_Quality_Performance_Rev_2_Digital.pdf";
const digest = (bytes) => createHash("sha256").update(bytes).digest();
const reply = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  const authorization = request.headers.get("authorization") ?? "";
  if (Date.now() >= expiresAt || !/^Bearer [0-9a-f]{64}$/.test(authorization) ||
      !timingSafeEqual(expectedToken, digest(authorization.slice(7)))) {
    return reply({ error: "Not found." }, 404);
  }

  if (Number(request.headers.get("content-length")) !== expectedSize) {
    return reply({ error: "Unexpected file size." }, 400);
  }
  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length !== expectedSize || digest(bytes).toString("hex") !== expectedDigest) {
    return reply({ error: "Unexpected PDF." }, 400);
  }

  try {
    const storage = createAdminClient().storage;
    const { data: bucket, error: bucketError } = await storage.getBucket(bucketName);
    if (bucketError || bucket?.public !== false) return reply({ error: "Private storage unavailable." }, 503);

    const objects = storage.from(bucketName);
    await objects.upload(objectPath, bytes, { contentType: "application/pdf", upsert: false });
    const { data: stored, error } = await objects.download(objectPath);
    if (error || !stored || digest(Buffer.from(await stored.arrayBuffer())).toString("hex") !== expectedDigest) {
      return reply({ error: "Stored PDF could not be verified." }, 503);
    }
    return reply({ verified: true, bytes: stored.size });
  } catch {
    return reply({ error: "Transfer unavailable." }, 503);
  }
}
