create table public.ep_members(
 id uuid primary key default auth.uid() references auth.users on delete cascade,
 name text not null check(length(trim(name)) between 1 and 80),
 country text default '', native text default '', level text default 'A1', bio text default '', interests text default '', goal text default '', photo text default '' check(length(photo)<90000), cover text default '' check(length(cover)<150000),
 visible boolean default true, calls boolean default false, seen timestamptz default now(),
 role text default 'student' check(role in ('student','teacher','admin','suspended')));
create table public.ep_rooms(id uuid primary key default gen_random_uuid(),host uuid default auth.uid() references public.ep_members on delete cascade not null, title text not null check(length(title) between 1 and 120), topic text, kind text check(kind in ('Voice','Video','Class')) not null, starts timestamptz default now(),created timestamptz default now());
create table public.ep_events(id uuid primary key default gen_random_uuid(), sender uuid not null default auth.uid() references public.ep_members on delete cascade, recipient uuid references public.ep_members on delete cascade,kind text not null, body text default '' check(length(body)<=4000), parent uuid references public.ep_events on delete cascade, room uuid references public.ep_rooms on delete cascade, created timestamptz default now(),opened boolean default false);
create index ep_inbox on public.ep_events(recipient,created desc);
create index ep_outbox on public.ep_events(sender,kind,recipient);
create unique index ep_unique on public.ep_events(sender,recipient,kind) where kind in ('block','follow');
create unique index ep_register on public.ep_events(sender,room) where kind='register';
alter table public.ep_members enable row level security;
alter table public.ep_rooms enable row level security;
alter table public.ep_events enable row level security;
revoke all on public.ep_members, public.ep_rooms, public.ep_events from public,anon,authenticated;
grant select,delete on public.ep_members,public.ep_rooms,public.ep_events to authenticated;
grant insert(name,country,native,level,bio,interests,goal,photo,cover,visible,calls),update(name,country,native,level,bio,interests,goal,photo,cover,visible,calls,seen) on public.ep_members to authenticated;
grant insert(title,topic,starts,kind) on public.ep_rooms to authenticated;
grant insert(recipient,kind,body,parent,room) on public.ep_events to authenticated;
create function public.ep_role() returns text language sql stable security definer set search_path='' as $$ select role from public.ep_members where id=auth.uid() $$;
create function public.ep_ok(u uuid) returns boolean language sql stable security definer set search_path='' as $$
 select public.ep_role()<>'suspended' and exists(select from public.ep_members where id=u and role<>'suspended') and not exists(select from public.ep_events where kind='block' and ((sender=auth.uid() and recipient=u) or (sender=u and recipient=auth.uid()))) $$;
create policy profiles on public.ep_members for select to authenticated using(id=auth.uid() or public.ep_role()='admin' or (visible and public.ep_ok(id)));
create policy signup on public.ep_members for insert to authenticated with check(id=auth.uid());
create policy edits on public.ep_members for update to authenticated using(id=auth.uid() and role<>'suspended');
create policy removal on public.ep_members for delete to authenticated using(id=auth.uid() and role='student');
create policy rooms on public.ep_rooms for select to authenticated using(public.ep_ok(host));
create policy hosting on public.ep_rooms for insert to authenticated with check(host=auth.uid() and public.ep_ok(host) and (kind<>'Class' or public.ep_role() in ('teacher','admin')));
create policy close_room on public.ep_rooms for delete to authenticated using(host=auth.uid() or public.ep_role()='admin');
create policy reading on public.ep_events for select to authenticated using(
 sender=auth.uid() or (kind='report' and public.ep_role()='admin') or (public.ep_ok(sender) and (kind in ('post','comment','like','announcement') or (recipient=auth.uid() and kind in ('message','voice','video','decline','follow','register','accept')))));
create function public.ep_public_post(p uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select from public.ep_events where id=p and kind='post' and public.ep_ok(sender))$$;
create policy sending on public.ep_events for insert to authenticated with check(
 public.ep_ok(sender) and sender=auth.uid() and (
 (kind in ('block','report') and recipient<>sender and parent is null and room is null)
 or (kind in ('message','follow','voice','video','accept','decline') and recipient<>sender and public.ep_ok(recipient) and parent is null and room is null and exists(select from public.ep_members where id=recipient and visible and (ep_events.kind not in ('voice','video') or calls)))
 or (kind='register' and parent is null and exists(select from public.ep_rooms where id=ep_events.room and host=ep_events.recipient))
 or (recipient is null and room is null and ((parent is null and (kind='post' or (kind='announcement' and public.ep_role()='admin'))) or (kind in ('comment','like') and public.ep_public_post(parent)))) ));
create policy erase on public.ep_events for delete to authenticated using((sender=auth.uid() and kind<>'report') or (public.ep_role()='admin' and kind in ('post','comment','report','announcement')));
create function public.ep_moderate(member uuid,new_role text) returns void language plpgsql security definer set search_path='' as $$begin
 if public.ep_role() is distinct from 'admin' or new_role not in ('teacher','student','suspended') then raise exception 'Denied';end if;
 update public.ep_members set role=new_role where id=member and role<>'admin';end$$;
create function public.ep_read(peer uuid) returns void language sql security definer set search_path='' as $$update public.ep_events set opened=true where recipient=auth.uid() and sender=peer and kind in ('message','voice','video') and not opened$$;
create function public.ep_limit() returns trigger language plpgsql security definer set search_path='' as $$begin
 if (select count(*) from public.ep_events where sender=auth.uid() and created>now()-interval '1 minute')>=30 then raise exception 'Please wait a minute';end if;return new;end$$;
create trigger ep_limit before insert on public.ep_events for each row execute function public.ep_limit();
alter publication supabase_realtime add table public.ep_events,public.ep_rooms;
do $$declare f regprocedure;begin for f in select oid::regprocedure from pg_proc where pronamespace='public'::regnamespace and proname in ('ep_role','ep_ok','ep_public_post','ep_moderate','ep_read','ep_limit') loop execute format('revoke execute on function %s from public,anon',f);execute format('grant execute on function %s to authenticated',f);end loop;end$$;
