import "server-only";
import { createAdminClient } from "./supabase/admin";

const directory = "decoding-iso-17025-2017/rev-2-1";

export const iso17025Files = Object.freeze({
  guide: {
    bucket: "rpg-paid-publications",
    name: "Decoding_ISO_IEC_17025_2017_Revision_2_1.pdf",
    type: "application/pdf",
    size: 318634,
  },
  toolkit: {
    bucket: "rpg-publication-toolkits",
    name: "ISO_IEC_17025_Practitioner_Toolkit_Revision_2_1.xlsx",
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    size: 39673,
  },
  posters: {
    bucket: "rpg-publication-workshop-posters",
    name: "ISO_IEC_17025_Workshop_Posters_Revision_2_1.pdf",
    type: "application/pdf",
    size: 116631,
  },
});

async function privateBucket(storage, bucket) {
  const { data, error } = await storage.getBucket(bucket);
  return !error && data?.public === false ? storage.from(bucket) : null;
}

export async function iso17025BundleIsReady() {
  try {
    const storage = createAdminClient().storage;
    const results = await Promise.all(Object.values(iso17025Files).map(async (file) => {
      const bucket = await privateBucket(storage, file.bucket);
      if (!bucket) return false;
      const { data, error } = await bucket.list(directory, { search: file.name });
      return !error && Boolean(data?.some(object =>
        object.name === file.name && Number(object.metadata?.size) === file.size
      ));
    }));
    return results.every(Boolean);
  } catch {
    return false;
  }
}

export async function downloadIso17025File(file) {
  const bucket = await privateBucket(createAdminClient().storage, file.bucket);
  if (!bucket) return null;
  const { data, error } = await bucket.download(directory + "/" + file.name);
  return !error && data?.size === file.size ? data : null;
}
