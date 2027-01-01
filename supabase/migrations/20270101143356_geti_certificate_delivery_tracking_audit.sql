alter table public.exam_email_notifications add column if not exists provider_message_id text, add column if not exists delivery_status text, add column if not exists delivery_checked_at timestamptz, add column if not exists delivery_event_at timestamptz;
create or replace function geti_maintenance.certificate_delivery_audit()
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_session text:=auth.jwt()->>'session_id'; v_result jsonb;
begin
 if v_uid is null or v_session is null or not exists (
   select 1 from auth.users u join auth.sessions s on s.user_id=u.id
   where u.id=v_uid and pg_catalog.lower(u.email)='admin@getienglish.com'
     and u.email_confirmed_at is not null and u.deleted_at is null and (u.banned_until is null or u.banned_until<pg_catalog.now())
     and s.id::text=v_session and (s.not_after is null or s.not_after>pg_catalog.now())
 ) then raise exception 'Verified administrator session required' using errcode='42501'; end if;
 with names as (
   select pg_catalog.lower(pg_catalog.btrim(email)) email,count(distinct pg_catalog.regexp_replace(pg_catalog.lower(pg_catalog.btrim(name)),'[^[:alnum:]]','','g')) name_count
   from public.exam_results where status='PASSED' group by 1
 ), rows as (
   select r.candidate_id,r.certificate_id,r.name,r.email,r.program,r.created_at,
     coalesce(n.status,'NO_LOG') send_status,
     case when n.id is null then 'NO_LOG' when n.delivery_status is not null then n.delivery_status when n.status='SENT' then 'ACCEPTED_UNTRACKED' else n.status end delivery_status,
     n.sent_at,n.delivery_checked_at,n.error,coalesce(g.name_count,0) name_count,
     case when r.certificate_id is not null then
       (select count(distinct case when pg_catalog.split_part(o.name,'/',5) like 'certificate%' then 'official'
         when pg_catalog.split_part(o.name,'/',5) like 'transcript%' then 'transcript'
         when pg_catalog.split_part(o.name,'/',5) like 'recommendation%' then 'recommendation'
         when pg_catalog.split_part(o.name,'/',5) like 'premium%' then 'premium' end)
        from storage.objects o where o.bucket_id='geti-certificates'
         and pg_catalog.split_part(o.name,'/',3)=r.id::text
         and pg_catalog.split_part(o.name,'/',4)=r.certificate_id
         and o.metadata->>'mimetype'='application/pdf') else 0 end pdf_types
   from public.exam_results r
   left join names g on g.email=pg_catalog.lower(pg_catalog.btrim(r.email))
   left join lateral (select n.id,n.status,n.delivery_status,n.sent_at,n.delivery_checked_at,n.error
      from public.exam_email_notifications n where n.candidate_id=r.candidate_id
       and (n.notification_type='CERTIFICATE_DOCUMENTS' or n.notification_type like 'CERTIFICATE_DOCUMENTS_RESEND:%')
      order by n.created_at desc limit 1) n on true
   where r.status='PASSED'
 )
 select pg_catalog.jsonb_build_object('rows',coalesce(pg_catalog.jsonb_agg(pg_catalog.to_jsonb(rows) order by created_at desc),'[]'::jsonb)) into v_result from rows;
 return v_result;
end $$;
revoke all on function geti_maintenance.certificate_delivery_audit() from public,anon,authenticated;
grant execute on function geti_maintenance.certificate_delivery_audit() to authenticated;
create or replace function public.geti_admin_certificate_delivery_audit()
returns jsonb language sql security invoker set search_path='' as $$ select geti_maintenance.certificate_delivery_audit(); $$;
revoke all on function public.geti_admin_certificate_delivery_audit() from public,anon,authenticated;
grant execute on function public.geti_admin_certificate_delivery_audit() to authenticated;