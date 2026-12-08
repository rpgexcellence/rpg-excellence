import "server-only";
import { createHash } from "node:crypto";
import { createAdminClient } from "./supabase/admin";
import { CONVERSATIONS_ASSET_CODE, LEADERSHIP_ASSET_CODE } from "./leadership-publication.mjs";

export const leadershipFiles = Object.freeze({
  conversations: { name: "Difficult_Conversations_at_Work.pdf", type: "application/pdf", size: 3147100, digest: "377743ed8b32bcdceed94b361ad95ffa55b03a89ca1b5ba722f9f92b2a652e01" },
  guide: { name: "Your_First_90_Days_as_a_Manager.pdf", type: "application/pdf", size: 3010910, digest: "473335f1911feedee3e6a6a05ce31771c5e1d481894a36ed4af30943848eef99" },
  toolkit: { name: "RPG_90_Practitioner_Toolkit.docx", type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", size: 58593, digest: "95cc6723765bf27caf42935f3c6b3e8921ef30a2163863f74ed2b6727fb520df" },
  posters: { name: "RPG_90_Professional_Poster_Pack_A4.pdf", type: "application/pdf", size: 93667, digest: "0271277c1f9002fddcd8f3fff9a5c74d34a760e7de7618f712b38006a78e6019" },
});

const bookCodes = { guide: LEADERSHIP_ASSET_CODE, conversations: CONVERSATIONS_ASSET_CODE };

export async function getLeadershipFileAvailability(kinds = ["guide", "toolkit", "posters"]) {
  try {
    const admin = createAdminClient();
    return Object.fromEntries(await Promise.all(kinds.map(async kind => {
      const code = bookCodes[kind];
      const { data, error } = await (code
        ? admin.from("paid_publication_files").select("byte_length").eq("publication_code", code).maybeSingle()
        : admin.from("paid_publication_companion_files").select("byte_length,sha256").eq("publication_code", LEADERSHIP_ASSET_CODE).eq("file_kind", kind).maybeSingle());
      return [kind, !error && data?.byte_length === leadershipFiles[kind].size && (Boolean(code) || data.sha256 === leadershipFiles[kind].digest)];
    })));
  } catch {
    return {};
  }
}

export async function readLeadershipFile(kind) {
  if (!Object.hasOwn(leadershipFiles, kind)) return null;
  const file = leadershipFiles[kind];
  const admin = createAdminClient();
  const code = bookCodes[kind];
  const { data, error } = await (code
    ? admin.from("paid_publication_files").select("bytes:pdf_bytes").eq("publication_code", code).maybeSingle()
    : admin.from("paid_publication_companion_files").select("bytes:file_bytes").eq("publication_code", LEADERSHIP_ASSET_CODE).eq("file_kind", kind).maybeSingle());
  const encoded = data?.bytes;
  if (error || typeof encoded !== "string" || !encoded.startsWith("\\x") || encoded.length !== file.size * 2 + 2) return null;
  const bytes = Buffer.from(encoded.slice(2), "hex");
  return bytes.length === file.size && createHash("sha256").update(bytes).digest("hex") === file.digest ? bytes : null;
}
