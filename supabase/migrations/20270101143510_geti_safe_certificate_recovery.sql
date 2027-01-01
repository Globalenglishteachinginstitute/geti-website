create or replace function geti_maintenance.queue_certificate_recovery(p_candidate_id text,p_expected_email text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_session text:=auth.jwt()->>'session_id'; r public.exam_results%rowtype; v_names bigint; v_rows bigint;
begin
 if v_uid is null or v_session is null or not exists (
   select 1 from auth.users u join auth.sessions s on s.user_id=u.id
   where u.id=v_uid and pg_catalog.lower(u.email)='admin@getienglish.com'
     and u.email_confirmed_at is not null and u.deleted_at is null and (u.banned_until is null or u.banned_until<pg_catalog.now())
     and s.id::text=v_session and (s.not_after is null or s.not_after>pg_catalog.now())
 ) then raise exception 'Verified administrator session required' using errcode='42501'; end if;
 if p_candidate_id is null or pg_catalog.length(p_candidate_id)>120 then raise exception 'Invalid candidate' using errcode='22023'; end if;
 select * into r from public.exam_results where candidate_id=p_candidate_id and status='PASSED' for update;
 if not found or r.certificate_id is null or r.certificate_id !~* '^GETI-CERT[0-9]{5,12}$' then raise exception 'Recorded official Certificate ID required' using errcode='22023'; end if;
 if pg_catalog.lower(pg_catalog.btrim(p_expected_email)) is distinct from pg_catalog.lower(pg_catalog.btrim(r.email)) or not exists (
   select 1 from auth.users u where u.id=r.user_id and u.email_confirmed_at is not null and u.deleted_at is null
    and pg_catalog.lower(pg_catalog.btrim(u.email))=pg_catalog.lower(pg_catalog.btrim(r.email))
 ) then raise exception 'Recipient review required: email must match the verified student account' using errcode='22023'; end if;
 select count(distinct pg_catalog.regexp_replace(pg_catalog.lower(pg_catalog.btrim(name)),'[^[:alnum:]]','','g')) into v_names
 from public.exam_results where status='PASSED' and pg_catalog.lower(pg_catalog.btrim(email))=pg_catalog.lower(pg_catalog.btrim(r.email));
 if v_names<>1 then raise exception 'Recipient review required: multiple student names use this address' using errcode='22023'; end if;
 if exists (select 1 from public.exam_email_notifications where candidate_id=r.candidate_id and (notification_type='CERTIFICATE_DOCUMENTS' or notification_type like 'CERTIFICATE_DOCUMENTS_RESEND:%')) then raise exception 'A document email already has a record. Review its status before any resend.' using errcode='22023'; end if;
 insert into public.exam_email_notifications(candidate_id,email,recipient_name,program,percentage,notification_type,sender_email,subject,status,attempts)
 values(r.candidate_id,r.email,r.name,r.program,r.percentage,'CERTIFICATE_DOCUMENTS','certificate@getienglish.com','GETI Official Documents - PASSED - '||r.program,'PREPARING',0)
 on conflict(candidate_id,notification_type) do nothing;
 get diagnostics v_rows=row_count;
 return pg_catalog.jsonb_build_object('queued',v_rows=1,'candidate_id',p_candidate_id);
end $$;
revoke all on function geti_maintenance.queue_certificate_recovery(text,text) from public,anon,authenticated;
grant execute on function geti_maintenance.queue_certificate_recovery(text,text) to authenticated;
create or replace function public.geti_admin_queue_certificate_recovery(p_candidate_id text,p_expected_email text)
returns jsonb language sql security invoker set search_path='' as $$ select geti_maintenance.queue_certificate_recovery(p_candidate_id,p_expected_email); $$;
revoke all on function public.geti_admin_queue_certificate_recovery(text,text) from public,anon,authenticated;
grant execute on function public.geti_admin_queue_certificate_recovery(text,text) to authenticated;