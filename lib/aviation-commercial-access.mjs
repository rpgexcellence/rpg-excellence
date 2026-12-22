// Commercial entitlement and company-bound delegated portfolio access are independent.
// A subscription inherited through another organisation must not unlock an owned company.
export const AVIATION_CUSTOMER_PLANS=Object.freeze(["professional","consultant"]);
export function aviationOwnerEntitlement(subscription,ownerId,now=Date.now()){
 if(!ownerId||!subscription)return false;
 if(subscription.access_source==="rpg_platform_administrator")return subscription.owner_id===ownerId&&subscription.plan==="platform_admin"&&subscription.status==="active";
 if(subscription.access_source!=="direct_subscription"||subscription.owner_id!==ownerId||subscription.subscriber_owner_id!==ownerId||!AVIATION_CUSTOMER_PLANS.includes(subscription.plan)||!["trialing","active"].includes(subscription.status))return false;
 const expiry=subscription.current_period_end||subscription.trial_end;
 if(!expiry)return true;
 const end=Date.parse(expiry);
 return Number.isFinite(end)&&end>now;
}

export const AVIATION_PERMISSION="aerospace_hub";
export const AVIATION_LEVELS=Object.freeze(["none","view","contribute","review","approve","admin","owner"]);
export const aviationAtLeast=(level,required)=>AVIATION_LEVELS.indexOf(level)>=AVIATION_LEVELS.indexOf(required)&&AVIATION_LEVELS.indexOf(required)>0;
export const AVIATION_GROUP_MODULES=Object.freeze({assessments:"assessments",health:"risk_management",evidence:"documents",incidents:"incidents",assets:"asset_management",audits:"internal_audit",capa:"capa_8d",people:"people_access",suppliers:"supplier_assurance",executiveWorkspace:"reports"});
function companyGrant(ctx,key){
 const rows=(ctx?.permissions||[]).filter(p=>p.module_key===key&&p.person_id===ctx.person?.id&&p.organization_id===ctx.organization?.id);
 // Whole-portfolio queries cannot interpret a site, department or assigned-record grant.
 return rows.length===1&&rows[0].scope_type==="organisation"&&Array.isArray(rows[0].scope_values)&&rows[0].scope_values.length===0&&AVIATION_LEVELS.slice(1,6).includes(rows[0].access_level)?rows[0].access_level:"none";
}
export function aviationProfile({user,subscription,organizationAccess:ctx,ownerSubscription,workspaceGroups=[]}={}){
 if(!user?.id||!user.email_confirmed_at)return null;
 const org=ctx?.organization;
 if(ctx?.isOwner===true&&org?.owner_id===user.id&&aviationOwnerEntitlement(subscription,user.id)){
  return {level:"owner",actorId:user.id,organizationId:org.id,ownerId:user.id,groups:workspaceGroups,groupLevels:{}};
 }
 // Preserve visibility for a platform administrator without a created workspace; no action can use it.
 if(!org&&subscription?.access_source==="rpg_platform_administrator"&&aviationOwnerEntitlement(subscription,user.id))return {level:"owner",actorId:user.id,organizationId:null,ownerId:user.id,groups:[],groupLevels:{}};
 const person=ctx?.person;
 if(!org?.id||org.owner_id===user.id||!person?.id||person.user_id!==user.id||person.organization_id!==org.id||person.account_type!=="system"||person.account_status!=="active"||!aviationOwnerEntitlement(ownerSubscription,org.owner_id))return null;
 const level=companyGrant(ctx,AVIATION_PERMISSION);
 if(level==="none")return null;
 const groupLevels={};
 for(const [group,key] of Object.entries(AVIATION_GROUP_MODULES)){
  const grant=companyGrant(ctx,key);
  // Do not derive company-wide access from training, a general navigation group, or a site-only grant.
  if(grant!=="none"&&workspaceGroups.includes(group))groupLevels[group]=grant;
 }
 // Personnel files include competence evidence for the whole company; require existing people administration.
 if(!ctx.isCompanyAdministrator||groupLevels.people!=="admin")delete groupLevels.people;
 // Executive resource decisions remain governed by the separate executive workspace.
 delete groupLevels.executiveWorkspace;
 return {level,actorId:user.id,organizationId:org.id,ownerId:org.owner_id,personId:person.id,groups:Object.keys(groupLevels),groupLevels};
}
export function aviationPortalAccess(args){return !!aviationProfile(args);}
export function aviationWorkspaceAllowed({user,organization,access,selection,group,minimum="view"}={}){
 const profile=access?.aviationProfile;
 return Boolean(user?.id&&user.email_confirmed_at&&organization?.id&&access?.aerospaceHub===true&&profile?.actorId===user.id&&profile.organizationId===organization.id&&profile.ownerId===organization.owner_id&&
  (profile.level!=="owner"||organization.owner_id===user.id)&&aviationAtLeast(profile.level,minimum)&&!selection?.secondary&&!selection?.expired&&(!selection?.access?.organization?.id||selection.access.organization.id===organization.id)&&
  (!group||profile.groups.includes(group)&&(profile.level==="owner"||aviationAtLeast(profile.groupLevels[group],minimum))));
}
export function aviationNativeWriteAllowed(profile,group,minimum){
 return !!profile&&aviationAtLeast(profile.level,minimum)&&(profile.level==="owner"||aviationAtLeast(profile.groupLevels[group],minimum));
}
// Only an explicitly organisation-wide active aviation appointment can support an organisation-wide regulated action.
// Empty scope is unspecified, and is never interpreted as authority to act on all sites.
export function hasPortfolioAppointment(functions,keys,activeSiteIds,today=new Date().toISOString().slice(0,10)){
 return Array.isArray(activeSiteIds)&&activeSiteIds.length>0&&(functions||[]).some(a=>keys.includes(a.function_key)&&a.status==="authorised"&&a.authorised_at&&a.authorised_by&&
 (!a.expires_at||a.expires_at>=today)&&a.aviation_details?.effective&&a.aviation_details.effective<=today&&["Accepted","Not required"].includes(a.aviation_details?.acceptance)&&
 (a.standards_scope||[]).length>0&&activeSiteIds.every(id=>a.aviation_details?.site_ids?.includes(id)));
}
