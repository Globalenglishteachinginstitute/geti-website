CREATE OR REPLACE FUNCTION public.geti_finalize_malagasy_approval(p_candidate_id text, p_certificate_id text)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  r public.exam_results%rowtype;
  nation text;
  kind text;
  minscore integer;
  cid text := upper(btrim(coalesce(p_certificate_id,'')));
begin
  if current_user <> 'service_role' then
    raise exception 'Service role required' using errcode='42501';
  end if;
  if cid !~ '^GETI-CERT[0-9]{5,12}$' then
    raise exception 'Invalid certificate identifier' using errcode='23514';
  end if;
  select * into strict r from public.exam_results where candidate_id=p_candidate_id for update;
  nation := lower(coalesce(nullif(btrim(r.nationality),''),nullif(btrim(r.country),''),''));
  kind := btrim(regexp_replace(regexp_replace(regexp_replace(lower(coalesce(r.program,'')),'[0-9]{1,4}[[:space:]–—-]*(hours?|hrs?|h)\y',' ','g'),'\yexam(ination)?\y',' ','g'),'[^a-z0-9]+',' ','g'));
  minscore := case when kind in ('expert','english proficiency') then 60 else 90 end;
  if nation not in ('malagasy','malgache','madagascar','madagasikara') or r.status<>'PASSED' or r.percentage is null or r.percentage<minscore or r.user_id is null then
    raise exception 'Eligible Malagasy PASSED result required' using errcode='23514';
  end if;
  if coalesce(r.certificate_id,'') ~* '^GETI-CERT[0-9]{5,12}$' then
    if upper(r.certificate_id)<>cid then raise exception 'Existing certificate ID differs' using errcode='23514'; end if;
    return upper(r.certificate_id);
  end if;
  update public.geti_certificate_applications set status='APPROVED',review_note=null,reviewed_at=now(),updated_at=now()
    where exam_result_id=r.id and user_id=r.user_id and status in ('SUBMITTED','APPROVED');
  if not found then raise exception 'Submitted certificate application required' using errcode='23514'; end if;
  update public.exam_results set certificate_id=cid where id=r.id;
  return cid;
end;
$function$
;
