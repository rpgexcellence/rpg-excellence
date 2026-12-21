import {getPortalAccess} from '../../../lib/portal-access';
import {createAdminClient as findingAdmin} from '../../../lib/supabase/admin';
import { notFound, redirect } from "next/navigation";
import { getWorkspaceModuleAccess } from "../../../lib/company-workspace";
import { requireNonconformityWorkspace } from "../../../lib/company-nonconformity-access";
import { ASSET_UUID, recordAssetAccess, recordPath, requireAssetRecord } from "../../../lib/asset-record";
import WorkplaceInspectionsPage from "../health-safety/workplace-inspections/page";
import { createClient } from "../../../lib/supabase/server";
import { buildNonconformityRows } from "../../../lib/nonconformity-reporting.mjs";
import ControlledDeviceDrafts from "../../../components/ControlledDeviceDrafts";
import ManualNonconformityForm from "../../../components/ManualNonconformityForm";
import NonconformityWorkspace from "../../../components/NonconformityWorkspace";
import { getNonconformityWorkspaceSnapshot, getNonconformityAuditQuestionSource } from "./actions";

export const dynamic = "force-dynamic";
const text = value => typeof value === "string" ? value : "";
const uuid = value => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(text(value)) ? value : null;

export default async function NonconformityRegister({ searchParams, pageMode = null }) {
  const query = await searchParams;
  if (!pageMode && (query?.record || query?.raise === "1" || query?.audit_id !== undefined || query?.question_id !== undefined)) {
    const target = query?.record ? `/portal/internal-audit-actions/${encodeURIComponent(query.record)}` : "/portal/internal-audit-actions/new";
    const params = new URLSearchParams(Object.entries(query || {}).filter(([key,value]) => !["record","raise"].includes(key) && typeof value === "string"));
    redirect(target + (params.size ? "?" + params.toString() : ""));
  }
  if (!pageMode && query?.source === "workplace_inspection") {
    const inspection = await getWorkspaceModuleAccess("workplace_inspections", "view", "/portal/health-safety/workplace-inspections");
    if (inspection.switchedCompany) redirect("/portal/health-safety/workplace-inspections?view=findings");
    return <WorkplaceInspectionsPage searchParams={query} central/>;
  }
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) redirect("/portal/login?next=/portal/internal-audit-actions");
  const ncAccess=await requireNonconformityWorkspace();
  // The snapshot also applies the subscription gate and company scope.
  // Failed reads never produce a misleading empty register or dashboard.
  const snapshot = await getNonconformityWorkspaceSnapshot(!pageMode);
  if (snapshot.currentUserId !== user.id) throw new Error("Your signed-in account changed. Refresh this page before opening a finding draft.");
  const inspectionAccess = !pageMode ? await getWorkspaceModuleAccess("workplace_inspections", "view", "/portal/health-safety/workplace-inspections") : null;
  const showInspectionSource = inspectionAccess?.allowed && inspectionAccess.organization?.id === snapshot.organization.id &&
    inspectionAccess.user?.id === snapshot.currentUserId;
  const scope = { userId: snapshot.currentUserId, organizationId: snapshot.organization.id };
  const sourceRequested = query?.audit_id !== undefined || query?.question_id !== undefined;
  const auditId = uuid(query?.audit_id), questionId = uuid(query?.question_id);
  const additionalDraft = uuid(query?.new_draft);
  let auditSource = null, auditSourceError = "";
  if (sourceRequested && snapshot.canCreate) {
    if (!auditId || !questionId || (query?.new_draft !== undefined && !additionalDraft)) {
      auditSourceError = "The audit-question link is incomplete or invalid. Return to Fieldwork and use Raise finding again.";
    } else {
      // These parameters identify a source, not a trusted prefilled report.
      // Re-read the authorised company, open audit and approved question scope.
      const result = await getNonconformityAuditQuestionSource({
        audit_id: auditId,
        question_id: questionId,
        finding_type: ["major_nc", "minor_nc", "observation", "ofi"].includes(query?.finding_type) ? query.finding_type : "minor_nc",
      });
      if (!result?.ok) auditSourceError = result?.error?.message || "The source audit question could not be checked. Reopen it while connected.";
      else if (result.source?.audit?.id !== auditId.toLowerCase() || result.source?.question?.id !== questionId.toLowerCase()) {
        auditSourceError = "The verified source does not match this audit-question link. Return to the originating audit.";
      } else auditSource = result.source;
    }
  }
  // Preserve the established manual/supplier draft keys. Audit-origin drafts
  // additionally distinguish the question and an explicitly separate finding.
  const assetRequested = pageMode === "new" && query?.asset !== undefined;
  let assetSource = null;
  if (assetRequested && snapshot.canCreate) {
    if (!ASSET_UUID.test(text(query.asset)) || sourceRequested || query.supplier_id || query.supplier) notFound();
    const context = await requireAssetRecord(query.asset);
    if (context.access.organization.id !== scope.organizationId || context.access.user.id !== scope.userId) notFound();
    await recordAssetAccess(context, "record_view");
    assetSource = {
      id: context.asset.id,
      reference: context.asset.asset_reference,
      name: context.asset.asset_name,
      href: recordPath(context.asset.id) + "?tab=workflow#asset-nc",
    };
  }
  const supplierId = sourceRequested || assetRequested ? "" : uuid(query?.supplier_id) || uuid(query?.supplier) || "";
  const draftKey = auditSource
    ? `nc:audit:${auditSource.audit.id}:${auditSource.question.id}${additionalDraft ? ":additional:" + additionalDraft.toLowerCase() : ""}`
    : "nc:manual:new" + (assetSource ? ":asset:" + assetSource.id : supplierId ? ":supplier:" + supplierId : "");
  let aviationSites=[];
  if(snapshot.canCreate && ncAccess.isOwner && (await getPortalAccess(user)).platformAdministrator){
    const sites=await findingAdmin().from('organization_sites').select('id,site_name').eq('organization_id',scope.organizationId).eq('status','active').order('site_name');
    aviationSites=sites.data||[];
  }
  const manualForm = snapshot.canCreate ? auditSourceError ? (
    <ManualNonconformityForm scope={scope} auditSourceError={auditSourceError} />
  ) : (
    <ControlledDeviceDrafts
      userId={scope.userId}
      organizationId={scope.organizationId}
      recordKey={draftKey}
      label="Finding report"
      baseline={{
        canCreate: snapshot.canCreate,
        supplierId,
        suppliers: snapshot.suppliers,
        contacts: snapshot.contacts,
        people: snapshot.people,
        ...(auditSource ? { auditSource, additionalDraft } : {}),
        ...(assetSource ? { assetSource } : {}),
      }}
    >
      <ManualNonconformityForm
        aviationSites={aviationSites}
        scope={scope}
        suppliers={snapshot.suppliers}
        contacts={snapshot.contacts}
        people={snapshot.people}
        initialSupplierId={supplierId}
        auditSource={auditSource}
        assetSource={assetSource}
        draftInstanceKey={assetSource?.id || additionalDraft || ""}
      />
    </ControlledDeviceDrafts>
  ) : null;
  const initialRaise = query?.raise === "1" || sourceRequested;
  const initialRecordId = uuid(query?.record);
  if (pageMode === "record" && (!initialRecordId || !buildNonconformityRows(snapshot).some(row=>row.id===initialRecordId))) notFound();
  return <>
    {!pageMode && <AsCoverage client={client} snapshot={snapshot} />}
    <NonconformityWorkspace
    key={`${scope.userId}:${scope.organizationId}:${draftKey}:${initialRecordId || ""}:${initialRaise ? "raise" : "browse"}`}
    snapshot={snapshot}
    showInspectionSource={showInspectionSource}
    pageMode={pageMode}
    initialRecordTab={query?.tab === "follow_up" ? "follow_up" : "report"}
    initialView={query?.view === "management" ? "management" : "register"}
    initialRaise={initialRaise}
    initialRecordId={initialRecordId}
    manualForm={manualForm}
  /></>;
}

const asReferences = "4.1 4.2 4.3 4.4 4.4.1 4.4.2 5.1 5.1.1 5.1.2 5.2 5.2.1 5.2.2 5.3 6.1 6.1.1 6.1.2 6.2 6.2.1 6.2.2 6.3 7.1 7.1.1 7.1.2 7.1.3 7.1.4 7.1.5 7.1.5.1 7.1.5.2 7.1.6 7.2 7.3 7.4 7.5 7.5.1 7.5.2 7.5.3 7.5.3.1 7.5.3.2 8.1 8.1.1 8.1.2 8.1.3 8.1.4 8.2 8.2.1 8.2.2 8.2.3 8.2.3.1 8.2.3.2 8.2.4 8.3 8.3.1 8.3.2 8.3.3 8.3.4 8.3.4.1 8.3.5 8.3.6 8.4 8.4.1 8.4.1.1 8.4.2 8.4.3 8.5 8.5.1 8.5.1.1 8.5.1.2 8.5.1.3 8.5.2 8.5.3 8.5.4 8.5.5 8.5.6 8.6 8.7 8.7.1 8.7.2 9.1 9.1.1 9.1.2 9.1.3 9.2 9.2.1 9.2.2 9.3 9.3.1 9.3.2 9.3.3 10.1 10.2 10.2.1 10.2.2 10.3".split(" ");

function asGroups(rows, standardId) {
  const groups = new Map(asReferences.map(ref => [ref, []]));
  for (const row of rows) {
    if (row.requirementStandardId !== standardId) continue;
    const ref = row.requirementReference || "Unspecified";
    if (!groups.has(ref)) groups.set(ref, []);
    groups.get(ref).push(row);
  }
  return groups;
}

async function AsCoverage({client, snapshot}) {
  const standard = await client.from("internal_audit_standard_catalogue").select("id").eq("standard_code","AS9100").eq("active",true).eq("edition_label","Rev D / 9100:2016").maybeSingle();
  if (standard.error) return <p>AS9100D catalogue unavailable.</p>;
  if (!standard.data) return null;
  const id = standard.data.id;
  const result = await client.from("internal_audit_questions").select("clause,process_area").eq("standard_id",id).eq("active",true).order("display_order");
  if (result.error) return <p>AS9100D coverage unavailable.</p>;
  const topics = new Map(result.data.map(q=>[q.clause,q.process_area]));
  const groups = asGroups(buildNonconformityRows(snapshot),id);
  const covered = asReferences.filter(c=>topics.has(c)).length;
  const repeated = asReferences.filter(c=>groups.get(c).length>1);
  const ordered = [...groups].sort((a,b)=>b[1].length-a[1].length);
  return <details style={{background:"white",border:"1px solid #d8e3eb",borderRadius:10,padding:16,margin:"16px 2%",color:"#12324c",font:"14px/1.6 Arial,sans-serif"}}>
    <summary style={{cursor:"pointer",fontWeight:700}}>AS9100D · {covered}/{asReferences.length} catalogue references available · Multiple findings on {repeated.length} individual clauses</summary>
    <p>All accessible findings with an explicit AS9100D link, across all dates and statuses. Register filters do not apply. Check multiple findings for recurrence. Catalogue availability does not establish audit completion or conformity.</p>
    <div style={{maxHeight:420,overflow:"auto"}}>
      <table style={{width:"100%",textAlign:"left",borderSpacing:"10px 6px"}}>
        <thead><tr>{["Clause","Topic","Findings","Open","Linked CAPA","Source records"].map(h=><th key={h} style={{position:"sticky",top:0,background:"#edf4fa"}}>{h}</th>)}</tr></thead>
        <tbody>{ordered.map(([ref,items])=><tr key={ref}>
          <th scope="row">{ref}</th><td>{topics.get(ref)||"Unavailable"}</td>
          <td>{items.length}</td><td>{items.filter(r=>!r.closed).length}</td>
          <td>{new Set(items.filter(r=>r.linkedCapaAvailable && r.linkedCapaId).map(r=>r.linkedCapaId)).size}</td>
          <td>{items.map((row,i)=><a style={{marginRight:10,textDecoration:"underline"}} key={row.id} href={row.recordHref}>{row.reference || "Finding "+(i+1)}</a>)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </details>;
}
