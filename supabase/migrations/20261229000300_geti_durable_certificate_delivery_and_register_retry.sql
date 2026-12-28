-- Durable, idempotent official-document delivery queue for newly issued IDs.
create or replace function public.geti_enqueue_issued_certificate_documents()
returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
  if new.status='PASSED' and new.user_id is not null
     and coalesce(new.certificate_id,'')~*'^GETI-CERT[0-9]{5,12}$'
     and nullif(btrim(coalesce(new.email,'')),'') is not null
     and nullif(btrim(coalesce(new.name,'')),'') is not null
     and new.percentage is not null then
    if TG_OP='INSERT' or old.certificate_id is distinct from new.certificate_id then
      insert into public.exam_email_notifications
      (candidate_id,email,recipient_name,program,percentage,notification_type,sender_email,subject,status,attempts)
      values(new.candidate_id,new.email,new.name,new.program,new.percentage,'CERTIFICATE_DOCUMENTS',
        'certificate@getienglish.com','GETI Official Documents - PASSED - '||coalesce(new.program,'GETI Examination'),'PREPARING',0)
      on conflict(candidate_id,notification_type) do nothing;
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.geti_enqueue_issued_certificate_documents() from public,anon,authenticated;
create trigger geti_enqueue_issued_certificate_documents_trigger after insert or update of certificate_id on public.exam_results
for each row execute function public.geti_enqueue_issued_certificate_documents();

-- Retry unresolved register checks with a 30-minute backoff, without exhausting the delivery budget.
do $$
declare j record; patched text;
begin
 select jobid,schedule,command into strict j from cron.job where jobname='geti-certificate-documents-retry';
 if position('30 minutes' in j.command)>0 and position('attempts<12 or' in j.command)>0 then return; end if;
 patched:=replace(j.command,'and attempts<12','and (attempts<12 or (status=''PREPARING'' and error=''Official issuance pending''))');
 patched:=replace(patched,'case when error is null then interval','case when error=''Official issuance pending'' then interval ''30 minutes'' when error is null then interval');
 if patched=j.command or position('30 minutes' in patched)=0 or position('attempts<12 or' in patched)=0 then
   raise exception 'Unexpected certificate retry schedule configuration';
 end if;
 perform cron.schedule('geti-certificate-documents-retry',j.schedule,patched);
end $$;