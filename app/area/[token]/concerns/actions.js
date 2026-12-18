"use server";
import {enqueue,processDue} from "../../../../lib/communication-server";
import {
  prepareIncidentPhoto,
  storeIncidentPhoto,
} from "../../../../lib/incident-photo";
import { headers } from "next/headers";
import { createHash } from "node:crypto";
import {
  publicReportZone,
  verifyReportTicket,
  intakeFingerprint,
  checkResult,
} from "../../../../lib/incidents";
import { validateIncidentIntake } from "../../../../lib/incident-policy.mjs";
export async function reportZoneConcern(_state, fd) {
  try {
    const token = String(fd.get("token") || "");
    const { admin, zone } = await publicReportZone(token);
    if (fd.get("website")) throw Error("Unable to accept this submission.");
    const ticket = verifyReportTicket(fd.get("ticket"), token);
    let validated;
    try { validated = validateIncidentIntake({
      ...Object.fromEntries(fd),
      domains: fd.getAll("domains"),
      requested_workflows: fd.getAll("requested_workflows"),
      outcomes: fd.getAll("outcomes"),
      body_parts: fd.getAll("body_parts"),
      anonymous: fd.get("anonymous") !== "false",
      immediate_danger: fd.get("immediate_danger") === "on",
      contact_consent: fd.get("contact_consent") === "on",
    }); } catch(error) { return {error:error.message}; }
    const {values,contact}=validated;
    const aviation=fd.has("reported_aviation");
    if(aviation){
      const authority=fd.get("reported_authority"), finding=fd.get("reported_finding");
      if(!["UK CAA","EASA","Other competent authority","To confirm"].includes(authority)||
         !["Level 1","Level 2","No finding / pending assessment"].includes(finding))
        return {error:"Choose the aviation authority and finding classification."};
      const note="[Aviation · reporter supplied, unverified · "+authority+" · "+finding+"]\n";
      if(note.length+values.description.length>6000)
        return {error:"Shorten the description to "+(6000-note.length)+" characters to include the aviation details."};
      values.description=note+values.description;
      values.intake_details.reported_aviation={authority,finding};
    }
    const photoFile = fd.get("photo");
    const requestHeaders = await headers();
    const ip =
      requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      requestHeaders.get("x-real-ip") ||
      "unknown";
    const result = checkResult(
      await admin.rpc("submit_public_incident", {
        p_token: token,
        p_submission: ticket.submission,
        p_receipt_hash: createHash("sha256")
          .update(ticket.receipt)
          .digest("hex"),
        p_fingerprint: intakeFingerprint(ip, token),
        p_values: values,
        p_contact: contact,
      }),
    );
    // Route only the saved report, using the organisation resolved from the QR token.
    // A dispatch failure must never turn a saved report into a request to resubmit.
    try {
      await enqueue(admin,zone.organization_id,result.id);
      await processDue(admin,result.id);
    } catch {
      console.error("QR incident notification routing failed",result.id);
    }
    let photoAttached = false,
      photoWarning = "";
    if (photoFile?.size) {
      try {
        const photo = await prepareIncidentPhoto(photoFile);
        await storeIncidentPhoto({
          admin,
          organizationId: zone.organization_id,
          incidentId: result.id,
          photo,
        });
        photoAttached = true;
      } catch (error) {
        console.error(
          "Report accepted; photo attachment failed:",
          error.message,
        );
        photoWarning =
          "Your report was received, but its photo could not be attached. Do not submit another report. Keep the original photo and provide it to the incident administrator using your report reference.";
      }
    }
    return {
      reference: result.reference,
      aviationNotice: aviation?"Aviation details recorded for review. Internal alerts depend on site settings.":"",
      receipt: ticket.receipt,
      photo_attached: photoAttached,
      photo_warning: photoWarning,
    };
  } catch (error) {
    if (error.digest) throw error;
    if (error.code === "INCIDENT_PHOTO_INVALID")
      return { error: error.message };
    console.error("Incident intake failed:", error.message);
    return {
      error: error.message?.includes("too many")
        ? error.message
        : "Report not saved. Check the entries, refresh if this form has expired, and try again. If reporting remains unavailable, contact the site team directly.",
    };
  }
}
export async function checkReportProgress(_state, fd) {
  try {
    const token = String(fd.get("token") || "");
    const { admin, zone } = await publicReportZone(token);
    const reference = String(fd.get("reference") || "")
      .trim()
      .toUpperCase();
    const secret = String(fd.get("receipt") || "").trim();
    if (!/^[A-Za-z0-9_-]{43}$/.test(secret) || reference.length > 50)
      return { error: "Reference or access key not recognised." };
    const r = checkResult(
      await admin
        .from("incident_reports")
        .select("reference,status,public_update,created_at,updated_at")
        .eq("zone_id", zone.id)
        .eq("reference", reference)
        .eq("receipt_hash", createHash("sha256").update(secret).digest("hex"))
        .maybeSingle(),
    );
    if (!r) return { error: "Reference or access key not recognised." };
    return {
      progress: {status:r.status},
      success: `${r.reference} · ${r.status.replaceAll("_", " ")}. ${r.public_update || "No public progress update has been published yet."}`,
    };
  } catch (e) {
    if (e.digest) throw e;
    return {
      error:
        "Progress checking is temporarily unavailable. Please try again later.",
    };
  }
}
