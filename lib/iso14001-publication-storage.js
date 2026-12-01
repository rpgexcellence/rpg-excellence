import "server-only";
import { createAdminClient } from "./supabase/admin";

const PDF_BUCKET = "rpg-paid-publications";
const TOOLKIT_BUCKET = "rpg-publication-toolkits";
export const ISO14001_DIRECTORY = "decoding-iso-14001-2026";

export const ISO14001_FILES = Object.freeze({
  guide: {
    name: "ISO14001_Revision2_1_Technical_Review.pdf",
    objectName: "ISO14001_Revision2_1_Technical_Review (1).pdf",
    bucket: PDF_BUCKET,
    type: "application/pdf",
    size: 756487,
  },
  toolkit: {
    name: "ISO14001_Practitioner_Toolkit.xlsx",
    objectName: "ISO14001_Practitioner_Toolkit.xlsx",
    bucket: TOOLKIT_BUCKET,
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    size: 23302,
  },
  posters: {
    name: "ISO14001_Workshop_Posters_15_A4.pdf",
    objectName: "ISO14001_Workshop_Posters_15_A4 (2) (1).pdf",
    bucket: PDF_BUCKET,
    type: "application/pdf",
    size: 158545,
  },
});

export async function getPrivateIso14001Storage(bucket) {
  const storage = createAdminClient().storage;
  const { data, error } = await storage.getBucket(bucket);
  return !error && data?.public === false ? storage.from(bucket) : null;
}

export async function iso14001BundleIsReady() {
  try {
    const files = Object.values(ISO14001_FILES);
    const buckets = [...new Set(files.map(({ bucket }) => bucket))];
    const objectsByBucket = await Promise.all(buckets.map(async (bucket) => {
      const storage = await getPrivateIso14001Storage(bucket);
      if (!storage) return [];
      const { data, error } = await storage.list(ISO14001_DIRECTORY);
      return error ? [] : data ?? [];
    }));
    return files.every(({ bucket, objectName, size }) =>
      objectsByBucket[buckets.indexOf(bucket)].some((object) =>
        object.name === objectName && Number(object.metadata?.size) === size
      ),
    );
  } catch {
    return false;
  }
}
