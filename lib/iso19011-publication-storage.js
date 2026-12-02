import "server-only";
import { createHash } from "node:crypto";
import { createAdminClient } from "./supabase/admin";
import { ISO19011_CODE } from "./iso19011-publication.mjs";

export const iso19011FileName = "RPG_Decoding_ISO_19011_2026.pdf";
const expectedSize = 228038;
const expectedDigest = "1a42b957104ffe300b10959da5116ead4ce6fc63ac1272cf2c9f06f557ceec7c";

function publicationFile() {
  return createAdminClient().from("paid_publication_files");
}

export async function iso19011FileIsReady() {
  try {
    const { data, error } = await publicationFile()
      .select("byte_length")
      .eq("publication_code", ISO19011_CODE)
      .maybeSingle();
    return !error && data?.byte_length === expectedSize;
  } catch {
    return false;
  }
}

export async function readIso19011Pdf() {
  const { data, error } = await publicationFile()
    .select("pdf_bytes")
    .eq("publication_code", ISO19011_CODE)
    .maybeSingle();
  const encoded = data?.pdf_bytes;
  if (error || typeof encoded !== "string" || !encoded.startsWith("\\x") ||
      encoded.length !== 2 + expectedSize * 2) return null;

  const bytes = Buffer.from(encoded.slice(2), "hex");
  return bytes.length === expectedSize &&
    createHash("sha256").update(bytes).digest("hex") === expectedDigest ? bytes : null;
}
