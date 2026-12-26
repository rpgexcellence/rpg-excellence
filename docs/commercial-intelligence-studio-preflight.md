# RPG Commercial Intelligence Studio — preliminary C-Test record

Date: 26 December 2026. Status: **development / simulation only; not accepted for live operation**.

## Scope and design
Studio at `/portal/marketing/intelligence`, reachable from the existing Commercial Hub. Twelve workspaces and eight specialist templates share a provider-neutral task contract. This is an original RPG implementation, not a clone of third-party software. Existing prospect, proposal, Outlook, publication and LinkedIn routes are preserved.

Account-scoped private state uses an additive Supabase table accessed through server-verified Commercial Hub identities and verified MFA. Each user's operating controls, review queue, run and recent event history are isolated. Saved updates use an optimistic revision check. There is no publish or send action in this Studio; reviewed means internal review only. Removing a reviewed item removes its content from the active queue; the recent operating event is retained, not a permanent compliance audit. The queue is limited to 200 drafts and history to 100 elements.

All specialist results are template-generated and prominently labelled simulation. There are no external AI requests; budgets are locked at zero. Real prospect metrics are aggregate counts and recorded opportunity value (not sales). Read-only provider statuses reuse existing connections. The publication probe remains available for catalogued publications. A separate read-only portfolio evidence route checks all-site Search Console and GA4 totals, tracked conversion events, live paid Checkout Sessions grouped by product and currency (including memberships, direct and guest publications, assessment and training), and paid invoices created in the reporting period. Invoice and checkout totals overlap and are not summed. Refunds, payment timing, fees, external KDP and off-platform sales are not reconciled. Missing evidence is not represented as zero. KDP is manual-only.

The new Platform & Membership and Products & Services workspaces expose aggregate registration, membership records with current versus expired entitlement status, trial and cancellation indicators, organisations, training and assessment/SoA records. Auth Admin pagination and subscription reads are bounded; raw account identity and subscription owner IDs are not returned to the browser. All access uses the existing two-account/MFA security gate. Counts include potentially internal/test records and are not paying-customer counts. Existing Outlook and LinkedIn stored authorisation is reported independently of preview environment configuration; no reconnection, token disclosure, test email or post.

A daily simulation endpoint is implemented at `/api/commercial-intelligence-daily`; accepts configured CRON_SECRET, requires server opt-in via RPG_COMMERCIAL_STUDIO_CRON_ENABLED and user opt-in, enforces account allowlist and verified TOTP enrolment, and respects pause and UK-date deduplication. No cron schedule is added to Vercel yet. Test the route and existing Vercel quota before enabling. No live AI provider key is needed or read; an actual provider integration and budget enforcement against real consumption remain future acceptance items.

## Preliminary checks
Run `node --test tests/commercial-intelligence.test.mjs`: 17 passing tests covering all eight specialists and twelve workspaces, simulation labels, zero spend, daily dedupe, pause, disabled agents, review/unsupported publish, register metrics, API authentication contract, malicious origin, revision conflict, body size, live mode rejection, catalogue allowlist, provider evidence states and scheduler authorization/opt-in.

The tests execute the injected API handler using an isolated adapter, not production credentials. Source syntax checks for the server modules passed. Full Next.js build, full regression suite, real RLS/privilege test, provider account validation, browser UX and verified MFA test are pending CI/staging. A live AI call is explicitly outside this release.

## Pre-release checklist (must pass before any API credit purchase)
1. Full repository CI passes (unit, integration, DB permission and Next build).
2. Confirm the intended Supabase project and apply only the additive migration. Verify the service role can select/insert/update, anon/authenticated cannot, RLS is enabled, and existing commercial rows are unchanged.
3. Deploy administrator-only preview or approved production release. Verify both authorised accounts with MFA and denial of unauthenticated/non-authorised/AAL1 sessions.
4. Run daily simulation, reload, confirm durable outputs, review and pause/resume. Check two-session revision conflict and account isolation.
5. From API & integrations, verify existing LinkedIn, Outlook, GA4, Search Console and Stripe states; run the publication evidence check with no external post, email or payment. Label unfurnished credentials, permissions and KDP data explicitly.
6. Validate responsive layout and existing prospect, pipeline, publication, LinkedIn and Outlook views unchanged. No real outbound communication.
7. Test scheduled route with cron guard disabled then controlled simulation, confirm no duplication and no paid requests. Configure schedule only after approval.
8. Deliver final pre-AI C-Test and request operational authorisation. Separately implement and verify actual provider, real token/cost accounting, hard budget and spend reservation, credential handling and controlled live validation. Never enable live AI merely by adding a secret.

No AI credits, subscriptions, advertisements or third-party paid tools are authorised or used in this change.

Portfolio expansion (26 Dec 2026): previous authenticated preview demonstrated one persisted run and eight simulation drafts at zero AI cost; do not discard this state. Retest on the expanded preview: membership/registration values, distinction of stored authorisation and environment configuration, portfolio-wide evidence availability, source limits, and unchanged publication-specific diagnostics. The new server adapters are read-only and require no database migration. No provider keys or approvals introduced.
