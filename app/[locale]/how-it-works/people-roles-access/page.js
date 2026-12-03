import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "../../../../components/PageShell";
import { locales } from "../../../../lib/i18n";
import {
  EmployeeWalkthrough,
  OnboardingStages,
  OrganisationExample,
} from "./PeopleJourney";
import "./people-access.css";

export const metadata = {
  title: "People, Roles & Access",
  description:
    "See how RPG Intelligence connects sites, reporting lines, professional authorisations and module permissions across the employee lifecycle.",
  alternates: { canonical: "/en/how-it-works/people-roles-access" },
};

export default async function PeopleRolesAccessPage({ params }) {
  const { locale } = await params;
  if (!locales.includes(locale)) notFound();

  return (
    <PageShell locale={locale}>
      <main className="peopleAccess">
        <section
          className="pra-hero"
          id="people"
          aria-labelledby="people-title"
        >
          <div className="pra-wrap">
            <div className="pra-hero-copy">
              <p className="pra-crumb">
                <Link href={`/${locale}/how-it-works`}>How it works</Link> /
                Security &amp; setup / People, Roles &amp; Access
              </p>
              <p className="pra-eyebrow">
                RPG Intelligence / Company governance
              </p>
              <h1 id="people-title">
                The right people. The right access. Clear accountability.
              </h1>
              <p className="pra-intro">
                Connect people to sites, departments and managers. Record who is
                authorised to act and control what each user can do across RPG
                Intelligence.
              </p>
              <div className="pra-actions">
                <a className="pra-btn" href="#journey">
                  Explore the onboarding journey ↓
                </a>
                <Link
                  className="pra-btn pra-outline"
                  href={`/${locale}/pricing?tab=individual#subscriptions`}
                >
                  Explore 14-day free trial
                </Link>
              </div>
            </div>
            <div className="pra-hero-media">
              <img
                src="/images/about/rpg-assurance-team-1280.png"
                alt="Colleagues reviewing work together in an office"
                fetchPriority="high"
              />
              <div className="pra-hero-card">
                <span>Company governance</span>
                <strong>People, Roles &amp; Access</strong>
                <span>Directory · Authorisations · Module access</span>
              </div>
            </div>
          </div>
        </section>
        <div className="pra-proof">
          <div className="pra-wrap">
            <span>
              <b aria-hidden="true">✓</b> Connected organisation
            </span>
            <span>
              <b aria-hidden="true">✓</b> Controlled permissions
            </span>
            <span>
              <b aria-hidden="true">✓</b> Secure onboarding
            </span>
            <span>
              <b aria-hidden="true">✓</b> Traceable access changes
            </span>
          </div>
        </div>
        <section id="journey" className="pra-wrap pra-block pra-jump">
          <p className="pra-eyebrow">Your onboarding journey</p>
          <h2>From organisation setup to operational readiness.</h2>
          <p className="pra-lede">
            Explore each stage to see how it works in RPG Intelligence.
          </p>
          <OnboardingStages />
        </section>
        <section className="pra-block pra-white">
          <div className="pra-wrap pra-split">
            <div>
              <p className="pra-eyebrow">Connected company structure</p>
              <h2>
                One organisation. Multiple locations. Clear responsibilities.
              </h2>
              <p className="pra-lede">
                Use the same people and organisational records to assign work
                across modules such as Internal Audit, Risk Management and
                Document Control, where supported.
              </p>
            </div>
            <OrganisationExample />
          </div>
        </section>
        <section id="walkthrough" className="pra-wrap pra-block pra-jump">
          <p className="pra-eyebrow">Interactive product walkthrough</p>
          <h2>Onboard a new Quality Engineer</h2>
          <p className="pra-lede">
            Follow Sarah Mitchell from her directory record to an invitation.
            The walkthrough uses fictional data.
          </p>
          <EmployeeWalkthrough />
        </section>
        <section className="pra-block pra-white">
          <div className="pra-wrap">
            <p className="pra-eyebrow">People and system users</p>
            <h2>Choose the account type that matches the job.</h2>
            <div className="pra-compare">
              <article className="pra-panel">
                <span className="pra-stamp">Directory record</span>
                <h3>Directory-only person</h3>
                <ul>
                  <li>Record a person without issuing a login.</li>
                  <li>Connect them to a site, department or manager.</li>
                  <li>
                    Reference them as a contact or responsible person where the
                    module supports it.
                  </li>
                </ul>
              </article>
              <article className="pra-panel">
                <span className="pra-stamp">Controlled login</span>
                <h3>Authorised system user</h3>
                <ul>
                  <li>Activate account access with an invitation.</li>
                  <li>Grant the module permissions needed for their work.</li>
                  <li>Review access changes and activation status.</li>
                </ul>
              </article>
            </div>
          </div>
        </section>
        <section className="pra-wrap pra-block">
          <p className="pra-eyebrow">Permissions and authorisations</p>
          <h2>
            Give each person access appropriate to their responsibilities.
          </h2>
          <p className="pra-lede">
            A job title describes the position. A professional authorisation
            records the authority to perform a function. A module permission
            controls what the person can do in the software.
          </p>
          <div
            className="pra-scrolltable"
            role="region"
            tabIndex={0}
            aria-label="Example permission matrix"
          >
            <table>
              <caption>
                Illustrative configuration. Actual permissions depend on company
                settings and module rules. People administration requires
                company ownership or an active company administrator
                authorisation and People &amp; Access Admin permission.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Module</th>
                  <th scope="col">Auditor</th>
                  <th scope="col">Manager</th>
                  <th scope="col">Employee</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Internal Audit</th>
                  <td>Contribute</td>
                  <td>Approve</td>
                  <td>View</td>
                </tr>
                <tr>
                  <th scope="row">Risk Assessment</th>
                  <td>View</td>
                  <td>Approve</td>
                  <td>View</td>
                </tr>
                <tr>
                  <th scope="row">Document Control</th>
                  <td>Review</td>
                  <td>Approve</td>
                  <td>View</td>
                </tr>
                <tr>
                  <th scope="row">CAPA &amp; 8D</th>
                  <td>Contribute</td>
                  <td>Approve</td>
                  <td>No access</td>
                </tr>
                <tr>
                  <th scope="row">ISMS</th>
                  <td>View</td>
                  <td>Review</td>
                  <td>No access</td>
                </tr>
                <tr>
                  <th scope="row">People &amp; Access</th>
                  <td>No access</td>
                  <td>Admin, if authorised</td>
                  <td>No access</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="pra-keys">
            <span>
              <b>View</b> · Read permitted records
            </span>
            <span>
              <b>Contribute</b> · Create and update
            </span>
            <span>
              <b>Review</b> · Review submissions
            </span>
            <span>
              <b>Approve</b> · Approve within assigned authority
            </span>
            <span>
              <b>Admin</b> · Manage authorised settings
            </span>
          </div>
        </section>
        <section className="pra-white pra-block">
          <div className="pra-wrap">
            <p className="pra-eyebrow">Continuous people governance</p>
            <h2>Review access as people join, move and leave.</h2>
            <div className="pra-lifecycle">
              <article className="pra-panel">
                <h3>Joiner</h3>
                <p>
                  Create the profile, assign responsibilities, configure access
                  and issue an invitation.
                </p>
              </article>
              <article className="pra-panel">
                <h3>Mover</h3>
                <p>
                  Update the position and reporting lines. Review authorisations
                  and access when responsibilities change.
                </p>
              </article>
              <article className="pra-panel">
                <h3>Leaver</h3>
                <p>
                  Suspend system access and revoke active invitations. Review
                  open responsibilities for reassignment.
                </p>
              </article>
            </div>
          </div>
        </section>
        <section className="pra-block pra-close-section">
          <div className="pra-wrap">
            <h2>Manage people and access across your organisation.</h2>
            <p className="pra-lede">
              Connect your workforce and keep responsibilities and permissions
              clear as your organisation grows.
            </p>
            <div className="pra-actions">
              <Link
                className="pra-btn"
                href={`/${locale}/pricing?tab=individual#subscriptions`}
              >
                Explore 14-day free trial →
              </Link>
              <Link
                className="pra-btn pra-outline"
                href={`/${locale}/pricing?tab=business#subscriptions`}
              >
                Explore business licences
              </Link>
            </div>
          </div>
        </section>
      </main>
    </PageShell>
  );
}
