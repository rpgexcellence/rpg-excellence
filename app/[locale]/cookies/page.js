import { notFound } from "next/navigation";
import PageShell from "../../../components/PageShell";
import LegalPolicyLayout from "../../../components/LegalPolicyLayout";
import { locales } from "../../../lib/i18n";

export const metadata = {
  title: "Cookie Policy | RPG Excellence",
  description:
    "Information about cookies and similar technologies used by RPG Excellence.",
  alternates: { canonical: "/en/cookies" },
};

export default async function Cookies({ params }) {
  const { locale } = await params;

  if (!locales.includes(locale)) {
    notFound();
  }

  const introduction = <>
          <p>
            This Cookie Policy explains how RPG Excellence uses cookies and
            similar technologies on our website and RPG Intelligence platform.
          </p>

          <p>
            It should be read together with our Privacy Notice, which explains
            how we process personal data more generally.
          </p>
  </>;
  const sections = [
    { id: "what-are-cookies", title: "What are cookies?", body: <>


          <p>
            Cookies are small text files that websites can store on your
            browser or device. They may be used to enable website
            functionality, maintain secure sessions, remember preferences,
            measure website performance or support other online services.
          </p>

          <p>
            Similar technologies may also store information on, or access
            information from, your device. These can include local storage,
            session storage, tracking pixels, scripts, tags and other
            storage or access technologies.
          </p>

          <p>
            UK rules do not apply only to traditional cookies. They can also
            apply to other technologies that store information on or access
            information from a user&apos;s device.
          </p>
    </> },
    { id: "who-uses-these-technologies", title: "Who uses these technologies?", body: <>


          <p>
            RPG Excellence and RPG Intelligence are operated by <strong>RPG EXCELLENCE LTD</strong>,
            registered in England and Wales under company number <strong>17564662</strong>.
            Registered office: 71-75 Shelton Street, Covent Garden, London, United Kingdom, WC2H 9JQ.
          </p>


          <p>
            RPG Excellence operates the RPG Excellence website and the RPG
            Intelligence platform.
          </p>

          <p>
            We may use our own technologies and, where necessary, technologies
            provided by carefully selected service providers.
          </p>

          <p>
            Questions about cookies, privacy or your preferences can be sent
            to:
          </p>

          <p>
            <strong>RPG EXCELLENCE LTD</strong>
            <br />
            Privacy contact:{" "}
            <a href="mailto:info@rpgexcellence.com">
              info@rpgexcellence.com
            </a>
          </p>
    </> },
    { id: "categories-of-cookies-and-similar-technologies", title: "Categories of cookies and similar technologies", body: <>
          <h3>Strictly necessary</h3>
          <p>Essential storage supports secure sign-in, authentication sessions, account protection, requested functionality and remembering your cookie choices. Blocking it may prevent the platform from working.</p>
          <h3>Optional analytics</h3>
          <p>We use Google Analytics to understand visits to selected public information pages and improve the website. It can process browser and device information, page visits and online identifiers. It is not required to use RPG Intelligence and is activated only after you choose Accept analytics.</p>
          <p>We configure the tag to avoid advertising personalisation and Google signals. Our own page-view events exclude query strings, fragments and referrers. Optional website analytics are not loaded on account, authentication or customer workspace routes.</p>
          <p>Microsoft Clarity (session replay and interaction measurement) has been paused pending verification of its data collection, masking and consent controls. It is not part of the analytics choice currently offered.</p>
          <h3>Advertising and marketing</h3>
          <p>We do not activate separate advertising or marketing tags through this consent control. A new non-essential purpose or provider must be assessed and communicated before activation.</p>
    </> },
    { id: "consent-and-legal-exceptions", title: "Consent and essential storage", body: <>
          <p>We use essential storage where needed to provide the service you request, maintain security or remember your privacy choice. We rely on consent for optional Google Analytics, rather than treating it as strictly necessary.</p>
          <p>Declining analytics does not affect core access to RPG Excellence or RPG Intelligence. Your choice is not linked to your account and applies to the browser in which you make it.</p>
    </> },
    { id: "cookie-consent-controls", title: "Cookie consent controls", body: <>
          <p>Choose <strong>Essential only</strong> to decline optional analytics, or <strong>Accept analytics</strong> to allow Google Analytics on the selected public pages. Both choices are available in the banner. There is no pre-selected opt-in.</p>
          <p>Use Cookie settings or Manage cookie preferences to review or change the choice at any time. Essential storage for authentication or requested functionality remains available.</p>
    </> },
    { id: "remembering-your-cookie-choice", title: "Remembering your cookie choice", body: <>
          <p>Your browser stores your choice, the consent version and the date of the choice. The current preference is valid for 180 days. After that period, or if the consent information materially changes, we ask you again before enabling optional analytics. Clearing your browser storage also removes the preference.</p>
          <p>Choices made under an earlier banner are no longer sufficient for the current version. You may be asked to choose again.</p>
    </> },
    { id: "rpg-intelligence-authentication-and-security", title: "RPG Intelligence authentication and security", body: <>


          <p>
            RPG Intelligence may use storage or access technologies that are
            necessary to authenticate users, maintain secure sessions,
            protect accounts and prevent unauthorised access.
          </p>

          <p>
            These technologies are part of the security and operation of the
            authenticated service and may be required for the platform to
            function.
          </p>

          <p>
            Logging out, clearing browser storage or blocking necessary
            technologies may end an authenticated session or prevent parts of
            RPG Intelligence from working correctly.
          </p>
    </> },
    { id: "third-party-technologies", title: "Third-party technologies", body: <>
          <p>Google provides the optional analytics service. See <a href="https://policies.google.com/privacy">Google&apos;s privacy policy</a> and <a href="https://developers.google.com/analytics/devguides/collection/ga4/tag-options">Google Analytics cookie information</a>. We do not load this analytics tag until you consent.</p>
          <p>Microsoft Clarity is disabled in the current website release. Information about its previous technology is available in the <a href="https://learn.microsoft.com/en-us/clarity/setup-and-installation/cookie-list">Microsoft Clarity cookie list</a>.</p>
          <p>Supabase provides authentication; payment and other services can use technologies necessary for the service you request. When you move to another provider&apos;s website, its own privacy information and choices may apply.</p>
    </> },
    { id: "current-cookie-inventory", title: "Cookie and browser storage inventory", body: <>
          <p>The following list identifies technologies in the current RPG website implementation. Exact cookies can depend on your browser, sign-in state and the service you request.</p>
          <ul>
            <li><strong>rpg-cookie-consent</strong> (RPG Excellence, first-party local storage): records your versioned consent choice. Valid for 180 days; not used for tracking.</li>
            <li><strong>sb-…-auth-token</strong> (Supabase/RPG Excellence, first-party cookies, including chunked variants): secure authentication and session management. Session validity is controlled by authentication and token refresh settings. Required for account access.</li>
            <li><strong>audit_action_token</strong> (RPG Excellence, first-party cookie): enables authorised access through an audit-action link; configured for up to 14 days. Used only for this requested workflow.</li>
            <li><strong>_ga and _ga_…</strong> (Google Analytics, first-party cookies): distinguish visits and retain analytics session information. The tag is configured with a 180-day maximum cookie lifetime and no automatic expiry extension. Optional; requires consent.</li>
            <li><strong>_clck and _clsk</strong> (Microsoft Clarity, first-party cookies from the former implementation): session recognition and measurement. Clarity is paused and the website attempts to remove these legacy cookies.</li>
          </ul>
          <p>Other payment, security and embedded-service storage may arise in the relevant requested workflow. This list is reviewed as the platform changes; it is not a guarantee that every browser or third-party flow uses an identical set of cookies.</p>
    </> },
    { id: "how-long-cookies-remain", title: "How long cookies remain", body: <>
          <p>Some storage supports a session and some persists for a defined period. Our analytics consent and Google Analytics first-party cookie settings use a 180-day period. Actual session management, browser behaviour and third-party storage can differ. Data already received by a provider may be held for a separate period under its processing settings and applicable retention requirements.</p>
    </> },
    { id: "browser-controls", title: "Browser controls", body: <>


          <p>
            Most browsers allow users to view, block or delete cookies and
            other stored website data.
          </p>

          <p>
            Browser settings vary between providers, so you should consult
            your browser&apos;s help or privacy settings for instructions.
          </p>

          <p>
            Blocking strictly necessary cookies or browser storage may prevent
            some website or RPG Intelligence functionality from operating
            correctly.
          </p>
    </> },
    { id: "changing-or-withdrawing-consent", title: "Changing or withdrawing consent", body: <>
          <p>Select Cookie settings and then Essential only to withdraw analytics consent. The site disables the Google tag, attempts to remove first-party analytics cookies and reloads the current page if the tag has already loaded. Optional analytics remain off unless you later choose to enable them.</p>
          <p>Withdrawal does not affect the lawfulness of earlier processing. We treat withdrawal as a request to erase identifiable personal data collected on that consent, subject to the applicable legal requirements. A browser-only preference does not necessarily identify data previously received by a provider. For assistance in locating such data or with your preferences, contact <a href="mailto:info@rpgexcellence.com">info@rpgexcellence.com</a>. We will consider the request and notify relevant recipients where required. You can also delete remaining storage through your browser.</p>
    </> },
    { id: "personal-data-and-cookies", title: "Personal data and cookies", body: <>


          <p>
            Some cookies or similar technologies may involve the processing of
            personal data, such as IP addresses, online identifiers, account
            identifiers, device information or usage information.
          </p>

          <p>
            Where personal data is processed, our Privacy Notice also applies.
          </p>
    </> },
    { id: "changes-to-this-cookie-policy", title: "Changes to this Cookie Policy", body: <>


          <p>
            We may update this Cookie Policy to reflect changes in the
            technologies we use, changes to our services, legal developments
            or regulatory guidance.
          </p>

          <p>
            The latest version will be published on this page and the
            &quot;Last updated&quot; date will be revised where appropriate.
          </p>
    </> },
    { id: "contact-us", title: "Contact us", body: <>


          <p>
            Questions about this Cookie Policy or RPG Excellence cookie
            practices can be sent to:
          </p>

          <p>
            <strong>RPG EXCELLENCE LTD</strong>
            <br />
            Privacy contact:{" "}
            <a href="mailto:info@rpgexcellence.com">
              info@rpgexcellence.com
            </a>
          </p>
    </> },
  ];
  return (
    <PageShell locale={locale}>
      <LegalPolicyLayout locale={locale} type="cookies" title="Cookie Policy" updated="18 December 2026" updatedDateTime="2026-12-18" introduction={introduction} sections={sections} />
    </PageShell>
  );
}
