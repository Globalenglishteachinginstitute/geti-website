-- Practice-only principals must never be enrolled in Collaboration.
create or replace trigger geti_enroll_verified_partner
after insert or update of email_confirmed_at on auth.users
for each row when (coalesce(new.raw_app_meta_data->>'geti_scope','') <> 'practice' and coalesce(new.email,'') not like '%@practice.invalid')
execute function geti_private.enroll_verified_partner();

create table public.ep_signup_limits (bucket text primary key, starts timestamptz not null, hits integer not null);
alter table public.ep_signup_limits enable row level security;
revoke all on public.ep_signup_limits from anon,authenticated,public;
create function public.ep_signup_allowed(ip_hash text) returns boolean language plpgsql security definer set search_path='' as $$
declare n int;
begin
 delete from public.ep_signup_limits where starts < now()-interval '1 day';
 insert into public.ep_signup_limits as l values(ip_hash,now(),1)
 on conflict(bucket) do update set hits=case when l.starts<now()-interval '1 hour' then 1 else l.hits+1 end,starts=case when l.starts<now()-interval '1 hour' then now() else l.starts end returning hits into n;
 return n<=12;
end $$;
revoke execute on function public.ep_signup_allowed(text) from public,anon,authenticated;
grant execute on function public.ep_signup_allowed(text) to service_role;
