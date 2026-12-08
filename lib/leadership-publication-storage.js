import "server-only";
import { createHash } from "node:crypto";
import { createAdminClient } from "./supabase/admin";
import { LEADERSHIP_ASSET_CODE } from "./leadership-publication.mjs";

export const leadershipFiles = Object.freeze({
  guide: { name: "Your_First_90_Days_as_a_Manager.pdf", type: "application/pdf", size: 3010910, digest: "473335f1911feedee3e6a6a05ce31771c5e1d481894a36ed4af30943848eef99" },
  toolkit: { name: "RPG_90_Practitioner_Toolkit.docx", type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", size: 58593, digest: "95cc6723765bf27caf42935f3c6b3e8921ef30a2163863f74ed2b6727fb520df" },
  posters: { name: "RPG_90_Professional_Poster_Pack_A4.pdf", type: "application/pdf", size: 93667, digest: "0271277c1f9002fddcd8f3fff9a5c74d34a760e7de7618f712b38006a78e6019" },
});

export async function getLeadershipFileAvailability() {
  try {
    const admin = createAdminClient();
    const [guide, companions] = await Promise.all([
      admin.from("paid_publication_files").select("byte_length").eq("publication_code", LEADERSHIP_ASSET_CODE).maybeSingle(),
      admin.from("paid_publication_companion_files").select("file_kind,byte_length,sha256").eq("publication_code", LEADERSHIP_ASSET_CODE),
    ]);
    const hasCompanion = kind => !companions.error && companions.data?.some(
      item => item.file_kind === kind && item.byte_length === leadershipFiles[kind].size && item.sha256 === leadershipFiles[kind].digest,
    );
    return { guide: !guide.error && guide.data?.byte_length === leadershipFiles.guide.size, toolkit: Boolean(hasCompanion("toolkit")), posters: Boolean(hasCompanion("posters")) };
  } catch {
    return {};
  }
}

export async function readLeadershipFile(kind) {
  if (!Object.hasOwn(leadershipFiles, kind)) return null;
  const file = leadershipFiles[kind];
  const admin = createAdminClient();
  const { data, error } = await (kind === "guide"
    ? admin.from("paid_publication_files").select("bytes:pdf_bytes").eq("publication_code", LEADERSHIP_ASSET_CODE).maybeSingle()
    : admin.from("paid_publication_companion_files").select("bytes:file_bytes").eq("publication_code", LEADERSHIP_ASSET_CODE).eq("file_kind", kind).maybeSingle());
  const encoded = data?.bytes;
  if (error || typeof encoded !== "string" || !encoded.startsWith("\\x") || encoded.length !== file.size * 2 + 2) return null;
  const bytes = Buffer.from(encoded.slice(2), "hex");
  return bytes.length === file.size && createHash("sha256").update(bytes).digest("hex") === file.digest ? bytes : null;
}
