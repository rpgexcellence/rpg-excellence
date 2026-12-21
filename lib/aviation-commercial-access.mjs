// Aerospace release is an owner-portfolio entitlement, never a staff or platform-role grant.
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
export function aviationPortalAccess({user,subscription,organizationAccess}={}){
 if(!user?.id||!user.email_confirmed_at)return false;
 if(subscription?.access_source==="rpg_platform_administrator")return aviationOwnerEntitlement(subscription,user.id);
 return organizationAccess?.isOwner===true && organizationAccess.organization?.owner_id===user.id&&aviationOwnerEntitlement(subscription,user.id);
}
export function aviationWorkspaceAllowed({user,organization,access,selection,group}={}){
 return Boolean(user?.id&&user.email_confirmed_at&&organization?.id&&organization.owner_id===user.id&&access?.aerospaceHub===true&&!selection?.secondary&&!selection?.expired&&(!selection?.access?.organization?.id||selection.access.organization.id===organization.id)&&(!group||access.workspaceGroups?.includes(group)));
}
