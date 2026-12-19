# Exposition matrix — phase 1 pilot

The existing Expositions & Manuals register is retained. This change adds baseline-aware, per-clause review to its existing DMS revision evidence records. It adds no new database table or migration, changes no existing manual or approval, and does not alter the existing release trigger. The matrix is an evidence index, not a compliance decision.

## Sources and scope

| Profile | Regulatory baseline | Guidance |
|---|---|---|
| UK CAA MOE | UK 1321/2014 Oct 2026, 145.A.70(a)(1)–(17), (b), (c) | CAP2375 issue 04 (March 2026) |
| EASA MOE | EU 1321/2014 EASA Easy Access Rules Sep 2025, 145.A.70 | UG.CAO.00024-010 (foreign Part-145, 27 August 2025; applies from 22 February 2026) |
| UK CAA POE | UK 748/2012 Jun 2026, 21.A.143(a)(1)–(13), (b), (c) | CAP2967 issue 03 (March 2026) |
| EASA POE | EU 748/2012 Easy Access Rules Jul 2024, 21.A.143 | Applicable AMC/GM; Part-IS applicability from 16 October 2025 |

EASA foreign guidance has its own scope and does not apply indiscriminately to national-competent-authority approvals. EU Part-IS rows are explicit review prompts and must be reconciled to scope and applicable regulatory provisions; they are not UK Part-IS declarations. Requirements are original summaries; source currency and additional clauses, AMC/GM, bilateral supplements, and customer-specific requirements need independent review. POE section suggestions are descriptive, not a mandated chapter numbering system.

## Pilot acceptance

1. As a platform administrator and organisation owner, open Aerospace → Expositions & Manuals and choose a controlled MOE or POE with a file hash.
2. Select Record evidence, choose UK CAA or EASA, and open the clause assessment. Enter a manual section and DMS evidence for one mapped requirement, a gap rationale for another, and an eligible conditional scope rationale. Save.
3. Refresh, select the authority, choose Clause mapping, and verify persisted status, references, and counts. Export CSV and compare against the visible revision.
4. Switch to the other authority and confirm no cross-authority data is reused. Save a separate assessment only when intended; saving registers that authority in the existing release workflow.
5. Review a new DMS revision; old assessments must not be treated as current. Archived revisions remain view-only. A stale baseline requires reassessment. Check history and inspect the export.
6. Verify that a non-owner or non-pilot user cannot access the workspace or call the server action. The existing server-side owner, group and pilot checks are retained.
7. Confirm that existing release checks and regulatory monitoring remain intact. The matrix is not yet a DMS release gate; do not use percentage mapped as evidence of regulatory acceptance.

## Remaining phases

Chapter-level guidance coverage and controlled draft generation; effective-page generation from actual controlled pages; identity-bound and independently checked Accountable Manager/countersignature workflow; new authority approval/notification controls; independently approved release gate for applicable clauses; regulatory monitoring impact links with human approval; audit-ready inspection pack and end-to-end pilot testing.


### Studio release evidence (administrator pilot)

The customer validates each individual chapter against its own actual procedures, applicability and controlled objective evidence references. Editing chapter text/evidence or the manual identity clears the affected customer validations in the editor. A saved snapshot calculates completeness server-side; chapter validation is not independent verification. Existing snapshots have no validation until assessed. Approval scope can declare one authority or both; the database conservatively retains declared/registered authorities for the DMS series.

Link each applicable authority's latest fully validated snapshot to the DMS draft before internal DMS submission. Assign an independent verifier and approver through existing authenticated DMS review; obtain the Accountable Manager's real signed statement and applicable countersignature; the customer submits the manual externally. Record the submission reference/date, signature date, documented disposition/date, independent pre-audit evidence, detailed clause matrix and confirmation of the exact controlled operational file in Expositions & Manuals. The RPG PDF remains a marked working draft, including for external review; upload the actual regulator-approved or validly notified operational file to the DMS before review. No customer approval, electronic signature or external submission is simulated.

The DB trigger enforces evidence against linked or number/series-matched authored manuals when a new revision transitions to current. All declared/previously registered authorities must have their own latest linked validated snapshot and complete file-digest-bound review record. The initial issue cannot use the authorised-amendment route. Recalled/re-reviewed files require fresh review evidence. The same DMS document may have both UK CAA and EASA authoring profiles; if approval-specific files differ, manage separate controlled document numbers and verify each declared scope. The existing legacy release rule remains untouched; unregistered legacy documents that have never been linked/matched to the studio are not newly subject to this trigger. No change to permissions or pilot status.

This is a release evidence control, not a guarantee or certification of regulatory compliance; all source currency, detailed AMC/GM, Part-IS applicability, supplementary requirements and regulator conditions remain customer validation responsibilities. Actual role competence, signed statement and authority correspondence are externally evidenced, not asserted by the administrator. Existing DMS users must perform their own independent decisions; full multi-user UAT and independent regulatory review remain mandatory before commercial release.
