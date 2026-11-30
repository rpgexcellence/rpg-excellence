import { createHash, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "../../../../../lib/supabase/admin";
import { iso17025Files } from "../../../../../lib/iso17025-publication-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const expires = Date.parse("2026-11-30T12:30:00Z");
const permitDigest = Buffer.from("103dfd0360e3dfe8775df3ecf229dba3419ee18e7b2f4586f98cf82b39c0cbb8", "hex");
const directory = "decoding-iso-17025-2017/rev-2-1";
const digests = {
  guide: "8ad9e4b8f60c293ff3ffa1fae4e70dae3fdb4637eeea5608b209b526e716bbb4",
  toolkit: "4e419b54198d4ddbfa338f737913d4123126c47e042ef540d2fd64b7e5034332",
  posters: "73c0f406fb8d7af086e4e003638eec0973fc81658dc4969a5d858c6f9d7a28e0",
};
const expectedSize = Object.values(iso17025Files).reduce((total, file) => total + file.size, 0);
const sha256 = (value) => createHash("sha256").update(value).digest();
const response = (status, result) => Response.json(result, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  const authorization = request.headers.get("authorization") ?? "";
  if (Date.now() >= expires || !/^Bearer [0-9a-f]{64}$/.test(authorization) ||
      !timingSafeEqual(sha256(authorization.slice(7)), permitDigest)) {
    return new Response(null, { status: 404 });
  }
  if (request.headers.get("content-type") !== "application/octet-stream" ||
      Number(request.headers.get("content-length")) !== expectedSize) {
    return response(400, { error: "Unexpected publication bundle size or format." });
  }

  const body = Buffer.from(await request.arrayBuffer());
  if (body.length !== expectedSize) return response(400, { error: "Unexpected publication bundle size." });
  let start = 0;
  const files = Object.entries(iso17025Files).map(([asset, file]) => {
    const bytes = body.subarray(start, start + file.size);
    start += file.size;
    return { asset, file, bytes };
  });
  if (files.some(({ asset, bytes }) => sha256(bytes).toString("hex") !== digests[asset])) {
    return response(400, { error: "Publication files did not match the approved release." });
  }

  const storage = createAdminClient().storage;
  const results = await Promise.all(files.map(async ({ asset, file, bytes }) => {
    const { data: settings, error } = await storage.getBucket(file.bucket);
    if (error || settings?.public !== false) return [asset, "private_bucket_unavailable"];

    const bucket = storage.from(file.bucket);
    const path = directory + "/" + file.name;
    const upload = await bucket.upload(path, bytes, { contentType: file.type, upsert: false });
    const download = await bucket.download(path);
    if (download.error || !download.data) return [asset, upload.error ? "upload_failed" : "verification_failed"];
    const stored = Buffer.from(await download.data.arrayBuffer());
    return [asset, sha256(stored).toString("hex") === digests[asset] ? "verified" : "file_conflict"];
  }));
  return response(results.every(([, status]) => status === "verified") ? 200 : 503, Object.fromEntries(results));
}
