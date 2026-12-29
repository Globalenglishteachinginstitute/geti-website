# GETI teaching ten-step examinations — staged, not deployed

Approved assessment structure: 200, 250, 300 and 420 hours, 10 progressive steps, 10 programme-specific subjects in each step, 15 four-option questions per subject, 150 questions per step and 1,500 per examination. Subject coefficients 1–10; 825 maximum weighted points per step and 8,250 overall. Final pass mark 90% (no change to the English Proficiency or Expert 60% rule). Step results and next step access are released 24 hours after submission; final result 24 hours after Step 10. Submitted steps cannot be repeated. A new attempt is available after FAILED; PASSED stays locked.

The staged programmes are: TEFL; TESOL; TEYL; TESL – Teaching English as a Second Language; TEAL – Teaching English as an Additional Language; TOEFL Preparation Teaching Certificate; Classroom Management Certificate; Teaching English to Adults Certificate; Early Childhood Education; Teaching Methodology; Educational Psychology; Applied Linguistics; Online Course Creation; Instructional Design; Learning Management Systems.

## Status and security

- The production deployment and database have not been modified.
- The server feature flag `GETI_TEACHING_10STEP_ENABLED` is off unless explicitly set to `true`. Do not enable it until validated production banks are present.
- Existing classic registrations and results are not migrated to a new exam. An authenticated candidate with an unfinished classic registration can return to that original flow. Existing local classic progress should be verified in staging.
- The authenticated endpoint generates deterministic candidate-specific option orders, stores answers server-side, locks submitted steps, and calculates the final result; the browser never receives answer indices.
- Server validates bank completeness before a new teaching attempt. Each programme needs 10 private question-set rows under its `teaching:<normalized programme>` kind (v1). Each row has precisely 150 unique questions, 15 for each configured subject and coefficient. There must be 1,500 distinct question IDs and stems across each programme bank. Initially all four hour variants use the same advanced programme bank, with candidate-specific ordering; review any desired tier-specific difficulty before going live.
- No synthetic or low-quality repeated questions have been inserted into the production database. A complete bank of 22,500 reviewed questions across 15 programme banks remains required. Academic reviewers must validate factual correctness, plausible distractors, stage difficulty, nonduplicative cases and subject coverage.
- No change to Google Sheets, issuance authority, existing certificate IDs, Malagasy approval, or certificate eligibility. The staged server PDF renderer recognises the new validated ten-step transcript markers. PDF and browser previews must be verified in a staging end-to-end test before activation.

## Required private bank structure

See `supabase/functions/geti-exam/teaching-config.ts` for exact program keys, subject names, coefficients and step titles. Each question-set row must contain `step` (1–10) and `questions` (array of 150 records with `id, subject, coefficient, question, options, correct`). `correct` is a zero-based option index. Do not commit the private question bank or answer keys to this repository. The authoring file should be reviewed and loaded via a secure administrator-controlled database process.

## Verification and rollout checklist

1. Run `node supabase/functions/geti-exam/teaching-test.ts` on Node 24+ (synthetic tests only); type-check with the current Deno runtime, and run thorough UI/API integration tests on a staging Supabase project.
2. Apply the migration to staging, before the edge deployment. Review RLS and role privileges (production tables currently have RLS enabled and no anon/authenticated SELECT permission).
3. Load the academically reviewed private banks. Confirm that every programme/step passes the server validator; reject duplicates, missing entries and malformed choices.
4. Deploy the staged `geti-exam` function including its new teaching config dependency and the document renderer in staging. Bump the JS asset cache-busting query parameter before production publishing.
5. Exercise a synthetic verified account in staging: direct hour selection, lower-hour dropdown upgrade, legacy resume, ten steps with correct timing, 90% threshold, blocked/duplicate attempts, PASSED and FAILED, retake, certificate application, Malagasy approval, document PDFs, email and Sheets. Never send production test emails or assign synthetic official IDs.
6. Only after all tests pass, deploy with the feature flag off, verify existing flows, then enable the flag once all private banks exist. Monitor errors and disable new teaching attempts if any problem appears. Existing advanced attempts can resume even when the feature flag is off.
