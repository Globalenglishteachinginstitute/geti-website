CREATE OR REPLACE FUNCTION public.geti_require_completed_certificate_application()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare nation text;
begin
  if nullif(btrim(coalesce(new.certificate_id,'')), '') is null then return new; end if;
  if TG_OP='UPDATE' then
    if new.certificate_id is not distinct from old.certificate_id then return new; end if;
    if coalesce(old.certificate_id,'') ~* '^GETI-CERT[0-9]{5,12}$' then return new; end if;
  end if;
  -- The administrative assessment is a separate server-created record.
  -- Keep the same three-hour waiting period and require explicit administrator verification.
  if current_user='service_role' and new.status='PASSED' and coalesce(new.certificate_id,'') ~* '^GETI-CERT[0-9]{5,12}$'
    and new.created_at + interval '3 hours' <= clock_timestamp() and exists (
    select 1 from public.exam_registrations m
    where m.candidate_id=new.candidate_id and m.deleted_at is null
      and m.status='COMPLETED'
      and m.metadata->>'source'='ADMIN_VERIFIED_ASSESSMENT'
      and m.metadata->>'verified'='true'
      and length(m.metadata->>'evidence_reference')>=3
      and lower(trim(m.email))=lower(trim(new.email))
      and m.full_name=new.name and m.exam_name=new.program and m.exam_hours=new.exam_hours
  ) then return new; end if;
  nation:=lower(coalesce(nullif(btrim(new.nationality),''),nullif(btrim(new.country),''),''));
  if new.status is distinct from 'PASSED' or not exists (
    select 1 from public.geti_certificate_applications a
    where a.exam_result_id=new.id and a.user_id=new.user_id
      and case when nation in ('malagasy','malgache','madagascar','madagasikara') or nation='' then a.status='APPROVED' else a.status in ('SUBMITTED','APPROVED') end
      and greatest(a.submitted_at, new.created_at) + interval '3 hours' <= clock_timestamp()
  ) then
    raise exception 'Complete TAKE MY CERTIFICATE, obtain required approval and wait at least 3 hours before assigning a Certificate ID' using errcode='23514';
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.geti_enqueue_exam_result_email()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  -- A verified administrative assessment uses the official documents queue rather than the student application reminder.
  IF exists (
    select 1 from public.exam_registrations m
    where m.candidate_id=new.candidate_id and m.deleted_at is null
      and m.status='COMPLETED'
      and m.metadata->>'source'='ADMIN_VERIFIED_ASSESSMENT'
      and m.metadata->>'verified'='true'
      and length(m.metadata->>'evidence_reference')>=3
      and lower(trim(m.email))=lower(trim(new.email))
      and m.full_name=new.name and m.exam_name=new.program and m.exam_hours=new.exam_hours
  ) THEN RETURN NEW; END IF;
  -- This queue is for notifications only: it never determines or modifies the grade.
  IF NEW.status = 'PASSED'
     AND NULLIF(btrim(COALESCE(NEW.email,'')),'') IS NOT NULL THEN
    IF TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status THEN
      INSERT INTO public.geti_exam_result_mail_queue (result_id,candidate_id,status)
      VALUES (NEW.id,NEW.candidate_id,'PASSED')
      ON CONFLICT (result_id) DO NOTHING;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;