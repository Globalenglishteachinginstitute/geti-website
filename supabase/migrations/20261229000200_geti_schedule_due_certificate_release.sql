-- Reuse the existing authenticated GETI scheduler configuration without exposing secrets.
do $$
declare original_command text; release_command text;
begin
  select command into strict original_command from cron.job where jobname='geti-certificate-application-reminder';
  release_command := replace(replace(original_command,'/functions/v1/geti-certificate-application-reminder','/functions/v1/geti-exam'),'''{}''::jsonb','''{"action":"release_due_certificates"}''::jsonb');
  if release_command=original_command or position('release_due_certificates' in release_command)=0 or position('/functions/v1/geti-exam' in release_command)=0 then
    raise exception 'Unable to configure authenticated certificate release job';
  end if;
  perform cron.schedule('geti-issue-certificates-after-3h','* * * * *',release_command);
end $$;