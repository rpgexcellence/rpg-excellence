import "server-only";
import { createHash } from "node:crypto";
import { createAdminClient } from "./supabase/admin";
import { ISO45001_CODE } from "./iso45001-publication.mjs";

export const iso45001FileName = "RPG_Decoding_ISO_45001_Second_Edition_Rev_2_1.pdf";
const expectedSize = 2176359;
const expectedDigest = "12a025c4d9eb844ddd4e7fcf55658d08cd24a5a490d1bab49d44f3455576bf22";

function publicationFile() {
  return createAdminClient().from("paid_publication_files");
}

export async function iso45001FileIsReady() {
  try {
    const { data, error } = await publicationFile()
      .select("byte_length")
      .eq("publication_code", ISO45001_CODE)
      .maybeSingle();
    return !error && data?.byte_length === expectedSize;
  } catch {
    return false;
  }
}

export async function readIso45001Pdf() {
  const { data, error } = await publicationFile()
    .select("pdf_bytes")
    .eq("publication_code", ISO45001_CODE)
    .maybeSingle();
  const encoded = data?.pdf_bytes;
  if (error || typeof encoded !== "string" || !encoded.startsWith("\\x") ||
      encoded.length !== 2 + expectedSize * 2) return null;

  const bytes = Buffer.from(encoded.slice(2), "hex");
  return bytes.length === expectedSize &&
    createHash("sha256").update(bytes).digest("hex") === expectedDigest ? bytes : null;
}
