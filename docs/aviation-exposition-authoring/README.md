# RPG Exposition Authoring Studio — administrator pilot

## Scope and safeguards

The new workspace is linked from Aerospace → Expositions & Manuals. A platform administrator who is also the verified owner of the same DMS organisation may create UK CAA MOE, EASA MOE, UK CAA POE or EASA POE working drafts. Templates are original drafting scaffolds, not approved procedures. The four profiles are tied to the existing source-versioned exposition matrix. Chapter descriptions are paraphrased.

- UK MOE: CAA CAP2375 Issue 04, March 2026, top-level chapters.
- EASA MOE: UG.CAO.00024-010 for foreign Part-145 (including Part 3A / Part-IS). Bilateral supplements and applicability must be assessed separately.
- UK POE: CAA CAP2967 Issue 03, March 2026, top-level chapters and selected SMS subtopics.
- EASA POE: RPG suggested outline against EU 21.A.143 and applicable Part-IS. It is not a mandatory EASA numbering system.

Each saved snapshot is append-only and scoped to the authenticated organisation. Authority and kind are fixed per draft; a supported legacy template may be explicitly upgraded via a new working snapshot, with all validations cleared. An expected snapshot version and unique primary key prevent lost concurrent writes. Non-pilot, non-owner and cross-tenant access remain denied. The table has RLS enabled, no direct anon/authenticated grants or policies (intentional: service-role-only), and the service role may select or insert only. Organisation lifecycle deletion follows the existing organisation foreign key; no customer-facing edit/delete workflow is provided. The application never trusts a tenant ID supplied by the browser. Only an accessible existing draft of the same manual kind, document number and revision can be linked. Historical links are retained as pointers but do not change the DMS. No sign-off, staff acknowledgement, authority registration, evidence-review gate or approval is generated from authoring.

Drafted chapter counts measure authored content only. Proposed N/A requires a reason on eligible chapters and is not an accepted applicability decision. New source versions require independent template review and an explicit append-only upgrade; there is no automated regulatory update of saved content. The template covers top-level chapters and selected subtopics and is not an exhaustive AMC/GM requirements library.

## PDF / HTML

A saved snapshot can be exported to a PDF. The PDF layout plans all actual chapter pages, contents and the complete draft page register including front matter. Every page identifies the snapshot, issue/revision and date. The register only describes the generated **working draft** pages; it is not an effective-date approval or page-level approved revision history. PDF export now embeds subsets of the bundled DejaVu Sans regular/bold fonts (the license is included at public/fonts/exposition/LICENSE-DejaVu.txt), and supports tested Latin/extended Latin, Greek, Cyrillic and technical symbols. Font assets are fetched from the same RPG origin only, when generating a PDF. Unsupported glyphs and right-to-left/bidirectional layout are rejected explicitly rather than silently substituted; Unicode HTML export preserves source text (no controlled pagination). The generated page register is recalculated using the embedded font metrics; historical snapshot content is unchanged. A fresh PDF export is a draft rendition, not an approved operational file. Export does not upload or amend a DMS document.

## Acceptance steps

1. Open the workspace as a platform administrator and verified DMS organisation owner. Verify visibility of the new link and register.
2. Create a clearly marked UAT MOE and a UAT POE. Switch between both UK and EASA profiles before saving, confirming the distinct chapter topics and EASA information-security prompts.
3. Enter an original test chapter body and controlled cross-reference. Enter a change summary. Save and reopen. Confirm draft counts and exact persisted content.
4. Edit a second chapter and save another snapshot. Reopen the first snapshot and verify it is historical/read-only. Attempt a stale version save in an independent test to verify rejection.
5. Test proposed N/A on an eligible chapter with rationale. Test invalid N/A and DMS links. Confirm no approval/release outcomes are triggered.
6. Export the saved PDF and verify its actual page count equals its draft page register; inspect the contents and sampled chapter pages. Test Unicode HTML and escaped markup.
7. Confirm no direct authenticated or anonymous table access and no service-role update/delete. Keep pilot-only until independent regulatory review, signed/approved workflow and E2E acceptance.

## Outstanding

Independent regulatory review and remaining detailed subtopic mapping; authentic role-bound approval/signature and regulator disposition workflows; DMS publication of reviewed exports; automatic regulatory change impact proposals; inspection pack integration. No commercial release is implied.


## December 2026 v2 release candidate — F-02 / F-03
The customer records legal organisation name, principal place of business, business contact details (including fax or explicit N/A), reference status (existing certificate or pending initial application), evidence reference, controlled copy identifier, issue date and revision date. Drafts may be incomplete; the cover shows missing values. Customer identity validation requires all fields and chronology, and contributes to the server-derived completeness gate. Changing document identity or cover clears customer validations. The PDF includes identity metadata on the cover and controlled page header/footer; the page register distinguishes the customer-specified revision date from the snapshot timestamp. Existing legacy snapshot exports use their original template; explicitly upgrade the latest snapshot and save it before any new validation. The customer must not invent a certificate number for an initial application.

The four r2 matrices add six FTOM subparagraphs for each POE, independent monitoring subtopics, EASA Part-IS prompts, supplementary documentation checks and a required detailed scope/source review with objective evidence. N/A now needs both rationale and evidence. The matrix is **not exhaustive**; it requires an actual organisation-specific detailed checklist, applicable AMC/GM, official source version review, supporting document acceptance where applicable and a competent independent reviewer.

Primary sources reviewed 20 Dec 2026:
- [CAP2375 issue 04](https://www.caa.co.uk/data-and-publications/publications/documents/content/cap2375/) §1.4.2, §3.8.
- [CAP2967 issue 03](https://www.caa.co.uk/data-and-publications/publications/documents/content/cap2967/) §1.4.1, supporting documents and §0.2.
- [UG.CAO.00024-010](https://www.easa.europa.eu/en/downloads/48697/en), §1.7 and §3.8; foreign Part-145 guidance only.
- [UK 21.A.143](https://regulatorylibrary.caa.co.uk/748-2012/Content/Regs/02450_21A143_Exposition.htm) and [EU 21.A.143](https://www.easa.europa.eu/en/document-library/easy-access-rules/online-publications/easy-access-rules-initial-airworthiness-and?kw=307&page=0), including (a)(13)(i)-(vi).
- [EASA Part-IS Easy Access Rules, December 2025](https://www.easa.europa.eu/en/document-library/easy-access-rules/online-publications/easy-access-rules-information-security), subject to competent confirmation of currency and applicability.

No customer-access expansion, new database grant or change to operational release triggers. The server rejects incomplete identity and legacy templates when recording release evidence; before deployment production had zero fully validated authored snapshots, zero release gates and zero current links. Existing database gate continues to require exact DMS digest, validated linked latest snapshot, distinct review decisions and documented regulator disposition for all required authorities. Further isolated positive/negative DMS UAT, real role-separated user acceptance and competent independent regulatory review remain mandatory before commercial release.


## Simplified independent review
For a current Studio-linked MOE/POE draft, select one competent authorised independent reviewer in Document Control, or retain distinct verifier and approver roles if the organisation requires them. The combined reviewer confirms verification and internal approval with evidence and an independence declaration in one decision. The author or document owner may record an additional non-independent approval once all independent decisions are confirmed; neither can act as the independent reviewer. Customer validation, signed accountable manager evidence, exact-file authority disposition for every required authority, and controlled DMS release are unchanged. Both routes are available throughout the DMS.

### Controlled review PDF (distinct from working draft)
- The latest saved current-template snapshot must be linked to a matching DMS draft, have a validated structured cover including objective identity evidence, and have customer validation recorded for every chapter. The UI re-reads the latest snapshot and eligible DMS drafts immediately before export; stale, unlinked, historical and partially validated copies cannot be exported through this route.
- The controlled review PDF carries a persistent **CONTROLLED REVIEW COPY - VERIFY RELEASE STATUS** warning on every page, actual contents and a controlled page register. No independent approval, AM signature, regulatory acceptance or effective date is inferred or printed. Existing draft PDF and Unicode HTML exports retain their working-draft warnings, including historical snapshots.
- Upload the exact proposed revision to the linked DMS draft. Complete the detailed regulatory evidence matrix and independent review, obtain the required signed AM statement/countersignature where applicable, and submit the correct revision to the competent authority (each applicable authority for dual scope). A PDF export is not a finding of compliance, a signed undertaking or a submission. Where the authority requires a different format or signed content, use that compliant version and re-establish file-specific review and release evidence for the exact revised file. Record the actual approval or documented eligible amendment disposition; use operationally only once current in the DMS with all existing gates satisfied. The customer remains accountable throughout.

### Combined review across the document register
The combined independent verification and internal approval route is the default for new DMS documents and revisions; assign one or more independent reviewers. Authorised editors may add or remove approval assignments while in draft. The author or owner may be added as an additional approver, whose decision can only be recorded after all independent decisions are confirmed. All selected approvals are required for release; author-only approval cannot satisfy the independent gate. The document owner can instead assign separate verifier and approver roles where a contract, regulation or organisational procedure requires them. Existing assigned separate reviews and historical decisions are not converted. Each combined assignment requires an active authorised independent company person, the exact file digest, documented findings and competence/independence attestation. Return-for-changes is available; edits/recall invalidate prior decisions and the updated revision must be reviewed again. Only the authorised author/owner can release after approval. All additional aviation-specific evidence and authority-disposition release gates remain in force; a generic DMS internal approval is not regulatory acceptance.
