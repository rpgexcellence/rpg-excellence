import "server-only";
import { createAdminClient } from "./supabase/admin";

export const GLOBAL_ISO9001_BUCKET = "rpg-paid-publications";
export const GLOBAL_ISO9001_DIRECTORY = "global-iso-9001-2026-guide/rev-3-1";
export const GLOBAL_ISO9001_FILES = Object.freeze({
  guide: {
    name: "RPG_Global_ISO_9001_2026_Guide_Rev_3_1.pdf",
    type: "application/pdf",
    size: 3720256,
  },
  toolkit: {
    name: "RPG_Global_ISO_9001_2026_Implementation_Toolkit_Rev_3_1.xlsx",
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    size: 37999,
  },
});

export function globalIso9001Path(file) {
  return GLOBAL_ISO9001_DIRECTORY + "/" + file.name;
}

export async function getPrivateGlobalIso9001Storage() {
  const storage = createAdminClient().storage;
  const { data, error } = await storage.getBucket(GLOBAL_ISO9001_BUCKET);
  return !error && data?.public === false ? storage.from(GLOBAL_ISO9001_BUCKET) : null;
}

export async function globalIso9001FilesAreReady() {
  try {
    const bucket = await getPrivateGlobalIso9001Storage();
    if (!bucket) return false;
    const { data, error } = await bucket.list(GLOBAL_ISO9001_DIRECTORY);
    return !error && Object.values(GLOBAL_ISO9001_FILES).every((file) =>
      data?.some((object) => object.name === file.name && Number(object.metadata?.size) === file.size),
    );
  } catch {
    return false;
  }
}
