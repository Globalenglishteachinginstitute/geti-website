-- Schedule certificate document queue and explicit resend requests; register mismatches stay eligible for re-verification without sending unverified documents.
select cron.schedule('geti-certificate-documents-retry','10 seconds',$geti$select net.http_post(
 url:='https://syawyulrelrhjprnxdyn.supabase.co/functions/v1/geti-certificate-documents-mail',
 headers:=jsonb_build_object('Content-Type','application/json','x-geti-job-key',(select decrypted_secret from vault.decrypted_secrets where name='geti_daily_cron_token')),
 body:=jsonb_strip_nulls(jsonb_build_object('candidate_id',q.candidate_id,'resend_request_id',case when q.notification_type like 'CERTIFICATE_DOCUMENTS_RESEND:%' then split_part(q.notification_type,':',2) else null end)),
 timeout_milliseconds:=60000)
from (
 select candidate_id,notification_type from public.exam_email_notifications
 where (notification_type='CERTIFICATE_DOCUMENTS' or notification_type ~ '^CERTIFICATE_DOCUMENTS_RESEND:[a-f0-9-]{36}$') and sent_at is null and (attempts<12 or (status='PREPARING' and error='Official issuance pending'))
 and ((status='PREPARING' and updated_at<=now()-case when error='Official issuance pending' then interval '30 minutes' when error is null then interval '3 seconds' else interval '60 seconds' end)
 or (status='GENERATING' and updated_at<=now()-interval '3 minutes'))
 order by updated_at limit 4
) q;$geti$) as job_id;
