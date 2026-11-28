import { createHash, timingSafeEqual } from "node:crypto";
import { GLOBAL_ISO9001_FILES, getPrivateGlobalIso9001Storage, globalIso9001Path } from "../../../../../lib/global-iso9001-publication-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const expiry = Date.parse("2026-11-28T19:55:56+00:00");
const tokenHash = Buffer.from("343a148142ed49d811a9a42790118fd9bc00a54708711ab049767848640558c6", "hex");
const sha256 = {
  guide: "9fcddcfb7713a98d327840ed145f760f9b69fe7b9f050c66d5c9a573132c7b70",
  toolkit: "0cb939c8c2b6bf6225b70bc701e866e2754d72ee42594beb22fd63a61284291e",
};
const hash = (bytes) => createHash("sha256").update(bytes);
function reply(body, status) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request) {
  const authorization = request.headers.get("authorization") ?? "";
  if (Date.now() >= expiry || !/^Bearer [0-9a-f]{64}$/.test(authorization) ||
      !timingSafeEqual(tokenHash, hash(authorization.slice(7)).digest())) {
    return reply({ error: "Not found." }, 404);
  }
  const asset = new URL(request.url).searchParams.get("asset");
  if (!Object.hasOwn(GLOBAL_ISO9001_FILES, asset)) return reply({ error: "Not found." }, 404);
  const file = GLOBAL_ISO9001_FILES[asset];
  if (Number(request.headers.get("content-length")) !== file.size) {
    return reply({ error: "Unexpected file size." }, 400);
  }
  try {
    const bytes = Buffer.from(await request.arrayBuffer());
    if (bytes.length !== file.size || hash(bytes).digest("hex") !== sha256[asset]) {
      return reply({ error: "Unexpected asset." }, 400);
    }
    const bucket = await getPrivateGlobalIso9001Storage(file, { provisionToolkit: true });
    if (!bucket) return reply({ error: "Private publication storage is unavailable." }, 503);
    const path = globalIso9001Path(file);
    const { error: uploadError } = await bucket.upload(path, bytes, { contentType: file.type, upsert: false });
    const { data, error } = await bucket.download(path);
    if (error || !data || hash(Buffer.from(await data.arrayBuffer())).digest("hex") !== sha256[asset]) {
      return reply({ error: "Private asset verification failed.", uploadStatus: uploadError?.statusCode ?? null, downloadStatus: error?.statusCode ?? null }, 503);
    }
    return reply({ stored: asset, verified: true, liveCheckout: /^(sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY ?? "") }, 200);
  } catch {
    return reply({ error: "Private asset staging failed." }, 503);
  }
}
