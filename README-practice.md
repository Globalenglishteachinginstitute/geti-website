# GETI English Practice

Open /practice.html. Guests can use the built-in conversation exercises, quiz, challenges and local flashcards. The student tools menu links here through pwa-loader.js. The Collaboration dashboard links to /practice.html#admin. This page uses the GETI Collaboration Supabase project and the default Supabase browser session. An existing page using a different session key may require another login.

## Database

The three migrations in this directory have already been applied on GETI Collaboration. On a new Supabase instance run practice.sql, quota.sql and media.sql in that order. Set the project URL and publishable key in practice.html. Configure email confirmation and allowed redirects. Use HTTPS for microphones and installation. Avoid storing private contact information in profiles and posts.

Practice administrators are separate from existing roles. After verifying the administrator's identity and practice profile, an authorized database owner can run the following with the verified UUID substituted.

    update public.ep_members set role='admin' where id='<verified auth user UUID>';

No practice administrator was granted automatically. Approve teachers in Administration. Schedule classes under Live Classes. Registration records interest only. A student can remove their practice profile under Settings. This preserves the shared login. Removing a profile can leave private storage files. Schedule orphan cleanup before large-scale use.

## Optional integrations disabled by owner

The Edge Function source under supabase/functions/geti-practice is inactive. No vendor credentials are included. Do not enable until separately authorized. After authorization, configure LIVEKIT_URL (wss), LIVEKIT_API_KEY, LIVEKIT_API_SECRET, OPENAI_API_KEY and optionally GETI_MODEL in Supabase secrets. Set vendor budgets and check TURN connectivity. Deploy with supabase functions deploy geti-practice with JWT verification enabled. Validate both integrations in staging before changing const enabled=false to true. Tutor prompts go to OpenAI. LiveKit receives participant identifiers and names. No call recording is implemented. The tutor has a 25 request daily quota per account. Calls require a visible recipient who opted in. Group rooms are public to practice members. Review provider terms and privacy notices before activation.

## Verification and limits

Database checks used three temporary auth.users records under the authenticated role with distinct JWT subject settings. Recipient read, unrelated-user exclusion and blocked-send denial passed. Transaction rolled back. JavaScript syntax and navigation rendering, challenge scoring and flashcard persistence passed in a Node harness with a minimal DOM. test.py is a Playwright smoke test to run from the repository root with Chromium installed. The local Chromium executable was unavailable. No full browser account sessions, device tests, call tests, AI requests, upload round trips, install or push tests were completed.

Before wider rollout use two independent browser sessions. Confirm sign-up and confirmation, make both profiles visible, search by level, exchange messages and files, check receipts, block and report, test class registration, sign out and verify offline solo access. Test iPhone Safari, Android Chrome and desktop. Review storage retention and scan uploads before opening untrusted files.

This is a first release. History and counters use up to 500 recent events and 200 profiles. Presence uses a heartbeat. Activity time is a local estimate. Profile visibility does not hide authored posts. Age confirmation is self-declared for adults. Notification bubbles work in-page only. Background push, full message editing and forwarding, typing indicators, community media, automatic translation, advanced moderation, private group invitations, attendance, full call controls and synced analytics remain unfinished.
