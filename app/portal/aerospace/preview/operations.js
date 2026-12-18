"use server";
import {pilotContext} from "./access";
import {incidentContext,loadIncidentRegister} from "../../../../lib/incidents";
import {scope,sources,selectEvidence} from "./evidence.mjs";

export async function getOperations(workspace){
  if(!Number.isInteger(workspace))throw new Error("Invalid workspace");
  const indices=[-1,11].includes(workspace)?sources.map((_,i)=>i):scope[workspace];
  if(!indices)throw new Error("Invalid workspace");
  const {db,user,org,access}=await pilotContext();
  const results=await Promise.all(indices.map(async i=>{
    const [group,table,ref,title,status,date]=sources[i];
    try {
      if(!access.workspaceGroups?.includes(group))return {i,error:true};
      const rows=[];
      const ownerField=["assessment_owner_person_id","assessor_person_id","owner_person_id",null,"maintenance_owner_person_id","change_owner_person_id"][i];
      if(i===3){
        const ctx=await incidentContext();
        if(ctx.organization.id!==org.id)return {i,error:true};
        for(const row of await loadIncidentRegister(ctx))rows.push(row);
      }else{
        const columns=[...new Set(["id",ref,title,status,date,ownerField,i===5?"risk_level":null,...(i===2?["standard","document_type"]:i===4?["asset_type","asset_categories"]:[])].filter(Boolean))];
        for(;;){
          let query=db.from(table).select(columns.join(",")).eq("organization_id",org.id).order("id").limit(500);
          if(i!==2)query=query.eq("owner_id",user.id);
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
          const {data,error}=await db.from("assessment_answers")
            .select("assessment_id,evidence").eq("owner_id",user.id)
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
      const names=new Map();
      const stats=new Map();
      if(workspace===-1&&[0,1].includes(i)){
        const ids=evidence.map(e=>originals.get(e.key)?.id).filter(Boolean);
        async function collect(table,fields,fn){
          for(let start=0;start<ids.length;start+=100){
            for(let offset=0;;offset+=500){
              let q=db.from(table).select("assessment_id,"+fields).eq("owner_id",user.id).in("assessment_id",ids.slice(start,start+100));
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
        return {...e,executive,owner:names.get(item[ownerField])||null,rule:typeof rule==="string"?rule:null};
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
