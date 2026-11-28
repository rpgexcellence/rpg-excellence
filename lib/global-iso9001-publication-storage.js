import "server-only";
import { createAdminClient } from "./supabase/admin";

export const GLOBAL_ISO9001_BUCKET = "rpg-paid-publications";
const TOOLKIT_BUCKET = "rpg-publication-toolkits";
export const GLOBAL_ISO9001_DIRECTORY = "global-iso-9001-2026-guide/rev-3-1";
export const GLOBAL_ISO9001_FILES = Object.freeze({
  guide: {
    name: "RPG_Global_ISO_9001_2026_Guide_Rev_3_1.pdf",
    type: "application/pdf",
    bucket: GLOBAL_ISO9001_BUCKET,
    size: 3720256,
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

export async function getPrivateGlobalIso9001Storage(file, { provisionToolkit = false } = {}) {
  const storage = createAdminClient().storage;
  let { data, error } = await storage.getBucket(file.bucket);
  if (error && provisionToolkit && file.bucket === TOOLKIT_BUCKET) {
    await storage.createBucket(file.bucket, {
      public: false,
      allowedMimeTypes: [file.type],
      fileSizeLimit: "1MB",
    });
    ({ data, error } = await storage.getBucket(file.bucket));
  }
  return !error && data?.public === false ? storage.from(file.bucket) : null;
}

export async function globalIso9001FilesAreReady() {
  try {
    const ready = await Promise.all(Object.values(GLOBAL_ISO9001_FILES).map(async (file) => {
      const bucket = await getPrivateGlobalIso9001Storage(file);
      if (!bucket) return false;
      const { data, error } = await bucket.list(GLOBAL_ISO9001_DIRECTORY);
      return !error && Boolean(data?.some((object) =>
        object.name === file.name && Number(object.metadata?.size) === file.size
      ));
    }));
    return ready.every(Boolean);
  } catch {
    return false;
  }
}
