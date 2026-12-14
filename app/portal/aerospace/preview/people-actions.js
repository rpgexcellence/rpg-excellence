"use server";
import {createClient} from "../../../../lib/supabase/server";
export async function getAviationPeopleSnapshot(){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();
 if(!user)throw new Error("Authentication required");
 const {data:org,error:oe}=await db.from("organizations").select("id,name").eq("owner_id",user.id).single();
 if(oe||!org)throw new Error("Organisation unavailable");
 async function read(table,columns){const rows=[];let cursor=null;while(true){let q=db.from(table).select(columns).eq("organization_id",org.id).order("id").limit(500);if(cursor)q=q.gt("id",cursor);const {data,error}=await q;if(error)throw new Error("Personnel records unavailable");if(!data?.length)break;rows.push(...data);cursor=data[data.length-1].id;}return rows;}
 const [people,authorizations]=await Promise.all([read("organization_people","id,first_name,last_name,position,account_status"),read("organization_person_authorizations","id,person_id,function_key,status,standards_scope,authorised_at,authorised_by,expires_at")]);
 const relevant=authorizations.filter(a=>a.function_key==="regulatory_verifier"||(a.standards_scope||[]).some(x=>/as[_ -]?91(?:00|10|20)|part[_ -]?(?:21|145|is)|aqap|maa|daos|maos/i.test(x)));
 const ids=new Set(relevant.map(a=>a.person_id));
 return {organization:org,people:people.filter(p=>ids.has(p.id)),authorizations:relevant,asOf:new Date().toISOString().slice(0,10)};
}
