import { createAssessment } from "../actions";
import { createAdminClient } from "../../../lib/supabase/admin";
import { getGapAssessmentWorkspace } from "../../../lib/assessment-organization-access";
import { allowsGapAssessment } from "../../../lib/gap-assessment-permissions.mjs";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import { calculateSimpleOverallScore } from "../assessments/[id]/scoring";
import AssessmentRecordControls from "./AssessmentRecordControls";

export const metadata = { title: "Gap Analysis Register | RPG Intelligence" };
export const dynamic = "force-dynamic";

const label = (value) => String(value ?? "").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const formatDate = (value) => value ? new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value)) : "—";
const average = (values) => values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0;
const standardName = (value) => String(value || "Standard not recorded").replace("/Amd 1:2024", " + Amd 1:2024");

function SideLink({ href, children, active = false }) {
  return <Link href={href} className={active ? "gapSideLink active" : "gapSideLink"}><i />{children}</Link>;
}
function SubLink({ href, children, active = false }) {
  return <Link href={href} className={active ? "gapSubLink active" : "gapSubLink"}>{children}</Link>;
}
function Metric({ value, title, detail, tone, href }) {
  return <Link href={href} className={`gapMetric ${tone}`}><strong>{value}</strong><span>{title}</span><small>{detail}</small><b>→</b></Link>;
}

export default async function GapAnalysisRegister({ searchParams }) {
  const query = await searchParams;
  const requestedView = typeof query?.view === "string" ? query.view : "register";
  const activeView = ["register", "management-board", "in-progress", "completed", "archived"].includes(requestedView) ? requestedView : "register";
  const managementView = activeView === "management-board";
  const access = await getGapAssessmentWorkspace();
  const { user, organization, selected, level } = access;
  if (!user) redirect("/portal/login?next=/portal/history");

  const companyScope = selected || (organization && organization.owner_id !== user.id);
  if (companyScope && !allowsGapAssessment(level)) redirect("/portal/my-access?error=assessment_access");

  const supabase = companyScope ? createAdminClient() : await createClient();
  const { data: organisations, error: organisationsError } = companyScope
    ? { data: [organization], error: null }
    : await supabase.from("organizations").select("id,name").eq("owner_id", user.id);
  if (organisationsError) throw new Error(organisationsError.message);
  const organisationMap = new Map((organisations ?? []).map((item) => [item.id, item.name]));
  const organisationIds = (organisations ?? []).map((item) => item.id);
  const { data: assessmentData, error: assessmentsError } = organisationIds.length
    ? await supabase.from("assessments").select("*").in("organization_id", organisationIds).order("created_at", { ascending: false })
    : { data: [], error: null };
  if (assessmentsError) throw new Error(assessmentsError.message);
  const assessments = (assessmentData ?? []).filter((assessment) => assessment.workspace_type !== "soa_only");
  const assessmentIds = assessments.map((item) => item.id);
  const { data: answerData, error: answersError } = assessmentIds.length
    ? await supabase.from("assessment_answers").select("assessment_id,score").in("assessment_id", assessmentIds)
    : { data: [], error: null };
  if (answersError) throw new Error(answersError.message);

  const answersByAssessment = new Map();
  for (const answer of answerData ?? []) {
    if (!answersByAssessment.has(answer.assessment_id)) answersByAssessment.set(answer.assessment_id, []);
    answersByAssessment.get(answer.assessment_id).push(answer);
  }
  const rows = assessments.map((assessment) => ({
    assessment,
    score: calculateSimpleOverallScore(answersByAssessment.get(assessment.id) ?? []),
  }));
  const archivedRows = rows.filter(({ assessment }) => Boolean(assessment.archived_at));
  const currentRows = rows.filter(({ assessment }) => !assessment.archived_at);
  const completedRows = currentRows.filter(({ assessment }) => assessment.status === "completed");
  const activeRows = currentRows.filter(({ assessment }) => assessment.status !== "completed");
  const scoredRows = currentRows.filter((row) => row.score !== null);
  const averageScore = average(scoredRows.map((row) => row.score));
  const completionRate = currentRows.length ? Math.round((completedRows.length / currentRows.length) * 100) : 0;
  const standards = Array.from(new Set(currentRows.map(({ assessment }) => assessment.standard).filter(Boolean)));
  const visibleRows = activeView === "in-progress" ? activeRows : activeView === "completed" ? completedRows : activeView === "archived" ? archivedRows : currentRows;
  const viewTitle = { register: "Gap Analysis Register", "management-board": "Gap Analysis Management Board", "in-progress": "Assessments in Progress", completed: "Completed Assessments", archived: "Archived Assessments" }[activeView];
  const scoreBands = {
    ready: scoredRows.filter((row) => row.score >= 80).length,
    controlled: scoredRows.filter((row) => row.score >= 60 && row.score < 80).length,
    developing: scoredRows.filter((row) => row.score >= 40 && row.score < 60).length,
    initial: scoredRows.filter((row) => row.score < 40).length,
  };

  return <main className="gapPage"><style>{`
    *{box-sizing:border-box}.gapPage{min-height:100vh;background:#edf3fa;color:#061a35}.gapShell{display:grid;grid-template-columns:238px minmax(0,1fr);min-height:100vh}.gapSide{position:sticky;top:0;height:100vh;padding:28px 20px 22px;background:linear-gradient(180deg,#06264d,#071c38);color:#d7e5f4;display:flex;flex-direction:column}.gapBrand{margin:0 10px 35px;color:#fff;font-size:25px;font-weight:950;text-decoration:none}.gapBrand span{font-weight:400}.gapCaption{margin:0 13px 12px;color:#7899ba;font-size:10px;font-weight:900;letter-spacing:.12em;text-transform:uppercase}.gapNav{display:grid;gap:7px}.gapSideLink{display:flex;align-items:center;gap:12px;padding:13px 14px;border-radius:10px;color:#c9d9ea;text-decoration:none;font-size:14px;font-weight:760}.gapSideLink:hover,.gapSideLink.active{background:#174e86;color:#fff}.gapSideLink i{width:12px;height:12px;border:1px solid currentColor;border-radius:3px}.gapSideLink.active i{background:#55ded2;border-color:#55ded2;box-shadow:inset 0 0 0 3px #174e86}.gapSubNav{margin:-2px 0 5px 29px;padding-left:13px;border-left:1px solid #55728f}.gapSubLink{display:block;padding:8px 10px;border-radius:8px;color:#9fbad3;text-decoration:none;font-size:12px;font-weight:800}.gapSubLink:hover,.gapSubLink.active{background:#0d3968;color:#62e1d7}.gapSideNote{margin-top:auto;padding:18px;border:1px solid #ffffff1d;border-radius:14px;background:#ffffff09}.gapSideNote strong,.gapSideNote small{display:block}.gapSideNote small{margin-top:5px;color:#9eb4cb}.gapWork{min-width:0;padding:28px clamp(20px,3vw,48px) 70px}.gapTop{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;margin-bottom:22px}.gapTop span{color:#1761e8;font-size:11px;font-weight:950;letter-spacing:.12em}.gapTop h1{margin:4px 0 5px;font-size:32px;letter-spacing:-.035em}.gapTop p{margin:0;color:#667b93}.gapButton{display:inline-flex;align-items:center;justify-content:center;padding:12px 16px;border:1px solid #ccd8e6;border-radius:10px;background:#fff;color:#061a35;text-decoration:none;font-weight:900;white-space:nowrap}.gapHero{display:grid;grid-template-columns:1.25fr .75fr;gap:28px;align-items:center;padding:31px 34px;border-radius:20px;background:linear-gradient(120deg,#061d3b,#0b3d73);color:#fff;box-shadow:0 16px 40px #061a3518}.gapHero small{color:#55e0d6;font-weight:950;letter-spacing:.1em}.gapHero h2{margin:7px 0 9px;color:#fff;font-size:34px}.gapHero p{max-width:760px;margin:0;color:#d4e2f1;line-height:1.55}.gapHeroCount{padding:21px;border:1px solid #ffffff26;border-radius:15px;background:#ffffff10}.gapHeroCount strong,.gapHeroCount span{display:block}.gapHeroCount strong{font-size:20px}.gapHeroCount span{margin-top:6px;color:#ccdbeb;font-size:13px;line-height:1.45}.gapMetrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin:16px 0}.gapMetric{position:relative;min-height:137px;padding:20px;border:1px solid #d6e1ec;border-top:4px solid #1761e8;border-radius:15px;background:#fff;color:#061a35;text-decoration:none;box-shadow:0 8px 25px #061a3509;transition:.18s}.gapMetric:hover{transform:translateY(-3px);box-shadow:0 15px 34px #061a3515}.gapMetric.red{border-top-color:#d53434}.gapMetric.amber{border-top-color:#dc8c00}.gapMetric.green{border-top-color:#09935d}.gapMetric strong,.gapMetric span,.gapMetric small{display:block}.gapMetric strong{font-size:34px}.gapMetric span{margin:5px 0;font-weight:900}.gapMetric small{color:#73869b}.gapMetric b{position:absolute;right:18px;top:18px;color:#1761e8}.gapPanel{overflow:hidden;border:1px solid #d7e2ed;border-radius:18px;background:#fff;box-shadow:0 12px 32px #061a350a}.gapPanelHead{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;padding:25px 28px;border-bottom:1px solid #e3eaf2;background:linear-gradient(115deg,#fff,#f4f8fd)}.gapPanelHead small{color:#1761e8;font-weight:950;letter-spacing:.1em}.gapPanelHead h2{margin:5px 0 3px}.gapPanelHead p{margin:0;color:#6d8096}.gapCount{padding:8px 11px;border-radius:999px;background:#e9f1ff;color:#1557c8;font-size:12px;font-weight:900}.gapList{display:grid}.gapRow{display:grid;grid-template-columns:minmax(300px,1.3fr) minmax(160px,.65fr) minmax(150px,.55fr) 145px;gap:18px;align-items:center;padding:20px 27px;border-top:1px solid #e8edf3}.gapRow:first-child{border-top:0}.gapRow:hover{background:#f8faff}.gapRef{display:block;color:#061a35;text-decoration:none;font-size:15px;font-weight:950}.gapTitle{margin:4px 0;color:#334b65;font-size:14px}.gapMeta{color:#75889c;font-size:12px}.gapStatus{display:inline-block;padding:7px 10px;border-radius:999px;background:#edf3ff;color:#1556c5;font-size:11px;font-weight:900}.gapStatus.green{background:#e8f8ef;color:#087047}.gapScore{font-size:22px;font-weight:950}.gapOpen{display:inline-flex;padding:10px 13px;border-radius:9px;background:#1761e8;color:#fff;text-decoration:none;font-size:12px;font-weight:900}.gapEmpty{padding:40px;text-align:center;color:#6c8096}.gapManagement{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-bottom:16px}.gapInsight{padding:24px;border:1px solid #d7e2ed;border-radius:18px;background:#fff}.gapInsight h3{margin:0 0 5px}.gapInsight p{margin:0 0 18px;color:#6b8097}.gapBreakdown{display:grid;grid-template-columns:1fr 1fr;gap:12px}.gapBreakdown div{padding:17px;border-radius:13px;background:#f3f7fc}.gapBreakdown strong,.gapBreakdown span{display:block}.gapBreakdown strong{font-size:28px}.gapBreakdown span{margin-top:5px;color:#667c94;font-size:13px}@media(max-width:1050px){.gapShell{grid-template-columns:78px 1fr}.gapSide{padding:24px 10px}.gapBrand{font-size:0;margin:0 0 26px;text-align:center}.gapBrand:first-letter{font-size:24px}.gapCaption,.gapSideNote,.gapSubNav{display:none}.gapSideLink{justify-content:center;font-size:0}.gapMetrics{grid-template-columns:repeat(2,1fr)}.gapRow{grid-template-columns:1fr 1fr}.gapRow>div:nth-child(3){display:none}}@media(max-width:700px){.gapShell{display:block}.gapSide{position:static;height:auto;padding:16px 20px}.gapBrand{font-size:21px;text-align:left;margin:0}.gapBrand:first-letter{font-size:inherit}.gapNav,.gapCaption,.gapSideNote{display:none}.gapWork{padding:20px 14px 60px}.gapTop .gapButton{display:none}.gapHero{grid-template-columns:1fr;padding:25px 22px}.gapMetrics,.gapManagement{grid-template-columns:1fr 1fr}.gapRow{grid-template-columns:1fr}}
    .gapControls{display:flex;gap:6px;margin-top:7px}.gapControls form{margin:0}.gapUtility{padding:6px 8px;border:1px solid #cbd8e6;border-radius:7px;background:#fff;color:#526a83;font-size:10px;font-weight:850;cursor:pointer}.gapUtility:hover{background:#edf3fa}.gapUtility.delete{border-color:#f2b8b8;color:#b42318}.gapUtility.restore{border-color:#9ed9bb;color:#087047}.gapNotice{margin:0 0 16px;padding:13px 16px;border-radius:10px;background:#e8f8ef;color:#087047;font-weight:850}.gapNotice.error{background:#ffeded;color:#a52222}
  `}</style><div className="gapShell">
    <aside className="gapSide"><Link href="/portal" className="gapBrand">RPG <span>Excellence</span></Link><div className="gapCaption">Assurance workspace</div><nav className="gapNav"><SideLink href="/portal">Dashboard</SideLink><SideLink href="/portal/history" active>Assessments</SideLink><div className="gapSubNav"><SubLink href="/portal/history" active={activeView === "register"}>Gap Analysis Register</SubLink><SubLink href="/portal/history?view=management-board" active={managementView}>Gap Analysis Board</SubLink><SubLink href="/portal/history?view=in-progress" active={activeView === "in-progress"}>In Progress</SubLink><SubLink href="/portal/history?view=completed" active={activeView === "completed"}>Completed</SubLink><SubLink href="/portal/history?view=archived" active={activeView === "archived"}>Archived</SubLink></div><SideLink href="/portal/internal-audits">Internal Audits</SideLink><SideLink href="/portal/internal-audit-actions">NC Register</SideLink><SideLink href="/portal/rca">CAPA-8D</SideLink><SideLink href="/portal/documents">Evidence</SideLink><SideLink href="/portal/reports">Reports</SideLink></nav><div className="gapSideNote"><strong>Controlled gap analysis</strong><small>Evidence-led readiness assessment across supported standards.</small></div></aside>
    <div className="gapWork"><header className="gapTop"><div><span>ASSESSMENT CONTROL CENTRE</span><h1>{viewTitle}</h1><p>{managementView ? "Readiness, progress and portfolio intelligence across every management-system assessment." : "Every draft and completed gap analysis in one controlled register."}</p></div>{!companyScope ? <Link href="/portal#new-assessment" className="gapButton">Start New Assessment →</Link> :
        allowsGapAssessment(level, "contribute") && <form action={createAssessment}>
          <input type="hidden" name="organization_id" value={organization.id}/>
          <label htmlFor="gap-standard">Standard</label>{" "}
          <select id="gap-standard" name="standard" required defaultValue="">
            <option value="" disabled>Select ISO standard</option>
            <option value="ISO 9001:2026">ISO 9001:2026</option>
            <option value="ISO 9001:2015/Amd 1:2024">ISO 9001:2015/Amd 1:2024</option>
            <option value="ISO 14001:2026">ISO 14001:2026</option>
            <option value="ISO 45001:2018">ISO 45001:2018</option>
            <option value="ISO/IEC 27001:2022">ISO/IEC 27001:2022</option>
            <option value="ISO/IEC 17024:2026">ISO/IEC 17024:2026</option>
            <option value="ISO/IEC 17025:2017">ISO/IEC 17025:2017</option>
            <option value="ISO 22301:2019">ISO 22301:2019</option>
          </select>{" "}
          <button className="gapButton" type="submit">Start New Assessment →</button>
        </form>}</header>
      {query?.saved ? <div className="gapNotice">{query.saved}</div> : null}{query?.error ? <div className="gapNotice error">{query.error}</div> : null}
      <section className="gapHero"><div><small>{managementView ? "LIVE READINESS INTELLIGENCE" : "LIVE CONTROLLED REGISTER"}</small><h2>{managementView ? "Know where readiness is strengthening—and where it is exposed" : "Turn requirements into evidence-led readiness"}</h2><p>{managementView ? "Compare standards, completion and maturity to focus resources on the gaps that matter most." : "A gap analysis is more than a checklist. Connect each requirement to objective evidence, expose material weakness and convert the result into a prioritised improvement plan."}</p></div><div className="gapHeroCount"><strong>{rows.length} controlled assessments</strong><span>{activeRows.length} in progress · {completedRows.length} completed · {standards.length} standards represented</span></div></section>
      {managementView ? <><section className="gapMetrics"><Metric value={`${averageScore}%`} title="Average readiness" detail="Across scored assessments" tone="blue" href="#portfolio"/><Metric value={activeRows.length} title="In progress" detail="Assessment work active" tone="amber" href="/portal/history?view=in-progress"/><Metric value={completedRows.length} title="Completed" detail="Reports available" tone="green" href="/portal/history?view=completed"/><Metric value={`${completionRate}%`} title="Completion rate" detail="Completed / total" tone="green" href="#portfolio"/></section><section className="gapManagement"><div className="gapInsight"><h3>Readiness distribution</h3><p>Scored assessments by current maturity band.</p><div className="gapBreakdown"><div><strong>{scoreBands.ready}</strong><span>Ready / 80%+</span></div><div><strong>{scoreBands.controlled}</strong><span>Controlled / 60–79%</span></div><div><strong>{scoreBands.developing}</strong><span>Developing / 40–59%</span></div><div><strong>{scoreBands.initial}</strong><span>Initial / below 40%</span></div></div></div><div className="gapInsight"><h3>Portfolio coverage</h3><p>Assessments represented by standard or framework.</p><div className="gapBreakdown">{standards.slice(0,4).map((standard) => <div key={standard}><strong>{rows.filter(({ assessment }) => assessment.standard === standard).length}</strong><span>{standardName(standard)}</span></div>)}</div></div></section></> : <section className="gapMetrics"><Metric value={rows.length} title="All assessments" detail="Permanent controlled register" tone="blue" href="/portal/history"/><Metric value={activeRows.length} title="In progress" detail="Evidence or scoring incomplete" tone="amber" href="/portal/history?view=in-progress"/><Metric value={completedRows.length} title="Completed" detail="Executive report available" tone="green" href="/portal/history?view=completed"/><Metric value={`${averageScore}%`} title="Average readiness" detail="Across scored assessments" tone="blue" href="/portal/history?view=management-board"/></section>}
      <section className="gapPanel" id="portfolio"><div className="gapPanelHead"><div><small>01 · COMPLETE ASSESSMENT PORTFOLIO</small><h2>{viewTitle}</h2><p>Active, completed and archived assessments remain controlled and traceable.</p></div><span className="gapCount">{visibleRows.length} assessments</span></div>{visibleRows.length ? <div className="gapList">{visibleRows.map(({ assessment, score }) => { const completed = assessment.status === "completed"; const archived = Boolean(assessment.archived_at); const href = completed ? `/portal/assessments/${assessment.id}/summary` : `/portal/assessments/${assessment.id}`; return <article className="gapRow" key={assessment.id}><div><Link className="gapRef" href={href}>{standardName(assessment.standard)}</Link><div className="gapTitle">{organisationMap.get(assessment.organization_id) || "Organisation"}</div><div className="gapMeta">Created {formatDate(assessment.created_at)}{archived ? ` · Archived ${formatDate(assessment.archived_at)}` : ""}</div></div><div><span className={completed ? "gapStatus green" : "gapStatus"}>{archived ? "Archived" : completed ? "Completed" : label(assessment.status)}</span><div className="gapMeta" style={{marginTop:7}}>{archived ? "Retained record" : completed ? "Report available" : "Assessment active"}</div></div><div><div className="gapScore">{score === null ? "—" : `${score}%`}</div><div className="gapMeta">Readiness score</div></div><div>{!archived ? <Link className="gapOpen" href={href}>{completed ? "View report →" : "Continue →"}</Link> : null}{(!companyScope || allowsGapAssessment(level, "admin")) && <AssessmentRecordControls assessmentId={assessment.id} completed={completed} archived={archived}/>}</div></article>; })}</div> : <div className="gapEmpty">No assessments match this view.</div>}</section>
    </div>
  </div></main>;
}
