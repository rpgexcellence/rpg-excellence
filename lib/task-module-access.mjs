// Workspace entitlements, rather than training-only navigation, control task sources.
const sources={incident:'incidents',audit:'audits',inspection:'inspection',rca:'capa',capa:'assessments',risk:'health',permit:'health',moc:'health',bcp:'bcp',supplier:'suppliers',isms:'isms',security_incident:'isms',maintenance:'assets',documents:'evidence'};
export function allowedTaskSources(portalAccess) {
 const groups=new Set(portalAccess?.workspaceGroups||[]);
 const permitted = new Set(Object.entries(sources).filter(([,group])=>groups.has(group)).map(([source])=>source));
 if (groups.has('riskAssessment')) permitted.add('risk');
 if (groups.has('permit')) permitted.add('permit');
 if (groups.has('moc')) permitted.add('moc');
 if (groups.has('securityIncidents')) permitted.add('security_incident');
 return permitted;
}
