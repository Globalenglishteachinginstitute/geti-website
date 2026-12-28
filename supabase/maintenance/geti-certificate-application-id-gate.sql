-- Gate first assignment only; existing Certificate IDs are never removed.
create or replace function public.geti_require_completed_certificate_application()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if nullif(btrim(coalesce(new.certificate_id,'')), '') is null then
    return new;
  end if;
  if TG_OP = 'UPDATE' then
    if new.certificate_id is not distinct from old.certificate_id then return new; end if;
    if coalesce(old.certificate_id,'') ~* '^GETI-CERT[0-9]{5,12}$' then return new; end if;
  end if;
  if new.status is distinct from 'PASSED' or not exists (
    select 1 from public.geti_certificate_applications a
    where a.exam_result_id=new.id and a.user_id=new.user_id
      and a.status in ('SUBMITTED','APPROVED')
  ) then
    raise exception 'Complete TAKE MY CERTIFICATE before assigning a Certificate ID' using errcode='23514';
  end if;
  return new;
end;
$$;
revoke execute on function public.geti_require_completed_certificate_application() from public, anon, authenticated;
drop trigger if exists geti_require_completed_application_before_id on public.exam_results;
create trigger geti_require_completed_application_before_id
before insert or update of certificate_id on public.exam_results
for each row execute function public.geti_require_completed_certificate_application();
