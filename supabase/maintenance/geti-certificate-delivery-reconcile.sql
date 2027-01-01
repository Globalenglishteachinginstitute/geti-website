select cron.schedule('geti-certificate-delivery-reconcile','*/15 * * * *',$geti$select net.http_post(
 url:='https://syawyulrelrhjprnxdyn.supabase.co/functions/v1/geti-certificate-delivery-reconcile',
 headers:=jsonb_build_object('Content-Type','application/json','x-geti-job-key',(select decrypted_secret from vault.decrypted_secrets where name='geti_daily_cron_token' limit 1)),
 body:='{}'::jsonb,timeout_milliseconds:=50000);$geti$) job_id;
