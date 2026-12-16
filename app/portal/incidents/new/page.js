import {runExercise} from "../../../../lib/aviation-mail";
import {validateIncidentIntake} from "../../../../lib/incident-policy.mjs";
import {checkpoint} from "../../../../lib/aviation-notice.mjs";
import {redirect} from "next/navigation";
async function exercise(){
 "use server";
 const c=await incidentContext();
 if(c.user.id!=="f6256d28-4ce3-4a87-8c5c-66c93c5f614a"||!await pilotAllowed(c))throw Error("Unavailable");
 const site="73788646-37b7-485d-8697-6d652481ac37",title="[TEST ONLY] Aviation Level 1 email exercise · QA161226";
 const {data,error}=await c.admin.from("incident_reports").select("id").eq("organization_id",c.organization.id).eq("title",title);
 if(error||data.length)throw Error("Check register first");
 const now=new Date().toISOString().slice(0,16);
 const {values}=validateIncidentIntake({title,description:"Simulation only. No real event or regulatory finding. Check internal notification delivery. No external reporting or operational action required.",domains:["quality"],report_type:"incident",reported_criticality:"low",occurred_at:now,manager_notified:"no",anonymous:true});
 const fd=new FormData();
 for(const [k,v] of Object.entries({av_authority:"To confirm",av_finding:"Level 1",av_decision:"Assessed as not reportable",av_reason:"Synthetic email test only. No actual occurrence.",av_aware:now}))fd.set(k,v);
 values.intake_details.aviation={...checkpoint(fd),test:true};
 const result=checkResult(await c.admin.rpc("submit_internal_incident",{p_actor:c.user.id,p_org:c.organization.id,p_site:site,p_zone:null,p_values:values,p_contact:null}));
 await runExercise(c,result.id);
 redirect("/portal/incidents/"+result.id);
}
import {pilotAllowed,previewNotice} from "../../../../lib/aviation-mail";
import IncidentIntakeForm from "../../../../components/IncidentForm";
import { IncidentHeader } from "../../../../components/IncidentUI";
import { incidentContext, checkResult } from "../../../../lib/incidents";
import { submitInternalIncident } from "../actions";
export default async function NewIncident() {
  const c = await incidentContext();
  let q = c.admin
    .from("organization_sites")
    .select("id,site_name")
    .eq("organization_id", c.organization.id)
    .eq("status", "active")
    .order("site_name");
  const permission = c.permissions.find((p) => p.module_key === "incidents");
  if (
    !c.isOwner &&
    !c.isCompanyAdministrator &&
    permission?.scope_type === "site"
  )
    q = q.in("id", permission.scope_values || []);
  const sites = checkResult(await q) || [];
  const zones =
    checkResult(
      await c.admin
        .from("organization_zones")
        .select("id,site_id,reference,name")
        .eq("organization_id", c.organization.id)
        .neq("status", "archived")
        .order("reference"),
    ) || [];
  return (
    <>
      {c.user.id==="f6256d28-4ce3-4a87-8c5c-66c93c5f614a"&&await pilotAllowed(c)&&<form action={exercise}><button>Run QA161226 · one Level 1 test email to Sky only</button></form>}
      <IncidentHeader
        title="New incident or concern"
        description="Report a site event, digital security concern or disruption. Public area QR reporting remains available without an account."
        admin={c.incidentAdministrator}
      />
      <p className="incidentNotice">
        For immediate danger or active compromise, use emergency and security
        response channels directly. Do not wait for this form.
      </p>
      <section className="incidentCard">
        {sites.length ? (
          <IncidentIntakeForm
            action={submitInternalIncident}
            aviationPlan={await pilotAllowed(c)?await previewNotice(c):null}
            sites={sites}
            zones={zones}
          />
        ) : (
          <p>
            No active sites are available in your scope. An administrator must
            create a Site Profile first.
          </p>
        )}
      </section>
    </>
  );
}
