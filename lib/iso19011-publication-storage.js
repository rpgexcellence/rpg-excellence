import "server-only";
import { createHash } from "node:crypto";
import { createAdminClient } from "./supabase/admin";

export const iso19011FileName = "RPG_Decoding_ISO_19011_2026.pdf";
const fileCode = "ISO19011-2026-GUIDE-c747e989";
const expectedSize = 3299784;
const expectedDigest = "c747e989cbd6dfd2d07e2194cb68ebfe48427a891899e508d290b1885fbe46bb";

function publicationFile() {
  return createAdminClient().from("paid_publication_files");
}

export async function iso19011FileIsReady() {
  try {
    const { data, error } = await publicationFile()
      .select("byte_length")
      .eq("publication_code", fileCode)
      .maybeSingle();
    return !error && data?.byte_length === expectedSize;
  } catch {
    return false;
  }
}

export async function readIso19011Pdf() {
  const { data, error } = await publicationFile()
    .select("pdf_bytes")
    .eq("publication_code", fileCode)
    .maybeSingle();
  const encoded = data?.pdf_bytes;
  if (error || typeof encoded !== "string" || !encoded.startsWith("\\x") ||
      encoded.length !== 2 + expectedSize * 2) return null;

  const bytes = Buffer.from(encoded.slice(2), "hex");
  return bytes.length === expectedSize &&
    createHash("sha256").update(bytes).digest("hex") === expectedDigest ? bytes : null;
}
