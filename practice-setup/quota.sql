create table public.ep_usage(member uuid primary key references auth.users on delete cascade,stamp date,uses int);
alter table public.ep_usage enable row level security;
revoke all on public.ep_usage from public,anon,authenticated;
create function public.ep_tutor_quota() returns void language plpgsql security definer set search_path='' as $$declare n integer;begin
 insert into public.ep_usage values(auth.uid(),current_date,1) on conflict(member) do update set stamp=current_date,uses=case when ep_usage.stamp=current_date then ep_usage.uses+1 else 1 end returning uses into n;
 if n>25 then raise exception 'Daily limit';end if;end$$;
revoke execute on function public.ep_tutor_quota() from public,anon;
grant execute on function public.ep_tutor_quota() to authenticated;
