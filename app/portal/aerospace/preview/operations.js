"use server";
import { requireOrganizationAccess } from "../../../../lib/organization-access";
import { createAdminClient } from "../../../../lib/supabase/admin";
import { siteToday } from "../../../../lib/zone-policy.mjs";

import {pilotContext} from "./access";
import {incidentContext,loadIncidentRegister} from "../../../../lib/incidents";
import {scope,sources,selectEvidence} from "./evidence.mjs";
import {projectOccurrence,emailEvidence} from "./occurrence-model.mjs";

// IDs are derived only from the already-authorised incident register (tenant + case policy).
async function occurrenceMetadata(ctx,rows){
 const names=new Map(),communications=new Map(),ids=rows.map(r=>r.id),personIds=[...new Set(rows.map(r=>r.investigator_person_id).filter(Boolean))];
 for(let start=0;start<personIds.length;start+=100){
  const {data,error}=await ctx.admin.from("organization_people").select("id,first_name,last_name").eq("organization_id",ctx.organization.id).in("id",personIds.slice(start,start+100));
  if(!error)for(const p of data||[])names.set(p.id,[p.first_name,p.last_name].filter(Boolean).join(" "));
 }
 const runs=[]; const legacy=new Map();const receipts=new Map();let available=true;
 async function paged(make,fn){for(let offset=0;;offset+=500){const {data,error}=await make().range(offset,offset+499);if(error||!data)return false;for(const r of data)fn(r);if(data.length<500)return true}}
 try{
  for(let start=0;start<ids.length;start+=100){const group=ids.slice(start,start+100);
   const ok=await paged(()=>ctx.admin.from("communication_runs").select("id,incident_id,communication_rules!inner(organization_id,event_key)").eq("communication_rules.organization_id",ctx.organization.id).eq("communication_rules.event_key","aviation").in("incident_id",group).order("id"),r=>runs.push(r));
   const ev=await paged(()=>ctx.admin.from("incident_events").select("id,incident_id,event_data").eq("organization_id",ctx.organization.id).eq("event_type","aviation_notification").in("incident_id",group).order("id"),r=>legacy.set(r.incident_id,[...(legacy.get(r.incident_id)||[]),r.event_data]));
   if(!ok||!ev)available=false;
  }
  const mapped=new Map(runs.map(r=>[r.id,r.incident_id]));
  for(let start=0;start<runs.length;start+=100){const group=runs.slice(start,start+100).map(r=>r.id);
   const ok=await paged(()=>ctx.admin.from("communication_receipts").select("run_id,stage,person_id,roles,accepted").in("run_id",group).order("run_id").order("stage").order("person_id"),r=>{const id=mapped.get(r.run_id);if(id)receipts.set(id,[...(receipts.get(id)||[]),r])});
   if(!ok)available=false;
  }
 }catch{available=false}
 for(const id of ids){const summary=emailEvidence(receipts.get(id),legacy.get(id));communications.set(id,{...summary,available:available&&summary.available,configuredRun:runs.some(r=>r.incident_id===id)})}
 return {names,communications,mine:ctx.person?.id};
}


export async function getOperations(workspace){
  if(!Number.isInteger(workspace))throw new Error("Invalid workspace");
  const indices=[-1,11].includes(workspace)?sources.map((_,i)=>i):scope[workspace];
  if(!indices)throw new Error("Invalid workspace");
  const {db,user,org,access,ownerId,profile}=await pilotContext();
  const delegated=profile.level!=="owner";
  const results=await Promise.all(indices.map(async i=>{
    const [group,table,ref,title,status,date]=sources[i];
    try {
      if(!access.workspaceGroups?.includes(group))return {i,error:true};
      const rows=[];
      let incidentCtx=null;
      const ownerField=["assessment_owner_person_id","assessor_person_id","owner_person_id",null,"maintenance_owner_person_id","change_owner_person_id"][i];
      if(i===3){
        incidentCtx=await incidentContext();
        if(incidentCtx.organization.id!==org.id)return {i,error:true};
        for(const row of await loadIncidentRegister(incidentCtx))rows.push(row);
      }else{
        const columns=[...new Set(["id",ref,title,status,date,ownerField,i===5?"risk_level":null,...(i===2?["standard","document_type"]:i===4?["asset_type","asset_categories"]:[])].filter(Boolean))];
        for(;;){
          const client=delegated&&[0,1,5].includes(i)?createAdminClient():db;
          let query=client.from(table).select(columns.join(",")).eq("organization_id",org.id).order("id").limit(500);
          if(i!==2)query=query.eq("owner_id",ownerId);
          if(i===0)query=query.is("archived_at",null);
          if(rows.length)query=query.gt("id",rows.at(-1).id);
          const {data,error}=await query;
          if(error||!data)throw new Error("Register unavailable");
          if(!data.length)break;
          rows.push(...data);
        }
      }
      // An ISO assessment can have aviation scope without changing its question bank.
      // Only consider explicit evidence tags on the owner's accessible assessments.
      if(i===0){
        for(let start=0;start<rows.length;start+=100){
          const batch=rows.slice(start,start+100);
          const {data,error}=await (delegated?createAdminClient():db).from("assessment_answers")
            .select("assessment_id,evidence").eq("owner_id",ownerId)
            .in("assessment_id",batch.map(row=>row.id))
            .ilike("evidence","[Aviation]%");
          if(error)throw new Error("Assessment scope unavailable");
          const tagged=new Map(data.map(item=>[item.assessment_id,item.evidence.match(/^\[Aviation\](?: \[UAT-\d+\])?/i)?.[0]]));
          for(const row of batch){
            const tag=tagged.get(row.id);
            if(tag)row.standard=tag+" "+row.standard;
          }
        }
      }
      const evidence=selectEvidence(rows,i,workspace);
      const originals=new Map(rows.map(row=>[i+"-"+row.id,row]));
      const occMeta=i===3&&workspace===5?await occurrenceMetadata(incidentCtx,evidence.map(e=>originals.get(e.key)).filter(Boolean)):null;
      const names=new Map();
      const stats=new Map();
      if(workspace===-1&&[0,1].includes(i)){
        const ids=evidence.map(e=>originals.get(e.key)?.id).filter(Boolean);
        async function collect(table,fields,fn){
          for(let start=0;start<ids.length;start+=100){
            for(let offset=0;;offset+=500){
              let q=(delegated?createAdminClient():db).from(table).select("assessment_id,"+fields).eq("owner_id",ownerId).in("assessment_id",ids.slice(start,start+100));
              if(i===1)q=q.eq("organization_id",org.id);
              const {data,error}=await q.order("id").range(offset,offset+499);
              if(error||!data)return false;
              for(const item of data)fn(stats.get(item.assessment_id),item);
              if(data.length<500)break;
            }
          }
          return true;
        }
        for(const id of ids)stats.set(id,{total:0,pass:0,unknown:0,actions:[]});
        const ok=i===0?await collect("assessment_answers","applicability,score,evidence",(s,x)=>{
          if(["not_applicable","na","n/a"].includes(x.applicability))return;
          s.total++;if(x.score==null)s.unknown++;
          if(Number(x.score)===5&&x.evidence?.trim())s.pass++;
        }):await collect("hs_risk_hazards","residual_band",(s,x)=>{
          s.total++;if(!x.residual_band)s.unknown++;
          if(/high|intolerable|unacceptable|extreme|very significant/i.test(x.residual_band||""))s.pass++;
        });
        if(!ok)stats.clear();
        if(i===0&&ok){
          const available=access.workspaceGroups.includes("executiveWorkspace")&&await collect("management_action_plan","action_title,status,target_date,resource_decision",(s,x)=>{
            if(x.resource_decision&&!/^(closed|completed|cancelled)$/i.test(x.status))s.actions.push({reference:x.action_title,status:x.status,due:x.target_date});
          });
          if(!available)for(const s of stats.values())s.actions=null;
        }
      }
      if(ownerField&&access.workspaceGroups.includes("people")){
        const ids=[...new Set(evidence.map(e=>originals.get(e.key)?.[ownerField]).filter(Boolean))];
        for(let start=0;start<ids.length;start+=100){
          const {data,error}=await db.from("organization_people").select("id,first_name,last_name").eq("organization_id",org.id).in("id",ids.slice(start,start+100));
          if(error)break;
          for(const person of data||[])names.set(person.id,[person.first_name,person.last_name].filter(Boolean).join(" "));
        }
      }
      return {i,rows:evidence.map(e=>{
        const item=originals.get(e.key)||{};
        const av=i===3&&(item.intake_details?.aviation||item.intake_details?.reported_aviation);
        const rule=i===3?[item.regulatory_authority||av?.authority,item.regulatory_reference,av?.finding,item.intake_details?.reported_aviation?"Reporter supplied · unverified":null].filter(Boolean).join(" · "):item.standard;
        const executive=workspace!==-1?null:i===3?{deadline:item.regulatory_due_at||item.intake_details?.aviation?.due,reported:item.regulatory_reported_at,decision:item.regulatory_decision,checkpoint:item.intake_details?.aviation?.decision}:i===5?{risk:item.risk_level}:stats.get(item.id);
        const occurrence=i===3&&[-1,5].includes(workspace)?projectOccurrence(item,{mine:!!occMeta?.mine&&item.investigator_person_id===occMeta.mine,owner:occMeta?.names.get(item.investigator_person_id)||null,communication:occMeta?.communications.get(item.id)||null}):null;
        return {...e,executive,occurrence,owner:occurrence?.owner||names.get(item[ownerField])||null,rule:typeof rule==="string"?rule:null};
      })};
    }catch{return {i,error:true};}
  }));
  const asOf=Date.now();
  return {results,name:org.name,asOf,today:new Date(asOf).toISOString().slice(0,10)};
}

export async function getTestManager(){
  const {user,org}=await pilotContext();
  const {createHash}=await import("node:crypto");
  const digest=createHash("sha256").update(user.email?.toLowerCase()||"").digest("hex");
  if(digest!=="e783b388fccf5034f79f44302ceda1fd9bc6e8d42fe4c9f38f55c0a6efeb801c")return null;
  return {site:org.name,email:user.email};
}

export async function getAviationChanges(){
  const {org,profile}=await pilotContext("health");
  const { organization, level } = await requireOrganizationAccess("risk_management", "view", "/portal/health-safety/moc");
  if(organization.id!==org.id) throw new Error("Organisation mismatch");
  const admin = createAdminClient();
  const [changes, assets] = await Promise.all([
    admin.from("hs_moc_changes")
      .select("id,moc_reference,title,department,affected_area,administration_location_snapshot,organization_asset_id,change_type,pathway,target_date,status")
      .eq("organization_id", organization.id).order("updated_at", { ascending: false }),
    admin.from("organization_assets").select("id,asset_reference,asset_name,site_location_label,operational_status")
      .eq("organization_id", organization.id),
  ]);
  if (changes.error) throw new Error("Change register unavailable");
  const assetsById = new Map((assets.data || []).map(asset => [asset.id, asset]));
  const candidates = changes.data || [];
  const ids = new Set(selectEvidence(candidates,5,8).map(item=>item.key));
  const rows = candidates.filter(row=>ids.has("5-"+row.id)).map(({ organization_asset_id, administration_location_snapshot, ...row }) => ({
    ...row,
    location: administration_location_snapshot || assetsById.get(organization_asset_id)?.site_location_label || "",
    asset: assetsById.get(organization_asset_id) || null,
    assetUnavailable: Boolean(organization_asset_id && !assetsById.has(organization_asset_id)),
  }));
  const canCreate = profile.level!=="view"&&["contribute", "review", "approve", "admin", "owner"].includes(level);
  return {rows,today:siteToday("Europe/London"),canCreate};
}
