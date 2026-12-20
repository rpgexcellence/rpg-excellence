# RPG Exposition Authoring Studio — administrator pilot

## Scope and safeguards

The new workspace is linked from Aerospace → Expositions & Manuals. A platform administrator who is also the verified owner of the same DMS organisation may create UK CAA MOE, EASA MOE, UK CAA POE or EASA POE working drafts. Templates are original drafting scaffolds, not approved procedures. The four profiles are tied to the existing source-versioned exposition matrix. Chapter descriptions are paraphrased.

- UK MOE: CAA CAP2375 Issue 04, March 2026, top-level chapters.
- EASA MOE: UG.CAO.00024-010 for foreign Part-145 (including Part 3A / Part-IS). Bilateral supplements and applicability must be assessed separately.
- UK POE: CAA CAP2967 Issue 03, March 2026, top-level chapters and selected SMS subtopics.
- EASA POE: RPG suggested outline against EU 21.A.143 and applicable Part-IS. It is not a mandatory EASA numbering system.

Each saved snapshot is append-only and scoped to the authenticated organisation. Authority, kind, and baseline are fixed per draft. An expected snapshot version and unique primary key prevent lost concurrent writes. Non-pilot, non-owner and cross-tenant access remain denied. The table has RLS enabled, no direct anon/authenticated grants or policies (intentional: service-role-only), and the service role may select or insert only. Organisation lifecycle deletion follows the existing organisation foreign key; no customer-facing edit/delete workflow is provided. The application never trusts a tenant ID supplied by the browser. Only an accessible existing draft of the same manual kind, document number and revision can be linked. Historical links are retained as pointers but do not change the DMS. No sign-off, staff acknowledgement, authority registration, evidence-review gate or approval is generated from authoring.

Drafted chapter counts measure authored content only. Proposed N/A requires a reason on eligible chapters and is not an accepted applicability decision. New source versions require independent template migration/review; there is no automated regulatory update of saved content. The template covers top-level chapters and selected subtopics and is not an exhaustive AMC/GM requirements library.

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
