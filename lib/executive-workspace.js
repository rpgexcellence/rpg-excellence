export const EXECUTIVE_WORKSPACE_PATH = "/portal/executive-workspace";

export const EXECUTIVE_WORKSPACE_VIEWS = [
  ["overview", "Executive Overview"],
  ["compliance", "Compliance & Standards"],
  ["performance", "Performance & Trends"],
  ["risk", "Enterprise Risk"],
  ["focus", "Management Focus"],
  ["roadmap", "Improvement Roadmap"],
  ["review", "Management Review"],
  ["sources", "Module sources"],
];

export function executiveWorkspaceView(value) {
  return EXECUTIVE_WORKSPACE_VIEWS.some(([view]) => view === value) ? value : "overview";
}

export function executiveWorkspaceHref(view = "overview") {
  return view === "overview" ? EXECUTIVE_WORKSPACE_PATH : `${EXECUTIVE_WORKSPACE_PATH}?view=${view}`;
}

export function canAccessExecutiveWorkspace(context) {
  return Boolean(context.user && context.organization && (context.isOwner || context.isCompanyAdministrator));
}
