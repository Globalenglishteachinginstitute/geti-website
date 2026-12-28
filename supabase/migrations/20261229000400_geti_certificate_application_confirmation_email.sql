-- Transactional confirmation email, once per successfully submitted application.
create or replace function public.geti_enqueue_certificate_application_receipt()
returns trigger language plpgsql set search_path=public,pg_temp as $$
declare r public.exam_results%rowtype; receipt_type text;
begin
 if new.status is distinct from 'SUBMITTED' then return new; end if;
 if TG_OP='UPDATE' then
   if old.status is distinct from 'CORRECTION_REQUESTED' or new.submitted_at is not distinct from old.submitted_at then return new; end if;
 end if;
 select * into r from public.exam_results
 where id=new.exam_result_id and user_id=new.user_id and status='PASSED';
 if not found or coalesce(r.certificate_id,'')~*'^GETI-CERT[0-9]{5,12}$'
    or nullif(btrim(coalesce(r.email,'')),'') is null
    or nullif(btrim(coalesce(r.name,'')),'') is null then return new; end if;
 receipt_type:='CERTIFICATE_APPLICATION_RECEIVED:'||new.id::text||':'||floor(extract(epoch from new.submitted_at)*1000)::bigint::text;
 insert into public.exam_email_notifications(candidate_id,email,recipient_name,program,percentage,notification_type,sender_email,subject,status,attempts)
 values(r.candidate_id,r.email,r.name,r.program,r.percentage,receipt_type,'certificate@getienglish.com','GETI | Certificate Application Under Verification','PENDING',0)
 on conflict(candidate_id,notification_type) do nothing;
 return new;
end $$;
revoke execute on function public.geti_enqueue_certificate_application_receipt() from public,anon,authenticated;
create trigger geti_enqueue_certificate_application_receipt_trigger
after insert or update of status on public.geti_certificate_applications
for each row execute function public.geti_enqueue_certificate_application_receipt();

-- Same existing private scheduler authorization; no secrets exported.
do $$
declare original_command text; receipt_command text;
begin
 select command into strict original_command from cron.job where jobname='geti-certificate-application-reminder';
 receipt_command:=replace(original_command,'/functions/v1/geti-certificate-application-reminder','/functions/v1/geti-certificate-application-received');
 if receipt_command=original_command or position('/functions/v1/geti-certificate-application-received' in receipt_command)=0 then
   raise exception 'Unable to configure application receipt job';
 end if;
 perform cron.schedule('geti-certificate-application-received-email','* * * * *',receipt_command);
end $$;