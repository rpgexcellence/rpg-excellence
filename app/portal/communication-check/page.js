import {getOrganizationAccess} from "../../../lib/organization-access";
import {sendMail} from "../../../lib/communication-server";
import {notFound,redirect} from "next/navigation";
async function guard(){
 const c=await getOrganizationAccess();
 if(!c.isOwner||c.user?.id!=="f6256d28-4ce3-4a87-8c5c-66c93c5f614a")notFound()
}
async function run(){
 'use server';
 await guard();
 const results=await Promise.all(['r.pereszczako@sky.com','info@rpgexcellence.com'].map((to,i)=>sendMail(to,'rpg-communication-check-v1-161226-'+i,'[TEST ONLY] RPG Excellence | Communication Setup · COM-161226','RPG Excellence — internal delivery check COM-161226. This is a test of Communication Setup for incident, continuity, security and aviation notifications. There is no real event, no action required and no regulatory submission.').catch(()=>null)));
 redirect('/portal/communication-check?result='+results.map(x=>x?'accepted':'unconfirmed').join('-'));
}
export default async function Page({searchParams}){
 await guard();
 return <form action={run}><h1>Communication delivery check</h1><p>Test only · Sky and RPG info · no case or role changes</p><button>Send two fixed test messages</button><p>{(await searchParams).result}</p></form>
}