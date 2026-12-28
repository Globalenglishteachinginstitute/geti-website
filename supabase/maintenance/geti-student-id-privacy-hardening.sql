CREATE OR REPLACE FUNCTION public.verify_student_id(p_student_id text)
 RETURNS TABLE(student_id text, first_name text, last_name text, valid_until date, status text, card_data_url text, issued_at timestamp with time zone)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
 AS $function$
 SELECT c.student_id,c.first_name,c.last_name,c.valid_until,
 CASE WHEN c.status='REVOKED' THEN 'REVOKED' WHEN c.valid_until IS NOT NULL AND c.valid_until<CURRENT_DATE THEN 'EXPIRED' ELSE c.status END,
 NULL::text,c.issued_at FROM public.student_id_cards c
 WHERE c.student_id=p_student_id AND c.issued_at IS NOT NULL LIMIT 1;
 $function$;
 REVOKE EXECUTE ON FUNCTION public.verify_student_id(text) FROM PUBLIC;
 GRANT EXECUTE ON FUNCTION public.verify_student_id(text) TO anon,authenticated,service_role;
 REVOKE EXECUTE ON FUNCTION public.student_id_cards_guard() FROM PUBLIC,anon,authenticated;
 REVOKE EXECUTE ON FUNCTION public.lock_student_id_card(uuid) FROM PUBLIC,anon;
 GRANT EXECUTE ON FUNCTION public.lock_student_id_card(uuid) TO authenticated,service_role;
 REVOKE TRUNCATE, TRIGGER, REFERENCES ON ALL TABLES IN SCHEMA public FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE VIEW public.student_id_verification_public AS
SELECT student_id,first_name,last_name,valid_until,
CASE WHEN status='REVOKED' THEN 'REVOKED' WHEN valid_until IS NOT NULL AND valid_until<CURRENT_DATE THEN 'EXPIRED' ELSE status END AS verification_status,
NULL::text AS card_data_url,issued_at
FROM public.student_id_cards WHERE issued_at IS NOT NULL;
