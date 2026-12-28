-- Public verification uses the exact-ID verify_student_id(text) RPC.
revoke select on public.student_id_verification_public from public, anon, authenticated;
