"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import SubscribeButton from "../../../components/SubscribeButton";
import { SCENARIO_PRODUCTS, SCENARIO_PURCHASE, scenarioProductPath } from "../../../lib/scenario-training.mjs";
import TrainingPurchaseButton from "../../../components/TrainingPurchaseButton";
import SingleAssessmentButton from "../../../components/SingleAssessmentButton";
import StandaloneSoaButton from "../../../components/StandaloneSoaButton";
import { BUSINESS_PLANS, USER_BANDS, TRAINING_COURSES, businessPrice, formatPrice, licenceEnquiryHref } from "../../../lib/pricing-options.mjs";
import "./pricing.css";

const routes = [["business", "Business licences", "For your organisation"], ["individual", "Individual access", "For practitioners & consultants"], ["training", "Training", "Buy a course, keep learning"], ["tools", "One-off tools", "No recurring subscription"]];
const individualPlans = [
 { id: "starter", name: "Starter", price: "£20.99", label: "START WITH THE ESSENTIALS", description: "For a small organisation starting a controlled assurance workspace.", features: ["One organisation workspace", "ISO gap assessments and business continuity planning", "Health & safety risk and action control", "Incident intake, triage and anonymous QR reporting", "Controlled evidence, reports and email support"] },
 { id: "professional", name: "Professional", price: "£59", label: "CONNECTED ASSURANCE", description: "For connected audit, assurance and improvement activity.", features: ["Everything in Starter", "Internal audits, CAPA–8D and effectiveness review", "Incident investigation and controlled closure", "Permit to Work and Management of Change", "Assets, workplace inspections and SoA workspace"] },
 { id: "consultant", name: "Consultant", price: "£159", label: "FOR CLIENT WORK", description: "For assurance professionals supporting client portfolios.", features: ["Everything in Professional", "Multi-client operating model", "Portfolio management boards", "Executive reporting", "Controlled API access and onboarding support"] },
];

const planCovers = {
 team: { image: "/pricing/record.webp", headline: "Start together. Stay in control.", detail: "ONE TEAM. SHARED RESPONSIBILITY." },
 business: { image: "/pricing/assess.webp", headline: "Connect your people. Follow the progress.", detail: "CLEAR OWNERS. CONNECTED WORK." },
 scale: { image: "/pricing/inspect.webp", headline: "Wider participation. Consistent assurance.", detail: "ONE APPROACH. ACROSS YOUR BUSINESS." },
 starter: { image: "/pricing/assess.webp", headline: "Start with the essentials.", detail: "ASSESS. RECORD. IMPROVE." },
 professional: { image: "/pricing/review.webp", headline: "Follow the evidence. Verify the outcome.", detail: "AUDIT. ACT. REVIEW." },
 consultant: { image: "/pricing/record.webp", headline: "Your expertise. A clearer client view.", detail: "PEOPLE. PORTFOLIOS. PROGRESS." },
 gap: { image: "/pricing/assess.webp", headline: "Know the gaps. Plan the next step.", detail: "ASSESSMENT WITH AN EVIDENCE TRAIL." },
 soa: { image: "/pricing/review.webp", headline: "Choose the controls. Keep the reasoning.", detail: "APPLICABILITY. OWNERSHIP. EVIDENCE." },
};
function PlanCover({ id, label }) {
 const cover = planCovers[id];
 return <div className={`plan-cover plan-cover-${id}`}><img src={cover.image} alt="" loading="lazy" decoding="async" width="800" height="450" /><div className="plan-cover-copy"><span>{label}</span><p>{cover.headline}</p><small>{cover.detail}</small></div></div>;
}

const practiceCourses = [
 { code: "elevate-leadership", label: "LEADERSHIP PRACTICE", headline: "Make the decision clear.", description: "Practise executive briefings, feedback and difficult conversations. Compare your first response with your revision.", image: "/pricing/record.webp" },
 { code: "internal-auditor-practice", label: "ASSURANCE ACADEMY", headline: "Follow the evidence under pressure.", description: "Handle a disputed finding, weigh new evidence and rehearse a clear closing statement.", image: "/pricing/review.webp" },
 { code: "workplace-hse-inspector", label: "ASSURANCE ACADEMY", headline: "Challenge unsafe conditions.", description: "Practise raising concerns with supervisors, escalating urgent hazards and following up on corrective actions.", image: "/pricing/inspect.webp" },
];

function ScenarioPurchaseButton({ course, className, children }) {
 return <TrainingPurchaseButton course={course} purchaseType={SCENARIO_PURCHASE} returnTo="/en/pricing?tab=training#scenario-practice" className={className}>{children}</TrainingPurchaseButton>;
}

function scenarioPrice(code) {
 return `£${SCENARIO_PRODUCTS[code].pence / 100}`;
}

function PilotEnquiry({ name, className, children }) {
 return <a className={className} href={`mailto:info@rpgexcellence.com?subject=${encodeURIComponent("Training enquiry - " + name)}`}>{children}</a>;
}

function ScenarioPractice({ ready, hasOwnerAccess }) {
 return (
  <section id="scenario-practice" aria-labelledby="scenario-practice-heading" style={{ marginBlock: "2rem" }}>
   <div className="panel-heading">
    <div>
     <h3 id="scenario-practice-heading">Scenario-based practice</h3>
     <p>Work through realistic situations, make decisions and reflect on how you would respond at work. {ready ? (hasOwnerAccess ? "Your RPG account includes all three programmes." : "One-off purchase with personal access through your RPG account.") : "Contact us to enquire about access."}</p>
    </div>
   </div>
   <div className="course-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 16rem), 1fr))" }}>
    {practiceCourses.map(course => (
     <article className="course-card" key={course.code}>
      <div className="course-cover photo-course" style={{ backgroundImage: `linear-gradient(0deg,rgba(10,32,53,.94),rgba(10,32,53,.38)),url('${course.image}')` }}>
       <span>{course.label}</span>
       <h4>{course.headline}</h4>
      </div>
      <div className="course-body">
       <h3>{SCENARIO_PRODUCTS[course.code].name}</h3>
       <p>{course.description}</p>
       {hasOwnerAccess ? <p>Included with your account</p> : <div className="course-price">{scenarioPrice(course.code)} <small>per learner · one-off</small></div>}
       {ready && hasOwnerAccess ? <a className="button primary full" href={scenarioProductPath(course.code)}>Open course →</a> : ready ? <ScenarioPurchaseButton course={course.code} className="button primary full">Buy course →</ScenarioPurchaseButton> : <PilotEnquiry name={SCENARIO_PRODUCTS[course.code].name} className="button primary full">Enquire about training →</PilotEnquiry>}
      </div>
     </article>
    ))}
   </div>
   {!hasOwnerAccess && <div className="enterprise-row">
    <div className="enterprise-symbol" aria-hidden="true">◎</div>
    <div>
     <h3>Both Assurance Academy pathways</h3>
     <p>{scenarioPrice("assurance-academy-bundle")} for one learner. Includes Internal Auditor Practice and Workplace HSE Inspector Practice.</p>
    </div>
    {ready ? <ScenarioPurchaseButton course="assurance-academy-bundle" className="button navy">Buy bundle →</ScenarioPurchaseButton> : <PilotEnquiry name="Assurance Academy bundle" className="button navy">Enquire about the bundle →</PilotEnquiry>}
   </div>}
   <p className="commercial-note">{!hasOwnerAccess && "Already purchased?"} <Link href="/portal/scenario-training">Open my scenario training</Link>. For help, email <a href="mailto:info@rpgexcellence.com">info@rpgexcellence.com</a>.</p>
  </section>
 );
}

export default function PricingExperience({ locale, initialTab = "business", scenarioTrainingReady = false, hasOwnerAccess = false }) {
 const [tab, setTab] = useState(initialTab);
 const [billing, setBilling] = useState("monthly");
 const [band, setBand] = useState("business");
 const posterRef = useRef(null);
 const tabsRef = useRef([]);
 function selectTab(next, scroll = false) {
  setTab(next);
  if (scroll) document.getElementById("subscriptions")?.scrollIntoView({ behavior: "smooth", block: "start" });
 }
 function EnquiryLink({ name, className = "button primary", children, userBand = band }) {
  return <Link className={className} href={licenceEnquiryHref(locale, name, billing, userBand)}>{children}</Link>;
 }
 function tabKeys(event, index) {
  let next;
  if (event.key === "ArrowRight") next = (index + 1) % routes.length;
  if (event.key === "ArrowLeft") next = (index + routes.length - 1) % routes.length;
  if (event.key === "Home") next = 0;
  if (event.key === "End") next = routes.length - 1;
  if (next !== undefined) { event.preventDefault(); setTab(routes[next][0]); tabsRef.current[next]?.focus(); }
 }
 return <main className="rpgPricing" id="top">
 <section className="hero wrap" id="platform" style={{maxWidth:1280}}>
 <style>{`
 .rpgPricing #platform{gap:clamp(24px,4vw,64px);padding-block:48px;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
 .rpgPricing #platform h1{font-size:clamp(34px,3.8vw,58px);margin:18px 0}
 .rpgPricing #platform h1 em{background:#ffd329;color:#102d50;border-radius:5px;padding:0 .12em}
 .rpgPricing #platform .hero-copy>p{max-width:100%;line-height:1.65;margin-bottom:22px}
 .rpgPricing #platform .hero-benefits{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:24px 0}
 .rpgPricing #platform .hero-benefits div{font-size:12px;font-weight:700;border-right:1px solid #dce4e8;padding-right:8px}
 .rpgPricing #platform .hero-benefits div:last-child{border:0}
 .rpgPricing #platform .hero-benefits svg{display:block;width:30px;height:30px;margin-bottom:8px;color:#126080}
 .rpgPricing #platform .hero-actions{gap:10px;flex-wrap:wrap}
 .rpgPricing #platform .hero-actions .button{gap:8px;font-size:13px}
 .rpgPricing #platform .hero-actions .primary{background:#ffd329;color:#102d50}
 .rpgPricing #platform .hero-actions .primary:hover{background:#efbf00}
 .rpgPricing #platform .hero-foot{margin-top:18px;flex-wrap:wrap;gap:10px}
 .rpgPricing #platform .hero-art{background:linear-gradient(145deg,#082c49,#092039);border-radius:24px;padding:28px;min-height:0;isolation:isolate}
 .rpgPricing #platform .hero-art:after{content:"";position:absolute;right:0;bottom:0;width:48%;height:36%;background:#ffd329;clip-path:polygon(100% 0,100% 100%,0 100%);z-index:-1}
 .rpgPricing #platform .art-title{margin:0;font-size:clamp(22px,2.2vw,30px);font-weight:800}
 .rpgPricing #platform .art-title b{color:#ffd329}
 .rpgPricing #platform .workflow-line{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:22px 0}
 .rpgPricing #platform .workflow-line>div{align-items:center;text-align:center}
 .rpgPricing #platform .node{background:#16577a;border:0;color:white;width:44px;height:44px;font-size:22px;margin-bottom:8px}
 .rpgPricing #platform .node.green{background:#b9e8d9;color:#102d50}
 .rpgPricing #platform .workflow-line small{font-size:11px;line-height:1.5}
 .rpgPricing #platform .hero-device{width:90%;margin:auto;background:#111d2a;border:2px solid #8394a3;border-radius:12px 12px 4px 4px;padding:9px;box-shadow:0 10px 25px #0005}
 .rpgPricing #platform .hero-screen{background:#eaf0f5;border-radius:4px;overflow:hidden}
 .rpgPricing #platform .hero-screen-head{background:#123c61;color:white;padding:8px 12px;font-weight:800;font-size:12px}
 .rpgPricing #platform .hero-screen-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:10px}
 .rpgPricing #platform .hero-screen-grid div{background:white;border-radius:4px;text-align:center;padding:10px 3px;font-size:10px;color:#102d50;font-weight:700}
 .rpgPricing #platform .hero-screen-grid svg{display:block;width:25px;height:25px;margin:0 auto 5px;color:#087f79}
 .rpgPricing #platform .hero-screen-grid small{display:block;font-size:9px;font-weight:400}
 .rpgPricing #platform .hero-device-base{height:12px;width:100%;margin:auto;background:linear-gradient(#e6edf3,#77899b);border-radius:2px 2px 50% 50%}
 @media(max-width:800px){.rpgPricing #platform{grid-template-columns:1fr;gap:28px;padding-block:32px}.rpgPricing #platform .hero-art{max-width:none}}
 @media(max-width:480px){.rpgPricing #platform .hero-benefits{grid-template-columns:repeat(2,minmax(0,1fr))}.rpgPricing #platform .hero-art{padding:18px}.rpgPricing #platform .hero-actions{align-items:stretch}.rpgPricing #platform .workflow-line strong{font-size:11px}.rpgPricing #platform .workflow-line small{font-size:10px}}
 `}</style>
 <div className="hero-copy"><div className="eyebrow">RPG INTELLIGENCE PLATFORM <span className="line" style={{background:"#ffd329"}} /></div><h1>One platform.<br />A licence that fits<br /><em>your team.</em></h1><p>Bring your quality, health, safety, environment, laboratory, certification and business continuity management into one connected workspace — with a flexible licence to suit your organisation.</p>
 <div className="hero-benefits">{[["Multi-standard","M3 7l9-5 9 5-9 5-9-5zm0 5l9 5 9-5M3 17l9 5 9-5"],["Role-based access","M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm8-8a4 4 0 0 1 0 8m5 10v-2a4 4 0 0 0-3-4"],["Audit & compliance support","M12 2l9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4zm-4 10l3 3 5-6"],["Scales with your business","M3 21V12h4v9m3 0V8h4v13m3 0V3h4v18"]].map(([label,d])=><div key={label}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>{label}</div>)}</div>
 <div className="hero-actions"><button type="button" className="button primary" onClick={()=>selectTab("business",true)}>Explore licence options ↓</button><button type="button" className="button secondary" onClick={()=>selectTab("individual",true)}>Explore 14-day free trial</button><button type="button" className="text-link" onClick={()=>selectTab("training",true)}>Find a training course →</button></div><div className="hero-foot"><span>✓ 14-day self-service trial</span><span>✓ Clear user allowances</span><span>✓ Onsite &amp; remote support</span></div></div>
 <div className="hero-art"><div className="art-title">Your licence in <b>3 simple steps</b></div><div className="workflow-line">{[["01","Choose your plan","Pick the right fit for your organisation"],["02","Set up your team","Add users and assign roles"],["✓","Get started","Put your plans into action"]].map(([n,t,d],i)=><div key={t}><span className={i===2?"node green":"node"}>{n}</span><strong>{t}</strong><small>{d}</small></div>)}</div>
 <div className="hero-device" role="img" aria-label="Illustrative RPG platform module overview"><div className="hero-screen"><div className="hero-screen-head">RPG Excellence</div><div className="hero-screen-grid">{[["Quality","ISO 9001","M4 12l5 5L20 6"],["Environment","ISO 14001","M3 21C3 7 12 3 21 3c0 12-6 17-15 15M3 21l12-12"],["H&S","ISO 45001","M3 17h18M5 17v-4a7 7 0 0 1 14 0v4M12 6v7"],["Laboratory","ISO 17025","M9 3h6m-5 0v7L4 20h16l-6-10V3M7 15h10"],["Certification","ISO 17024","M12 2a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm-4 13-2 7 6-3 6 3-2-7"],["Business Continuity","ISO 22301","M12 2l9 4v6c0 5-9 10-9 10S3 17 3 12V6zM8 12l3 3 5-6"]].map(([name,standard,d])=><div key={name}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>{name}<small>{standard}</small></div>)}</div></div></div><div className="hero-device-base" aria-hidden="true"/></div></section>
 <section className="access-section" id="subscriptions"><div className="wrap">
  <div className="section-intro"><div><div className="eyebrow">CHOOSE YOUR ROUTE</div><h2>What do you need to do?</h2></div><p>One clear choice for your organisation.<br />Separate access for your own development.</p></div>
  <div className="route-tabs" role="tablist" aria-label="Access type">{routes.map(([id,title,detail], index) => <button type="button" key={id} id={`tab-${id}`} role="tab" aria-selected={tab === id} aria-controls={`panel-${id}`} tabIndex={tab === id ? 0 : -1} ref={el => { tabsRef.current[index] = el; }} onKeyDown={event => tabKeys(event,index)} onClick={() => selectTab(id)}><span>0{index+1}</span>{title}<small>{detail}</small></button>)}</div>
  <section id="panel-business" role="tabpanel" aria-labelledby="tab-business" className="tab-panel" hidden={tab !== "business"}>
   <div className="panel-heading"><div><h3>Give your people a shared way to work.</h3><p>Business licences sized by named users, with the scope and onboarding confirmed in your quote.</p></div><span className="outline-tag">BUSINESS LICENCES · BY AGREEMENT</span></div>
   <div className="licence-controls"><div className="team-control"><label htmlFor="team-size">How many people need access?</label><select id="team-size" value={band} onChange={event => setBand(event.target.value)}>{USER_BANDS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></div><div className="billing-group"><span>Billing</span><div className="billing-toggle" aria-label="Billing frequency"><button type="button" className={billing === "monthly" ? "selected" : ""} aria-pressed={billing === "monthly"} onClick={() => setBilling("monthly")}>Monthly</button><button type="button" className={billing === "annual" ? "selected" : ""} aria-pressed={billing === "annual"} onClick={() => setBilling("annual")}>Annual</button></div></div></div>
   <div className="vat-notice"><strong>VAT registration in progress</strong><p>No VAT is currently added. Business licence prices below are the intended base prices. Future UK totals shown assume 20% VAT and apply only from the confirmed registration effective date, subject to the applicable tax treatment.</p></div>
   <p className="commercial-note">Business licences are arranged after we confirm your user numbers, modules and service requirements. Your quote sets out the total price, annual terms and onboarding scope. All signed-in roles count towards your named-user allowance. Published rates apply to new licence quotes; existing customers retain their agreed terms.</p>
   <div className="business-grid">{BUSINESS_PLANS.map(plan => { const price = businessPrice(plan,billing); return <article key={plan.id} className={`plan visual-plan ${band === plan.id ? "recommended" : ""}`}>{band === plan.id && <div className="recommend-label">YOUR SELECTED USER BAND</div>}<PlanCover id={plan.id} label={`RPG BUSINESS PLATFORM / ${plan.name.toUpperCase()}`} /><div className="plan-content"><div className="plan-top"><span className="plan-index">{plan.label}</span><h3>{plan.name}</h3><p>{plan.description}</p></div><div className="price"><strong>{formatPrice(price.monthlyEquivalentPence)}</strong><span>/ month{price.annual ? " equivalent" : ""}</span></div><div className="billing-detail">{price.annual ? `${formatPrice(price.billedPence)} billed annually` : "Billed monthly"}</div><div className="vat-line">Future UK total at 20% VAT: {formatPrice(price.futureVatInclusivePence)}/{price.annual ? "year" : "month"}</div><div className="seat-tag">Up to <strong>{plan.users} named users</strong></div><ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul><EnquiryLink name={`${plan.name} business licence`} userBand={plan.id} className={`button ${band === plan.id ? "primary" : "secondary"} full`}>Discuss {plan.name} licence <span>→</span></EnquiryLink></div></article>; })}</div>
   <aside className="support-note" aria-labelledby="business-support-heading"><h3 id="business-support-heading">Support and additional services</h3><p>Licence prices include standard software support. Engineering support, implementation, data migration, bespoke configuration, consultancy and training are quoted separately according to each customer’s requirements. The scope and charges are agreed before work begins.</p></aside>
   <div className={`enterprise-row ${band === "enterprise" ? "selected" : ""}`} id="enterprise"><div className="enterprise-symbol">→</div><div><span className="eyebrow">51+ USERS OR A MORE COMPLEX SETUP?</span><h3>Let’s scope the right licence.</h3><p>Discuss larger teams, multiple organisations, integrations and implementation support.</p></div><EnquiryLink name="Enterprise or multi-organisation licence" userBand="enterprise" className="button navy">Request a tailored quote →</EnquiryLink></div>
   <div className="licence-foot"><p><strong>What counts as a user?</strong> Everyone who signs in, including administrators, action owners, reviewers, document readers and acknowledgers. Public anonymous QR reporters do not need an account.</p><p><strong>Services are scoped separately.</strong> Migration, onsite consultancy and team training are quoted unless expressly included. Your agreement confirms storage, support and onboarding allowances.</p></div>
  </section>
  <section id="panel-individual" role="tabpanel" aria-labelledby="tab-individual" className="tab-panel" hidden={tab !== "individual"}><div className="panel-heading"><div><h3>Your own tools. A clear level of access.</h3><p>Existing self-service subscriptions. Current monthly customer totals are unchanged, with no VAT currently added. For a company-wide licence, discuss your requirements with RPG.</p></div><span className="outline-tag">SELF-SERVICE PLATFORM ACCESS</span></div><div className="business-grid">{individualPlans.map(plan => <article className="plan visual-plan" key={plan.id}><PlanCover id={plan.id} label={`RPG INDIVIDUAL ACCESS / ${plan.name.toUpperCase()}`} /><div className="plan-content"><div className="plan-top"><span className="plan-index">{plan.label}</span><h3>{plan.name}</h3><p>{plan.description}</p></div><div className="price"><strong>{plan.price}</strong><span>/ month</span></div><div className="seat-tag">14-day free trial · current subscription</div><ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul><div className="purchase-action"><SubscribeButton plan={plan.id}>Start 14-day free trial →</SubscribeButton></div></div></article>)}</div><p className="commercial-note">Subscription access remains subject to the plan, company permissions and independent approval rules. Individual training is purchased separately.</p></section>
  <section id="panel-training" role="tabpanel" aria-labelledby="tab-training" className="tab-panel" hidden={tab !== "training"}><div className="panel-heading"><div><h3>Practical learning. Your own pace.</h3><p>Pay once per course. Displayed prices are the current total payable; no VAT is currently added. Personal learner access, practical exercises, final assessment and a verifiable certificate.</p></div><span className="outline-tag">NO PLATFORM SUBSCRIPTION REQUIRED</span></div><div className="course-grid">{TRAINING_COURSES.map(course => <article className="course-card" key={course.product}><div className="course-cover photo-course" style={{backgroundImage:`linear-gradient(0deg,rgba(10,32,53,.94),rgba(10,32,53,.08)),url('${course.image}')`}}><span>RPG TRAINING ACADEMY / {course.label}</span><h4>{course.cover}</h4><small>LEARN. APPLY. IMPROVE.</small></div><div className="course-body"><h3>{course.title}</h3><p>{course.detail}</p><div className="course-price">{course.price} <small>per learner · one-off</small></div><TrainingPurchaseButton className="button primary full" course={course.product}>Buy course →</TrainingPurchaseButton><Link className="course-details" href={`/${locale}/${course.path}`}>Course details →</Link></div></article>)}</div>
  <ScenarioPractice ready={scenarioTrainingReady} hasOwnerAccess={hasOwnerAccess} />
  <div className="enterprise-row"><div className="enterprise-symbol">◎</div><div><span className="eyebrow">DEVELOPING A TEAM?</span><h3>Plan training around your people.</h3><p>Discuss learner numbers, course selection and delivery needs. Team pricing is quoted separately.</p></div><EnquiryLink name="Team training package" className="button navy">Discuss team training →</EnquiryLink></div></section>
  <section id="panel-tools" role="tabpanel" aria-labelledby="tab-tools" className="tab-panel" hidden={tab !== "tools"}><div className="panel-heading"><div><h3>One task. One purchase.</h3><p>Focused tools without a recurring subscription. Displayed prices are the current total payable; no VAT is currently added.</p></div><span className="outline-tag">ONE-OFF ACCESS</span></div><div className="tools-grid"><article className="plan visual-plan"><PlanCover id="gap" label="RPG ASSURANCE TOOLS / GAP ANALYSIS" /><div className="plan-content"><span className="plan-index">ASSESS YOUR POSITION</span><h3>Single ISO Gap Analysis</h3><div className="price"><strong>£129</strong><span>one-off</span></div><p>One organisation, one selected standard and a structured evidence trail.</p><ul><li>30 days to complete your assessment</li><li>90 days for assessment-linked corrective actions</li><li>Executive results and findings</li><li>Retained read-only record</li></ul><SingleAssessmentButton /></div></article><article className="plan visual-plan"><PlanCover id="soa" label="RPG ASSURANCE TOOLS / ISO/IEC 27001" /><div className="plan-content"><span className="plan-index">ISO/IEC 27001</span><h3>Statement of Applicability</h3><div className="price"><strong>£129</strong><span>one-off</span></div><p>Build a controlled SoA without purchasing the full gap assessment.</p><ul><li>All 93 Annex A controls</li><li>Applicability, implementation and evidence</li><li>Risk ownership and controlled PDF</li><li>30-day completion and retained read-only record</li></ul><StandaloneSoaButton /></div></article></div></section>
 </div></section>
 <section className="wrap photo-poster-section" id="posters"><div className="section-intro"><div><div className="eyebrow">HSE HUB IN PRACTICE</div><h2>Make assurance part<br />of everyday work.</h2></div><p>Practical tools. Clear responsibilities.<br />Capture, learn and improve at the point of work.</p></div><div className="photo-poster-grid">
<article className="photo-poster"><div className="poster-photo"><img loading="lazy" decoding="async" src="/pricing/record.webp" alt="Two engineering colleagues reviewing work on a tablet" /><span>01 / CONNECT YOUR TEAM</span></div><div className="photo-poster-copy"><div className="eyebrow">BUSINESS PLATFORM</div><h3>Clear owners.<br />Visible progress.</h3><p>Connect findings, actions and evidence so your team can follow work through to review.</p><button className="text-link" onClick={() => selectTab("business", true)}>Explore business licences →</button><div className="photo-brand">RPG EXCELLENCE <span>BUSINESS ASSURANCE</span></div></div></article>
<article className="photo-poster"><div className="poster-photo"><img loading="lazy" decoding="async" src="/pricing/review.webp" alt="Engineering colleagues discussing evidence and learning together" /><span>02 / BUILD PRACTICAL SKILLS</span></div><div className="photo-poster-copy"><div className="eyebrow">TRAINING ACADEMY</div><h3>Learn the method.<br />Apply it at work.</h3><p>Build confidence in risk assessment, internal auditing and root-cause investigation.</p><button className="text-link" onClick={() => selectTab("training", true)}>Explore individual training →</button><div className="photo-brand">RPG EXCELLENCE <span>TRAINING ACADEMY</span></div></div></article>
<article className="photo-poster existing-poster"><button className="poster-full" aria-label="Open HSE Hub Scan Check Report poster" onClick={() => posterRef.current?.showModal()}><img loading="lazy" decoding="async" src="/pricing/scan-check-report-poster.webp" alt="RPG Excellence HSE Hub poster: Scan. Check. Report. Safety information at the point of work." /></button><div className="existing-poster-note"><strong>Scan. Check. Report.</strong><span>HSE Hub poster · view full size →</span></div></article></div></section>
 <section className="learning-section wrap" id="learning"><div className="section-intro"><div><div className="eyebrow">RPG TRAINING ACADEMY</div><h2>Build competence.<br />Put it into practice.</h2></div><p>For your next assessment, audit or investigation.<br />Choose an individual course or talk to us about a team.</p></div><div className="learning-editorial"><div className="learning-poster learning-photo"><img loading="lazy" decoding="async" src="/pricing/review.webp" alt="Colleagues reviewing practical evidence in an engineering workplace" /><div className="learning-photo-copy"><div className="eyebrow">LEARN. APPLY. REVIEW.</div><h3>Good systems<br />need confident<br /><em>people.</em></h3><p>Practical courses for real assurance work.</p><div className="poster-brand">RPG EXCELLENCE <span>TRAINING ACADEMY</span></div></div></div><div className="course-list"><div className="course-row"><div><span>FOUNDATION</span><h3>Risk Assessment Training</h3><p>Practical scenarios, assessment and certificate.</p></div><strong>£19.99</strong></div><div className="course-row"><div><span>REFRESHER</span><h3>Risk Assessment Refresher</h3><p>Refresh risk evaluation, controls and review.</p></div><strong>£12.99</strong></div><div className="course-row"><div><span>REFRESHER</span><h3>Internal Auditor Refresher</h3><p>Evidence, findings and effectiveness checks.</p></div><strong>£19.99</strong></div><div className="course-row"><div><span>PRACTITIONER</span><h3>RCA &amp; Corrective Action</h3><p>180-minute RCA–8D course with workbook.</p></div><strong>£49.99</strong></div><button className="text-link course-view" id="browse-training" onClick={() => selectTab("training", true)}>Compare courses and learner access <span>→</span></button></div></div></section>
 <section className="roles-section"><div className="wrap roles-layout"><div><div className="eyebrow">ACCESS THAT MATCHES RESPONSIBILITY</div><h2>A licence gives access.<br />A role controls the work.</h2><p>Choose your user allowance, then assign permissions inside your company. Keep document control, review and approval responsibilities clear.</p></div><div className="role-stack"><article><span>01</span><div><h3>Company administrator</h3><p>Manage company setup, people and authorised access.</p></div></article><article><span>02</span><div><h3>Practitioner &amp; action owner</h3><p>Carry out assigned work and maintain supporting evidence.</p></div></article><article><span>03</span><div><h3>Reviewer &amp; approver</h3><p>Review evidence and make authorised decisions independently.</p></div></article></div></div></section>
 <section className="wrap faq-section"><div className="section-intro"><div><div className="eyebrow">A FEW PRACTICAL DETAILS</div><h2>Before you choose.</h2></div></div><div className="faq-grid">
  <details><summary>Are training courses included in a platform licence?</summary><p>Individual courses are purchased per learner. If you need several learners, ask for a team package with the courses and access period stated in the quote.</p></details>
  <details><summary>Can I add more users later?</summary><p>Discuss the larger user band before expanding your licence. Your quote confirms the change date, charges and named-user allowance.</p></details>
  <details><summary>Do anonymous QR reporters use a paid seat?</summary><p>Public anonymous reporters do not need an account to submit a concern through a published area QR code. Everyone signing in to the workspace counts towards a business licence’s named-user allowance.</p></details>
  <details><summary>What happens to my current subscription?</summary><p>Existing subscriptions and purchases continue under their current terms. Contact RPG if you want to discuss a business licence or a change in scope.</p></details>
  <details><summary>Is consultancy or implementation included?</summary><p>Onsite work, data migration, specialist consultancy and team training are separately scoped unless explicitly included in your quote.</p></details>
  <details><summary>How is VAT shown?</summary><p>VAT registration is in progress. No VAT is currently added. Business prices are intended base prices, with future UK totals illustrated at 20% VAT where applicable from the confirmed effective date. Individual, course and one-off prices are current customer totals. Any later change will be clearly displayed before purchase.</p></details>
 </div></section>
 <section className="wrap closing"><div><div className="eyebrow">START WITH THE WORK THAT MATTERS</div><h2>Tell us your team size.<br />We’ll help with the fit.</h2></div><EnquiryLink name="Licence recommendation" className="button white">Find my licence <span>→</span></EnquiryLink></section>
 <dialog className="poster-dialog" ref={posterRef} aria-labelledby="full-poster-title"><button type="button" className="dialog-close" aria-label="Close poster" onClick={() => posterRef.current?.close()}>×</button><h2 id="full-poster-title">Scan. Check. Report.</h2><img loading="lazy" decoding="async" src="/pricing/scan-check-report-poster.webp" alt="RPG Excellence HSE Hub Scan Check Report poster" /><button type="button" className="button primary" onClick={() => posterRef.current?.close()}>Back to pricing</button></dialog>
 </main>;
}
