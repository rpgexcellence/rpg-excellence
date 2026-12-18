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
        const columns=[...new Set(["id",ref,title,status,date,ownerField,...(i===2?["standard","document_type"]:i===4?["asset_type","asset_categories"]:[])].filter(Boolean))];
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
        const rule=i===3?[item.regulatory_authority,item.regulatory_reference].filter(Boolean).join(" · "):item.standard;
        return {...e,owner:names.get(item[ownerField])||null,rule:typeof rule==="string"?rule:null};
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
