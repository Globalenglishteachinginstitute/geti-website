-- Schedule the certificate document queue. The existing Vault token is used; no secrets in source.
select cron.schedule('geti-certificate-documents-retry','10 seconds',$geti$select net.http_post(
 url:='https://syawyulrelrhjprnxdyn.supabase.co/functions/v1/geti-certificate-documents-mail',
 headers:=jsonb_build_object('Content-Type','application/json','x-geti-job-key',(select decrypted_secret from vault.decrypted_secrets where name='geti_daily_cron_token')),
 body:=jsonb_build_object('candidate_id',q.candidate_id),
 timeout_milliseconds:=60000)
from (
 select candidate_id from public.exam_email_notifications
 where notification_type='CERTIFICATE_DOCUMENTS' and sent_at is null and attempts<12
 and ((status='PREPARING' and updated_at<=now()-case when error is null then interval '3 seconds' else interval '60 seconds' end)
 or (status='GENERATING' and updated_at<=now()-interval '3 minutes'))
 order by updated_at limit 4
) q;$geti$) as job_id;
