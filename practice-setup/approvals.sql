alter table public.ep_teacher_requests add column decision text not null default 'pending' check(decision in ('pending','approved','declined'));
-- Only project owners via the SQL/table dashboard can update decision. No API update grants.
create function public.ep_teacher_decision() returns trigger language plpgsql set search_path='' as $$
begin
 if new.decision='approved' and old.decision='pending' then
 update public.ep_members set role='teacher' where id=new.member and role='student';
 end if;
 return new;
end $$;
revoke execute on function public.ep_teacher_decision() from public,anon,authenticated;
create trigger ep_teacher_decision after update of decision on public.ep_teacher_requests for each row execute function public.ep_teacher_decision();
