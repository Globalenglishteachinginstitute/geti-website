-- Deploy geti-certificate-application-reminder before enabling the final cron job.
-- Existing GETI daily cron token stays in Vault. No secret is committed.
begin;
create table public.geti_certificate_reminder_delivery(
 recipient_email text primary key,
 attempt_id uuid not null,
 last_attempt_at timestamptz not null,
 last_sent_at timestamptz,
 state text not null check(state in ('SENDING','SENT','FAILED','SKIPPED')),
 error_code text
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

create function public.geti_claim_certificate_reminders(p_limit integer default 5)
returns table(recipient_email text,attempt_id uuid)
language sql security invoker set search_path='' as $$
 with candidates as (
   select p.recipient_email,min(p.passed_at) as first_passed
   from public.geti_pending_certificate_reminders p
   left join public.geti_certificate_reminder_delivery d on d.recipient_email=p.recipient_email
   where d.recipient_email is null or d.state='SKIPPED' or d.last_attempt_at <= now()-interval '24 hours'
   group by p.recipient_email
   order by min(p.passed_at),p.recipient_email
   limit greatest(0,least(coalesce(p_limit,5),10))
 )
 insert into public.geti_certificate_reminder_delivery as ledger(recipient_email,attempt_id,last_attempt_at,state,error_code)
 select c.recipient_email,gen_random_uuid(),now(),'SENDING',null from candidates c
 on conflict on constraint geti_certificate_reminder_delivery_pkey do update
 set attempt_id=excluded.attempt_id,last_attempt_at=excluded.last_attempt_at,state='SENDING',error_code=null
 where ledger.state='SKIPPED' or ledger.last_attempt_at <= now()-interval '24 hours'
 returning ledger.recipient_email,ledger.attempt_id;
$$;
revoke all on function public.geti_claim_certificate_reminders(integer) from public,anon,authenticated;
grant execute on function public.geti_claim_certificate_reminders(integer) to service_role;
commit;

select cron.schedule('geti-certificate-application-reminder','*/5 * * * *',$job$
 select net.http_post(url:='https://syawyulrelrhjprnxdyn.supabase.co/functions/v1/geti-certificate-application-reminder',
 headers:=jsonb_build_object('Content-Type','application/json','x-geti-job-key',(select decrypted_secret from vault.decrypted_secrets where name='geti_daily_cron_token' limit 1)),
 body:='{}'::jsonb,timeout_milliseconds:=60000);
$job$);
