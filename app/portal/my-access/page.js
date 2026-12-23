import SoaPersonalTasks from "../../../components/SoaPersonalTasks";
import {loadCompanyStructure} from "../../../lib/company-structure";
import CompanyDocumentTasks from "../../../components/CompanyDocumentTasks";
import Link from "next/link";
import { getPortalAccess, getSwitchedPortalAccess } from "../../../lib/portal-access";
import { redirect } from "next/navigation";
import ProfessionalFunctionIcon from "../../../components/ProfessionalFunctionIcon";
import { accessLabel, functionLabel, moduleLabel } from "../../../lib/people-access";
import { requireSelectedCompanyWorkspace } from "../../../lib/company-workspace";
import { getOrganizationAccess } from "../../../lib/organization-access";

export const metadata = { title: "My RPG Access | RPG Excellence" };
export const dynamic = "force-dynamic";

const routes = {
  incidents: "/portal/incidents",
  asset_management: "/portal/asset-management",
  dashboard: "/portal/my-access",
  internal_audit: "/portal/internal-audits",
  nonconformity: "/portal/internal-audit-actions",
  workplace_inspections: "/portal/health-safety/workplace-inspections",
  powra_supervision: "/portal/health-safety/powra?scope=site",
  capa_8d: "/portal/rca",
  supplier_assurance: "/portal/suppliers",
  risk_management: "/portal/health-safety/risk-assessment",
  business_continuity: "/portal/business-continuity",
  information_security: "/portal/information-security",
  documents: "/portal/documents",
  training: "/portal/health-safety/training",
  assessments: "/portal/history",
  reports: "/portal/reports",
  people_access: "/portal/company/people",
};

export default async function MyAccessPage({ searchParams }) {
  const query = await searchParams;
  const selected = await requireSelectedCompanyWorkspace("/portal/my-access");
  const switched = Boolean(selected?.secondary);
  const context = selected?.access || await getOrganizationAccess();
  if (!context.user) redirect("/portal/login?next=/portal/my-access");
  if (context.isOwner && !switched) redirect("/portal");
  if (!context.organization || (!context.person && !context.isOwner)) return <main className="maPage"><style>{styles}</style><section className="maEmpty"><h1>No active company access</h1><p>Your RPG login is valid, but it is not connected to an active company profile. Ask your company administrator to issue a personal QR invitation.</p><Link href="/portal">Return to customer portal</Link></section></main>;
  const person = context.person || { first_name: context.user.user_metadata?.first_name || "RPG user", email: context.user.email, position: "Company owner" };
  const structure = person.department_id ? await loadCompanyStructure(context.organization.id) : { departments: [] };
  const departmentName = structure.departments.find(d => d.id === person.department_id)?.name || person.department;
  const activeFunctions = context.functions.filter((item) => item.status === "authorised" && (!item.expires_at || item.expires_at >= new Date().toISOString().slice(0, 10)));
  const portal = switched ? await getSwitchedPortalAccess(context) : await getPortalAccess(context.user);
  const groupFor={internal_audit:"audits",nonconformity:"nonconformity",workplace_inspections:"inspection",capa_8d:"capa",supplier_assurance:switched?"supplierPortfolio":"suppliers",asset_management:"assets",risk_management:switched?"riskAssessment":"health",business_continuity:"bcp",information_security:portal.workspaceGroups?.includes("securityIncidents")?"securityIncidents":"isms",documents:"evidence",assessments:"assessments",reports:"reports",people_access:"people",incidents:"incidents"};
  const accessible = context.permissions.filter((item) => !["dashboard","training","documents"].includes(item.module_key) && (item.module_key !== "powra_supervision" || portal.powraSupervision) && item.access_level !== "none" && (!groupFor[item.module_key]||portal.workspaceGroups?.includes(groupFor[item.module_key])));
  if (switched && context.isOwner && portal.workspaceGroups.includes("incidents") && !accessible.some(item => item.module_key === "incidents")) accessible.push({id:"company-incidents",module_key:"incidents",access_level:"owner"});
  if (switched && context.isOwner && portal.assetManagement && !accessible.some(item => item.module_key === "asset_management")) accessible.push({id:"company-assets",module_key:"asset_management",access_level:"owner"});
  if (portal.documentAccessLevel !== "none") accessible.push({id:"company-documents",module_key:"documents",access_level:portal.documentAccessLevel});
  const pending = switched ? context.permissions.filter(item =>
    item.access_level !== "none" &&
    groupFor[item.module_key] &&
    !portal.workspaceGroups.includes(groupFor[item.module_key]),
  ) : [];
  const isSecurityIncidents = item => item.module_key === "information_security" && groupFor.information_security === "securityIncidents";
  const isSupplierPortfolio = item => switched && item.module_key === "supplier_assurance";
  return <main className="maPage"><style>{styles}</style><div className="maShell">
    <header className="maTop"><div><span>RPG EXCELLENCE · AUTHORISED USER</span><h1>Welcome, {person.first_name}</h1><p>{context.organization.name} · {person.position || "Company user"}</p></div><form action="/auth/signout" method="post"><button>Sign out</button></form></header>
    {query?.welcome && <div className="maWelcome"><b>Your company access is active.</b><span>A personalised welcome email has been sent and the activation is recorded in the access audit trail.</span></div>}
    {query?.error === "access" && <div className="maError"><b>Access not authorised.</b><span>Your profile does not provide the permission required for that area.</span></div>}
    <section className="maProfile"><div><small>COMPANY PROFILE</small><h2>{person.first_name} {person.last_name}</h2><p>{person.email}</p></div><dl><div><dt>Position</dt><dd>{person.position || "Not assigned"}</dd></div><div><dt>Department</dt><dd>{departmentName || "Not assigned"}</dd></div><div><dt>Site</dt><dd>{person.site || "Organisation-wide"}</dd></div><div><dt>Status</dt><dd>Active system user</dd></div></dl></section>
    {portal.documentAccessLevel !== "none" && <CompanyDocumentTasks context={context}/>}
    <section className="maPanel"><header><div><small>AUTHORISED FUNCTIONS</small><h2>Your professional functions</h2></div><span>{activeFunctions.length} active</span></header><div className="maFunctions">{activeFunctions.length ? activeFunctions.map((item) => <article key={item.id}><ProfessionalFunctionIcon type={item.function_key} label={functionLabel(item.function_key)} size={70}/><b>{functionLabel(item.function_key)}</b><small>{item.expires_at ? `Authorised to ${item.expires_at}` : "Authorised"}</small></article>) : <p>No professional function is currently authorised.</p>}</div></section>
    {!switched && <SoaPersonalTasks/>}<section className="maPanel"><header><div><small>CONTROLLED PLATFORM ACCESS</small><h2>Your RPG workspaces</h2></div><span>{accessible.length} available</span></header><div className="maModules"><Link href="/portal/tasks"><div><b>My Tasks &amp; Approvals</b><p>Your assigned reviews, decisions and acknowledgements</p></div><span>Open →</span></Link>{accessible.map((item) => <Link href={isSecurityIncidents(item) ? "/portal/information-security/incidents" : isSupplierPortfolio(item) ? "/portal/suppliers/portfolio" : (routes[item.module_key] || "/portal/my-access")} key={item.id}><div><b>{switched && item.module_key === "risk_management" ? "Risk Assessments" : isSecurityIncidents(item) ? "Security Incidents" : isSupplierPortfolio(item) ? "Supplier Assurance Portfolio" : moduleLabel(item.module_key)}</b><p>{isSupplierPortfolio(item) ? "View portfolio" : accessLabel(item.access_level)}</p></div><span>Open →</span></Link>)}</div></section>
    {pending.length > 0 && <section className="maPanel" aria-labelledby="other-company-grants">
      <h2 id="other-company-grants">Other configured module grants</h2>
      <p>These grants are recorded in People, Roles &amp; Access. The modules are currently unavailable in this workspace.</p>
      <ul>{pending.map(item => <li key={item.id}>{moduleLabel(item.module_key)} · {accessLabel(item.access_level)}</li>)}</ul>
    </section>}
    <p className="maFoot">Access and professional authorisation are controlled independently by your company administrator. Contact them if your responsibilities change.</p>
  </div></main>;
}

const styles = `*{box-sizing:border-box}.maPage{min-height:100vh;padding:34px 20px 80px;background:linear-gradient(145deg,#eaf3fb,#f7fafc 50%,#edf8f5);color:#08294f;font-family:Arial,sans-serif}.maShell{max-width:1250px;margin:auto}.maTop{display:flex;justify-content:space-between;align-items:flex-start;gap:20px}.maTop span,.maPanel header small,.maProfile small{color:#315fe6;font-size:10px;font-weight:950;letter-spacing:.14em}.maTop h1{margin:8px 0 5px;font-size:40px}.maTop p{margin:0;color:#657a90}.maTop button{padding:10px 14px;border:1px solid #c8d6e4;border-radius:8px;background:#fff;color:#173b60;font-weight:850;cursor:pointer}.maWelcome,.maError{display:grid;gap:4px;margin-top:21px;padding:15px 17px;border:1px solid #9ad8bd;border-radius:11px;background:#eaf9f2;color:#087153}.maError{border-color:#e8b0aa;background:#fff0ee;color:#922f26}.maWelcome span,.maError span{font-size:11px}.maProfile,.maPanel{margin-top:18px;padding:22px;border:1px solid #d5e1ec;border-radius:16px;background:#fff;box-shadow:0 12px 30px #173f6910}.maProfile{display:grid;grid-template-columns:.75fr 1.25fr;gap:20px;align-items:center;background:linear-gradient(135deg,#082a54,#0c3d73);color:#fff}.maProfile h2{margin:7px 0 4px;font-size:25px}.maProfile p{margin:0;color:#b9cce0}.maProfile dl{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0}.maProfile dl div{padding:11px;border-radius:9px;background:#ffffff0e}.maProfile dt{color:#aac0d5;font-size:8px;text-transform:uppercase}.maProfile dd{margin:4px 0 0;font-size:11px;font-weight:850}.maPanel>header{display:flex;justify-content:space-between;align-items:end;margin-bottom:16px}.maPanel h2{margin:5px 0 0;font-size:20px}.maPanel>header>span{padding:6px 9px;border-radius:999px;background:#edf3ff;color:#315fe6;font-size:10px;font-weight:900}.maFunctions{display:flex;gap:11px;overflow-x:auto}.maFunctions article{min-width:145px;padding:14px;border:1px solid #d8e3ec;border-radius:11px;text-align:center}.maFunctions svg{display:block;margin:auto;color:#1762cf}.maFunctions b,.maFunctions small{display:block}.maFunctions b{font-size:11px}.maFunctions small{margin-top:5px;color:#74879a;font-size:9px}.maFunctions p{color:#718499}.maModules{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.maModules a{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:15px;border:1px solid #d9e3ec;border-radius:10px;background:#f8fbfd;color:#173b60;text-decoration:none}.maModules a:hover{border-color:#315fe6}.maModules b,.maModules p{display:block;margin:0}.maModules b{font-size:12px}.maModules p{margin-top:4px;color:#708499;font-size:9px}.maModules a>span{color:#315fe6;font-size:10px;font-weight:900}.maFoot{color:#75889b;font-size:10px;text-align:center}.maEmpty{width:min(600px,100%);margin:15vh auto;padding:30px;border:1px solid #d5e1ec;border-radius:16px;background:#fff}.maEmpty p{color:#657a90;line-height:1.55}.maEmpty a{color:#315fe6;font-weight:850}@media(max-width:800px){.maProfile{grid-template-columns:1fr}.maProfile dl{grid-template-columns:1fr 1fr}.maModules{grid-template-columns:1fr 1fr}}@media(max-width:550px){.maPage{padding:24px 13px 60px}.maTop h1{font-size:33px}.maProfile dl,.maModules{grid-template-columns:1fr}.maPanel{padding:17px}}`;
