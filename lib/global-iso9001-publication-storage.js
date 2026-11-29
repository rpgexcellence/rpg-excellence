import "server-only";
import { createAdminClient } from "./supabase/admin";

export const GLOBAL_ISO9001_BUCKET = "rpg-paid-publications";
const POSTERS_BUCKET = "rpg-publication-workshop-posters";
const TOOLKIT_BUCKET = "rpg-publication-toolkits";
export const GLOBAL_ISO9001_DIRECTORY = "global-iso-9001-2026-guide/rev-3-1";
export const GLOBAL_ISO9001_FILES = Object.freeze({
  guide: {
    name: "RPG_Global_ISO_9001_2026_Guide_Rev_3_1.pdf",
    type: "application/pdf",
    bucket: GLOBAL_ISO9001_BUCKET,
    size: 3720256,
  },
  posters: {
    name: "RPG_Global_ISO_9001_2026_Workshop_Posters_Rev_3_1.pdf",
    type: "application/pdf",
    bucket: POSTERS_BUCKET,
    size: 7209009,
  },
  toolkit: {
    name: "RPG_Global_ISO_9001_2026_Implementation_Toolkit_Rev_3_1.xlsx",
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    bucket: TOOLKIT_BUCKET,
    size: 37999,
  },
});

export function globalIso9001Path(file) {
  return GLOBAL_ISO9001_DIRECTORY + "/" + file.name;
}

export async function getPrivateGlobalIso9001Storage(file) {
  const storage = createAdminClient().storage;
  const { data, error } = await storage.getBucket(file.bucket);
  return !error && data?.public === false ? storage.from(file.bucket) : null;
}

async function globalIso9001FileIsReady(file) {
  try {
    const bucket = await getPrivateGlobalIso9001Storage(file);
    if (!bucket) return false;
    const { data, error } = await bucket.list(GLOBAL_ISO9001_DIRECTORY, { search: file.name });
    return !error && Boolean(data?.some((object) =>
      object.name === file.name && Number(object.metadata?.size) === file.size
    ));
  } catch {
    return false;
  }
}

export async function globalIso9001FilesAreReady() {
  const { guide, toolkit } = GLOBAL_ISO9001_FILES;
  return (await Promise.all([guide, toolkit].map(globalIso9001FileIsReady))).every(Boolean);
}

export function globalIso9001PostersAreReady() {
  return globalIso9001FileIsReady(GLOBAL_ISO9001_FILES.posters);
}
