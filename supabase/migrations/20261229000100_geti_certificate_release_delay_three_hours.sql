-- GETI: certificate release only three hours after the completed application.
alter table public.geti_certificate_applications add column if not exists submitted_at timestamptz;
update public.geti_certificate_applications set submitted_at=created_at where submitted_at is null;
alter table public.geti_certificate_applications alter column submitted_at set default now(), alter column submitted_at set not null;

create or replace function public.geti_stamp_certificate_submission()
returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
  if TG_OP='INSERT' then
    new.submitted_at=clock_timestamp();
  elsif old.status='CORRECTION_REQUESTED' and new.status='SUBMITTED' then
    new.submitted_at=clock_timestamp();
  else
    new.submitted_at=old.submitted_at;
  end if;
  return new;
end $$;
revoke execute on function public.geti_stamp_certificate_submission() from public,anon,authenticated;
create trigger geti_stamp_certificate_submission_trigger before insert or update on public.geti_certificate_applications for each row execute function public.geti_stamp_certificate_submission();

create or replace function public.geti_require_completed_certificate_application()
returns trigger language plpgsql set search_path=public,pg_temp as $$
declare nation text;
begin
  if nullif(btrim(coalesce(new.certificate_id,'')), '') is null then return new; end if;
  if TG_OP='UPDATE' then
    if new.certificate_id is not distinct from old.certificate_id then return new; end if;
    if coalesce(old.certificate_id,'') ~* '^GETI-CERT[0-9]{5,12}$' then return new; end if;
  end if;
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
end $$;
