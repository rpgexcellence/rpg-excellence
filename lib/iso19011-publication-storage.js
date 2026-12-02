import "server-only";
import { createAdminClient } from "./supabase/admin";
import { ISO19011_PUBLICATION } from "./iso19011-publication.mjs";

const bucketName = "rpg-paid-publications";
export const iso19011FileName = "RPG_Decoding_ISO_19011_2026.pdf";
export const iso19011FileSize = 228038;
export const iso19011ObjectPath = ISO19011_PUBLICATION.slug + "/" + iso19011FileName;

export async function getPrivateIso19011Storage() {
  const storage = createAdminClient().storage;
  const { data, error } = await storage.getBucket(bucketName);
  return !error && data?.public === false ? storage.from(bucketName) : null;
}

export async function iso19011FileIsReady() {
  try {
    const bucket = await getPrivateIso19011Storage();
    if (!bucket) return false;
    const { data, error } = await bucket.list(ISO19011_PUBLICATION.slug, { search: iso19011FileName });
    return !error && Boolean(data?.some(object =>
      object.name === iso19011FileName && Number(object.metadata?.size) === iso19011FileSize,
    ));
  } catch {
    return false;
  }
}
