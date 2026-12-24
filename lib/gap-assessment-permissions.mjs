const ranks = { view: 1, contribute: 2, review: 3, approve: 4, admin: 5, owner: 6 };

export function gapAssessmentLevel({ user, organization, person, permissions }) {
  if (!user?.id || !organization?.id) return "none";
  if (organization.owner_id === user.id) return "owner";
  if (person?.user_id !== user.id || person.organization_id !== organization.id ||
      person.account_type !== "system" || person.account_status !== "active") return "none";

  const grant = permissions?.find(item =>
    item.module_key === "assessments" && item.organization_id === organization.id &&
    item.person_id === person.id && item.scope_type === "organisation"
  );
  return grant?.access_level !== "owner" && ranks[grant?.access_level] ? grant.access_level : "none";
}

export function allowsGapAssessment(level, minimum = "view") {
  return Boolean(ranks[minimum] && ranks[level] >= ranks[minimum]);
}
