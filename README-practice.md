# GETI English Practice

Open /practice.html. Guests can use the built-in conversation exercises, quiz, challenges and local flashcards. The student tools menu links here through pwa-loader.js. The Collaboration dashboard links to /practice.html#admin. This page uses the GETI Collaboration Supabase project with a separate Practice session. Practice requires its own registration even for existing Collaboration members.

## Registration

Practice uses name, email as an unverified login identifier and password. The browser and registration function derive the same non-deliverable internal alias. Never rely on a Practice account as proof of email ownership. Email-based recovery is unavailable. The shared project retains Collaboration email verification. The partner enrollment trigger excludes Practice principals. Keep the exclusion in place while the registration endpoint exists.

The practice-auth.sql migration has been applied on the existing project. Deploy supabase/functions/geti-practice-register with JWT verification off for pre-login registration only. The function limits registration by IP and returns no tokens. Password sign-in uses Supabase Auth. The separate geti-practice call endpoint still requires JWT verification.

## Database

The three required migrations in this directory have already been applied on GETI Collaboration. On a new Supabase instance run practice.sql, media.sql and calls.sql in that order. Set the project URL and publishable key in practice.html. Configure email confirmation and allowed redirects. Use HTTPS for microphones and installation. Avoid storing private contact information in profiles and posts.

Practice administrators are separate from existing roles. After verifying the administrator's identity and practice profile, an authorized database owner can run the following with the verified UUID substituted.

    update public.ep_members set role='admin' where id='<verified auth user UUID>';

No practice administrator was granted automatically. Approve teachers in Administration. Schedule classes under Live Classes. Registration records interest only. A student can remove their practice profile under Settings. This preserves the Practice login. Removing a profile can leave private storage files. Schedule orphan cleanup before large-scale use.

## Audio and video calls

The practice client is enabled. The geti-practice Supabase Edge Function is deployed with JWT verification. Sign in and choose Settings → Check LiveKit to see whether the server reports configured credentials. The check verifies presence only. No key values are displayed. A missing session or failed request also makes services unavailable.

Open My Profile and opt in to visibility and incoming calls. The caller can select Audio call or Video call from a member profile or chat. Both users need GETI open and must allow media access. If LiveKit is unavailable, direct WebRTC offers one-to-one calls after consent. Direct calls may disclose network addresses to the peer, use Google STUN and may fail across restrictive networks without TURN. Signaling is restricted to participants. Offers and answers expire for retrieval after 100 seconds and are cleared on hangup or cleaned up on a subsequent offer. There is no call recording.

Group sessions require LiveKit. Configure LIVEKIT_URL (wss), LIVEKIT_API_KEY and LIVEKIT_API_SECRET in Supabase Edge Function secrets. Never place secrets in this repository. Set provider spending limits. LiveKit receives the participant ID and profile name. Guided solo practice remains available separately.

## Verification and limits

Database checks used three temporary auth.users records under the authenticated role with distinct JWT subject settings. Recipient read, unrelated-user exclusion and blocked-send denial passed. Transaction rolled back. JavaScript syntax and navigation rendering, challenge scoring and flashcard persistence passed in a Node harness with a minimal DOM. test.py is a Playwright smoke test to run from the repository root with Chromium installed. The local Chromium executable was unavailable. A second transaction checked private call offer and answer exchange with a third account blocked from reading the signaling data. No full browser account sessions, device tests, call tests, upload round trips, install or push tests were completed.

Before wider rollout use two independent browser sessions. Confirm sign-up and confirmation, make both profiles visible, search by level, exchange messages and files, check receipts, block and report, test class registration, sign out and verify offline solo access. Test iPhone Safari, Android Chrome and desktop. Review storage retention and scan uploads before opening untrusted files.

This is a first release. History and counters use up to 500 recent events and 200 profiles. Presence uses a heartbeat. Activity time is a local estimate. Profile visibility does not hide authored posts. Age confirmation is self-declared for adults. Notification bubbles work in-page only. Background push, full message editing and forwarding, typing indicators, community media, automatic translation, advanced moderation, private group invitations, attendance, full call controls and synced analytics remain unfinished.

## English Classes

The classes.sql and approvals.sql migrations are installed after gallery.sql. The geti-practice function checks bookings for lesson rooms and retains JWT verification. No AI is required. Open English Classes → Become a teacher to submit a request. Approved teachers should make their Practice profiles visible. Public listings show only visible teachers to signed-in members. The catalog initially filters by the student's level.

For the first approval, a trusted project owner can open Table Editor → ep_teacher_requests. Verify the applicant separately using the member UUID and ep_members record. Practice emails are not proof of identity. Change decision from pending to approved to grant teacher privileges. A student cannot set the decision. Alternatively a designated Practice administrator can use Administration → Teacher requests. Approval takes effect for the member on refresh. No administrator is assigned automatically.

A teacher opens Teacher studio → New class or uses a Lesson library template. Save a private or group draft, add materials, and publish. A student books a place in Explore and opens My classes → Open classroom. Booking shares the student's display name with the teacher. New board entries and discussions refresh approximately every 4.5 seconds. The classroom shows up to 250 recent items. Files support PDF, JPEG, PNG, WebP, MP3 and MP4 up to 10 MB each. Keep sensitive records and private contact details out of shared lessons. Download access is limited to the teacher and booked participants. Cancelling a class removes its database records but may leave inaccessible files in storage.

LiveKit must be configured for group calls. The live entry window starts ten minutes before class and ends at the scheduled finish. The board and shared resources remain usable outside this window. Direct one-to-one calls also use the standard Practice contact settings. SQL tests use temporary accounts with authenticated role switching and rollback. These tests do not verify real media streams.
