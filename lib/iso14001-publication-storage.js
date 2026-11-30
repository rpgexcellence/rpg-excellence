import "server-only";
import { createAdminClient } from "./supabase/admin";

export const ISO14001_BUCKET = "rpg-paid-publications";
export const ISO14001_DIRECTORY = "decoding-iso-14001-2026/rev-2-1";
export const ISO14001_FILES = Object.freeze({
  guide: { name: "ISO14001_Revision2_1_Technical_Review.pdf", type: "application/pdf", size: 756487 },
  toolkit: {
    name: "ISO14001_Practitioner_Toolkit.xlsx",
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    size: 23302,
  },
  posters: { name: "ISO14001_Workshop_Posters_15_A4.pdf", type: "application/pdf", size: 158545 },
});

export async function getPrivateIso14001Storage() {
  const storage = createAdminClient().storage;
  const { data, error } = await storage.getBucket(ISO14001_BUCKET);
  return !error && data?.public === false ? storage.from(ISO14001_BUCKET) : null;
}

export async function iso14001BundleIsReady() {
  try {
    const storage = await getPrivateIso14001Storage();
    if (!storage) return false;
    const { data, error } = await storage.list(ISO14001_DIRECTORY);
    return !error && Object.values(ISO14001_FILES).every(({ name, size }) =>
      data?.some((file) => file.name === name && Number(file.metadata?.size) === size),
    );
  } catch {
    return false;
  }
}
