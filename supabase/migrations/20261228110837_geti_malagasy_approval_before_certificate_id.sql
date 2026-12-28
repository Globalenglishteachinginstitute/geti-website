
create or replace function public.geti_require_completed_certificate_application()
returns trigger language plpgsql set search_path to public,pg_temp as $function$
declare
  nation text;
begin
  if nullif(btrim(coalesce(new.certificate_id,'')), '') is null then return new; end if;
  if TG_OP = 'UPDATE' then
    if new.certificate_id is not distinct from old.certificate_id then return new; end if;
    if coalesce(old.certificate_id,'') ~* '^GETI-CERT[0-9]{5,12}$' then return new; end if;
  end if;
  nation := lower(coalesce(nullif(btrim(new.nationality),''),nullif(btrim(new.country),''),''));
  if new.status is distinct from 'PASSED' or not exists (
    select 1 from public.geti_certificate_applications a
    where a.exam_result_id=new.id and a.user_id=new.user_id
      and case when nation in ('malagasy','malgache','madagascar','madagasikara') or nation='' then a.status='APPROVED' else a.status in ('SUBMITTED','APPROVED') end
  ) then
    raise exception 'Complete TAKE MY CERTIFICATE and obtain required admin approval before assigning a Certificate ID' using errcode='23514';
  end if;
  return new;
end;
$function$;

create or replace function public.geti_finalize_malagasy_approval(p_candidate_id text,p_certificate_id text)
returns text language plpgsql security invoker set search_path to public,pg_temp as $function$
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
  kind := btrim(regexp_replace(regexp_replace(regexp_replace(lower(coalesce(r.program,'')),'[0-9]{1,4}[[:space:]–—-]*(hours?|hrs?|h)\\y',' ','g'),'\\yexam(ination)?\\y',' ','g'),'[^a-z0-9]+',' ','g'));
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
$function$;
revoke all on function public.geti_finalize_malagasy_approval(text,text) from public,anon,authenticated;
grant execute on function public.geti_finalize_malagasy_approval(text,text) to service_role;

create or replace function public.geti_guard_pending_malagasy_identity()
returns trigger language plpgsql set search_path to public,pg_temp as $function$
declare old_nation text; new_nation text;
begin
  if old.status='PASSED' and not coalesce(old.certificate_id,'') ~* '^GETI-CERT[0-9]{5,12}$' then
    old_nation:=lower(coalesce(nullif(btrim(old.nationality),''),nullif(btrim(old.country),''),''));
    new_nation:=lower(coalesce(nullif(btrim(new.nationality),''),nullif(btrim(new.country),''),''));
    if old_nation in ('','malagasy','malgache','madagascar','madagasikara') and new_nation not in ('','malagasy','malgache','madagascar','madagasikara') then
      raise exception 'Nationality changes affecting pending approval must be reviewed by GETI' using errcode='23514';
    end if;
  end if;
  return new;
end;
$function$;
create trigger geti_guard_pending_malagasy_identity_trigger before update of nationality,country on public.exam_results for each row execute function public.geti_guard_pending_malagasy_identity();
revoke execute on function public.geti_guard_pending_malagasy_identity() from public,anon,authenticated;
