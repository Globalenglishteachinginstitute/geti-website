-- Deploy geti-certificate-application-reminder before enabling the final cron job.
-- Existing GETI daily cron token stays in Vault. No secret is committed.
begin;
create table public.geti_certificate_reminder_delivery(
 recipient_email text primary key,
 attempt_id uuid not null,
 last_attempt_at timestamptz not null,
 last_sent_at timestamptz,
 state text not null check(state in ('SENDING','SENT','FAILED','SKIPPED')),
 error_code text,
 attempt_count integer not null default 1,
 pending_latest_at timestamptz
);
alter table public.geti_certificate_reminder_delivery enable row level security;
revoke all on public.geti_certificate_reminder_delivery from public,anon,authenticated;
grant select,insert,update,delete on public.geti_certificate_reminder_delivery to service_role;

create view public.geti_pending_certificate_reminders with (security_invoker=true) as
 select r.id as result_id, lower(btrim(r.email)) as recipient_email,
 coalesce(nullif(btrim(r.name),''),'GETI Student') as recipient_name,
 coalesce(nullif(btrim(r.program),''),'GETI examination') as program,
 r.created_at as passed_at
 from public.exam_results r
 where upper(btrim(r.status))='PASSED'
 and r.user_id is not null
 and coalesce(btrim(r.certificate_id),'')=''
 and lower(btrim(r.email)) ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
 and r.created_at <= now()-interval '5 minutes'
 and not exists(select 1 from public.geti_certificate_applications a where a.exam_result_id=r.id and a.user_id=r.user_id)
 and not exists(select 1 from public.exam_blocked_emails b where lower(btrim(b.email))=lower(btrim(r.email)));
revoke all on public.geti_pending_certificate_reminders from public,anon,authenticated;
grant select on public.geti_pending_certificate_reminders to service_role;

CREATE OR REPLACE FUNCTION public.geti_claim_certificate_reminders(p_limit integer DEFAULT 5)
 RETURNS TABLE(recipient_email text, attempt_id uuid)
 LANGUAGE sql
 SET search_path TO ''
AS $function$
 with pending as (
  select p.recipient_email,min(p.passed_at) as first_passed,max(p.passed_at) as latest_passed
  from public.geti_pending_certificate_reminders p
  group by p.recipient_email
 ), candidates as (
   select p.recipient_email,p.first_passed,p.latest_passed from pending p
   left join public.geti_certificate_reminder_delivery d on d.recipient_email=p.recipient_email
   where d.recipient_email is null or (
     date_bin(interval '5 minutes',d.last_attempt_at,timestamptz '2000-01-01 00:00:00+00') < date_bin(interval '5 minutes',now(),timestamptz '2000-01-01 00:00:00+00') and d.last_attempt_at <= now()-interval '4 minutes 30 seconds'
     and (d.state='SENT' or d.attempt_count<3 or d.pending_latest_at is null or p.latest_passed>d.pending_latest_at)
   )
   order by p.first_passed,p.recipient_email
   limit greatest(0,least(coalesce(p_limit,5),10))
 )
 insert into public.geti_certificate_reminder_delivery as ledger(recipient_email,attempt_id,last_attempt_at,state,error_code,attempt_count,pending_latest_at)
 select c.recipient_email,gen_random_uuid(),now(),'SENDING',null,1,c.latest_passed from candidates c
 on conflict on constraint geti_certificate_reminder_delivery_pkey do update
 set attempt_id=excluded.attempt_id,last_attempt_at=excluded.last_attempt_at,state='SENDING',error_code=null,
 attempt_count=case when ledger.state='SENT' or ledger.pending_latest_at is null or excluded.pending_latest_at>ledger.pending_latest_at then 1 else ledger.attempt_count+1 end,
 pending_latest_at=greatest(ledger.pending_latest_at,excluded.pending_latest_at)
 where date_bin(interval '5 minutes',ledger.last_attempt_at,timestamptz '2000-01-01 00:00:00+00') < date_bin(interval '5 minutes',now(),timestamptz '2000-01-01 00:00:00+00') and ledger.last_attempt_at <= now()-interval '4 minutes 30 seconds'
 and (ledger.state='SENT' or ledger.attempt_count<3 or ledger.pending_latest_at is null or excluded.pending_latest_at>ledger.pending_latest_at)
 returning ledger.recipient_email,ledger.attempt_id;
$function$
;
REVOKE EXECUTE ON FUNCTION public.geti_claim_certificate_reminders(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.geti_claim_certificate_reminders(integer) TO service_role;
commit;

select cron.schedule('geti-certificate-application-reminder','*/5 * * * *',$job$
 select net.http_post(url:='https://syawyulrelrhjprnxdyn.supabase.co/functions/v1/geti-certificate-application-reminder',
 headers:=jsonb_build_object('Content-Type','application/json','x-geti-job-key',(select decrypted_secret from vault.decrypted_secrets where name='geti_daily_cron_token' limit 1)),
 body:='{}'::jsonb,timeout_milliseconds:=60000);
$job$);
