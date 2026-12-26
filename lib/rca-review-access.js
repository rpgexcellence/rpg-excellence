import { createAdminClient } from './supabase/admin';
import { createClient } from './supabase/server';
import { requireCapaCompanyAccess } from './capa-workspace';
import { getOrganizationAccess } from './organization-access';
import { getUserSubscription, hasPlanAccess } from './subscription';
import { requireAssessmentRemediationAccess } from './assessment-access';

// Authorised company scope first; administrative client only after that check.
export async function rcaReviewAccess(caseId,minimum='view') {
  const client=await createClient();const {data:{user},error}=await client.auth.getUser();
  if(error||!user)throw Error('Sign in before reviewing a controlled case.');
  const companyScope = await requireCapaCompanyAccess(minimum);
  const admin=createAdminClient();
  let query = admin.from('rca_cases').select('*').eq('id',caseId);
  if (companyScope) query = query.eq('organization_id', companyScope.access.organization.id)
    .eq('owner_id', companyScope.access.organization.owner_id).or('access_scope.is.null,access_scope.neq.single_assessment');
  const {data:candidate,error:caseError}=await query.maybeSingle();
  if(caseError||!candidate)throw Error('The case is unavailable in your authorised company.');
  let access;
  if (companyScope) access = companyScope.access;
  else if(candidate.owner_id===user.id){
    const {data:organization,error:orgError}=await admin.from('organizations').select('*').eq('id',candidate.organization_id).eq('owner_id',user.id).maybeSingle();
    if(orgError||!organization)throw Error('The case company could not be verified.');
    access={allowed:true,user,organization,level:'owner',isOwner:true};
  }else access=await getOrganizationAccess('capa_8d',minimum);
  if(!access?.allowed||access.user?.id!==user.id||access.organization?.id!==candidate.organization_id||access.organization?.owner_id!==candidate.owner_id)throw Error('Your company role does not permit this CAPA-8D operation.');
  const rcaCase = candidate;
  if (!companyScope) {
    const subscription = await getUserSubscription(user.id);
    if (subscription?.access_source === 'organization_subscription' && subscription.organization_id !== access.organization.id) {
      throw Error('Company entitlement mismatch.');
    }
    if (rcaCase.access_scope === 'single_assessment') await requireAssessmentRemediationAccess(user.id, rcaCase.assessment_id);
    else if (!hasPlanAccess(subscription, 'professional')) throw Error('CAPA-8D requires the existing Professional or administrator entitlement.');
  }

  if (rcaCase.case_type === 'capa' && rcaCase.workplace_inspection_finding_id) {
    const appointments = [rcaCase.accountable_person_id, rcaCase.effectiveness_verifier_person_id].filter(Boolean);
    let person = null;
    if (appointments.length) {
      // A default company owner session has company authority but no People record attached.
      // Resolve the actual case appointment from the authorised company and signed-in user.
      const { data, error: appointmentError } = await admin.from('organization_people')
        .select('*').eq('organization_id', rcaCase.organization_id)
        .eq('user_id', user.id).eq('account_type', 'system').eq('account_status', 'active')
        .in('id', appointments).maybeSingle();
      if (appointmentError) throw Error('The CAPA appointment could not be verified.');
      person = data;
    }
    access = { ...access, person };
  }

  return {admin,user,access,rcaCase,ownerId:rcaCase.owner_id};
}
