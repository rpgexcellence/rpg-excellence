import "server-only";
import { createHash } from "node:crypto";
import { createAdminClient } from "./supabase/admin";
import { ISO45001_CODE } from "./iso45001-publication.mjs";

export const ISO45001_FILES = Object.freeze({
  guide: {
    name: "RPG_Decoding_ISO_45001_Second_Edition_Rev_2_1.pdf",
    type: "application/pdf",
    size: 2176359,
    digest: "12a025c4d9eb844ddd4e7fcf55658d08cd24a5a490d1bab49d44f3455576bf22",
  },
  toolkit: {
    name: "RPG_ISO_45001_Practitioner_Toolkit_Rev_2_1.xlsx",
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    size: 185128,
    digest: "0be4ca302ee0a7348f70b74670680be263470431e2488a38bbb53bdcb7b15b92",
  },
  posters: {
    name: "RPG_ISO_45001_Workshop_Posters_A4_Rev_2_1.pdf",
    type: "application/pdf",
    size: 446431,
    digest: "a5af5986f41b725d2d1c7ad3f87f242afaadc41e3bbca946f376d988f6e769cf",
  },
});

export async function getIso45001FileAvailability() {
  try {
    const admin = createAdminClient();
    const [guide, companions] = await Promise.all([
      admin.from("paid_publication_files")
        .select("byte_length").eq("publication_code", ISO45001_CODE).maybeSingle(),
      admin.from("paid_publication_companion_files")
        .select("file_kind,byte_length,sha256").eq("publication_code", ISO45001_CODE),
    ]);
    const companionIsReady = (kind) => !companions.error && Boolean(companions.data?.some(
      (file) => file.file_kind === kind &&
        file.byte_length === ISO45001_FILES[kind].size && file.sha256 === ISO45001_FILES[kind].digest,
    ));

    return {
      guide: !guide.error && guide.data?.byte_length === ISO45001_FILES.guide.size,
      toolkit: companionIsReady("toolkit"),
      posters: companionIsReady("posters"),
    };
  } catch {
    return { guide: false, toolkit: false, posters: false };
  }
}

export async function iso45001BundleIsReady() {
  return Object.values(await getIso45001FileAvailability()).every(Boolean);
}

export async function readIso45001File(kind) {
  const file = ISO45001_FILES[kind];
  const admin = createAdminClient();
  const { data, error } = await (kind === "guide"
    ? admin.from("paid_publication_files").select("bytes:pdf_bytes").eq("publication_code", ISO45001_CODE).maybeSingle()
    : admin.from("paid_publication_companion_files").select("bytes:file_bytes")
      .eq("publication_code", ISO45001_CODE).eq("file_kind", kind).maybeSingle());
  const encoded = data?.bytes;
  if (error || typeof encoded !== "string" || !encoded.startsWith("\\x") ||
      encoded.length !== 2 + file.size * 2) return null;

  const bytes = Buffer.from(encoded.slice(2), "hex");
  return bytes.length === file.size &&
    createHash("sha256").update(bytes).digest("hex") === file.digest ? bytes : null;
}
