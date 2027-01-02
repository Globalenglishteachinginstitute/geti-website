-- GETI Talk: isolated authenticated student directory, presence, messages and WebRTC signaling.
create schema if not exists geti_talk_private;
revoke all on schema geti_talk_private from public, anon;
grant usage on schema geti_talk_private to authenticated;
create function geti_talk_private.is_member(p_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users u left join public.profiles p on p.id=u.id
 where u.id=p_id and u.email_confirmed_at is not null and u.deleted_at is null
 and not coalesce(u.is_anonymous,false) and (u.banned_until is null or u.banned_until<=now())
 and not coalesce(p.blocked,false) and coalesce(u.raw_app_meta_data->>'role','')<>'admin'
 and lower(coalesce(u.email,''))<>'admin@getienglish.com')
$$;
revoke all on function geti_talk_private.is_member(uuid) from public,anon;
grant execute on function geti_talk_private.is_member(uuid) to authenticated;
create table public.geti_talk_presence(
 user_id uuid primary key references auth.users(id) on delete cascade,
 online boolean not null default true,
 last_seen timestamptz not null default now()
);
create table public.geti_talk_blocks(
 blocker_id uuid not null references auth.users(id) on delete cascade,
 blocked_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(blocker_id,blocked_id), check(blocker_id<>blocked_id)
);
create function geti_talk_private.can_contact(a uuid,b uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select a is not null and b is not null and a<>b and (a=auth.uid() or b=auth.uid())
 and geti_talk_private.is_member(a) and geti_talk_private.is_member(b)
 and not exists(select 1 from public.geti_talk_blocks where (blocker_id=a and blocked_id=b) or (blocker_id=b and blocked_id=a))
$$;
revoke all on function geti_talk_private.can_contact(uuid,uuid) from public,anon;
grant execute on function geti_talk_private.can_contact(uuid,uuid) to authenticated;
create table public.geti_talk_messages(
 id uuid primary key default gen_random_uuid(),
 sender_id uuid not null references auth.users(id) on delete cascade,
 recipient_id uuid not null references auth.users(id) on delete cascade,
 body text not null check(char_length(btrim(body)) between 1 and 3000),
 created_at timestamptz not null default now(),
 check(sender_id<>recipient_id)
);
create index geti_talk_messages_sender_recipient_time on public.geti_talk_messages(sender_id,recipient_id,created_at desc);
create index geti_talk_messages_recipient_time on public.geti_talk_messages(recipient_id,created_at desc);
create table public.geti_talk_calls(
 id uuid primary key default gen_random_uuid(),
 caller_id uuid not null references auth.users(id) on delete cascade,
 callee_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('audio','video')),
 status text not null default 'ringing' check(status in ('ringing','accepted','declined','canceled','ended','missed')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 answered_at timestamptz,
 check(caller_id<>callee_id)
);
create index geti_talk_calls_caller_time on public.geti_talk_calls(caller_id,created_at desc);
create index geti_talk_calls_callee_time on public.geti_talk_calls(callee_id,created_at desc);
create table public.geti_talk_signals(
 id bigint generated always as identity primary key,
 call_id uuid not null references public.geti_talk_calls(id) on delete cascade,
 sender_id uuid not null,
 recipient_id uuid not null,
 kind text not null check(kind in ('offer','answer','ice')),
 payload jsonb not null check(octet_length(payload::text)<=40000),
 created_at timestamptz not null default now(),
 check(sender_id<>recipient_id)
);
create index geti_talk_signals_call_id on public.geti_talk_signals(call_id,id);
create index geti_talk_signals_recipient_time on public.geti_talk_signals(recipient_id,created_at desc);
alter table public.geti_talk_presence enable row level security;
alter table public.geti_talk_blocks enable row level security;
alter table public.geti_talk_messages enable row level security;
alter table public.geti_talk_calls enable row level security;
alter table public.geti_talk_signals enable row level security;
revoke all on public.geti_talk_presence,public.geti_talk_blocks,public.geti_talk_messages,public.geti_talk_calls,public.geti_talk_signals from public,anon,authenticated;
grant select,insert,update on public.geti_talk_presence to authenticated;
grant select,insert,delete on public.geti_talk_blocks to authenticated;
grant select,insert on public.geti_talk_messages,public.geti_talk_signals to authenticated;
grant select,insert on public.geti_talk_calls to authenticated;
grant update(status) on public.geti_talk_calls to authenticated;
grant usage,select on sequence public.geti_talk_signals_id_seq to authenticated;
create policy geti_talk_presence_self_select on public.geti_talk_presence for select to authenticated using(user_id=(select auth.uid()) and (select geti_talk_private.is_member(auth.uid())));
create policy geti_talk_presence_self_insert on public.geti_talk_presence for insert to authenticated with check(user_id=(select auth.uid()) and (select geti_talk_private.is_member(auth.uid())));
create policy geti_talk_presence_self_update on public.geti_talk_presence for update to authenticated using(user_id=(select auth.uid()) and (select geti_talk_private.is_member(auth.uid()))) with check(user_id=(select auth.uid()));
create policy geti_talk_blocks_self_select on public.geti_talk_blocks for select to authenticated using(blocker_id=(select auth.uid()) and (select geti_talk_private.is_member(auth.uid())));
create policy geti_talk_blocks_self_insert on public.geti_talk_blocks for insert to authenticated with check(blocker_id=(select auth.uid()) and (select geti_talk_private.is_member(auth.uid())));
create policy geti_talk_blocks_self_delete on public.geti_talk_blocks for delete to authenticated using(blocker_id=(select auth.uid()) and (select geti_talk_private.is_member(auth.uid())));
create policy geti_talk_message_participants on public.geti_talk_messages for select to authenticated using((select auth.uid()) in (sender_id,recipient_id) and (select geti_talk_private.is_member(auth.uid())));
create policy geti_talk_message_send on public.geti_talk_messages for insert to authenticated with check(sender_id=(select auth.uid()) and geti_talk_private.can_contact(sender_id,recipient_id));
create policy geti_talk_call_participants on public.geti_talk_calls for select to authenticated using((select auth.uid()) in (caller_id,callee_id) and (select geti_talk_private.is_member(auth.uid())));
create policy geti_talk_call_insert on public.geti_talk_calls for insert to authenticated with check(caller_id=(select auth.uid()) and geti_talk_private.can_contact(caller_id,callee_id));
create policy geti_talk_call_update on public.geti_talk_calls for update to authenticated using((select auth.uid()) in (caller_id,callee_id) and (select geti_talk_private.is_member(auth.uid()))) with check((select auth.uid()) in (caller_id,callee_id));
create policy geti_talk_signal_participants on public.geti_talk_signals for select to authenticated using((select auth.uid()) in (sender_id,recipient_id) and (select geti_talk_private.is_member(auth.uid())) and exists(select 1 from public.geti_talk_calls c where c.id=call_id and ((c.caller_id=sender_id and c.callee_id=recipient_id) or (c.callee_id=sender_id and c.caller_id=recipient_id))));
create policy geti_talk_signal_insert on public.geti_talk_signals for insert to authenticated with check(sender_id=(select auth.uid()) and geti_talk_private.can_contact(sender_id,recipient_id) and exists(select 1 from public.geti_talk_calls c where c.id=call_id and ((c.caller_id=sender_id and c.callee_id=recipient_id) or (c.callee_id=sender_id and c.caller_id=recipient_id)) and ((c.status='ringing' and c.created_at>now()-interval '55 seconds') or (c.status='accepted' and c.answered_at>now()-interval '3 hours'))));
create function geti_talk_private.stamp_presence() returns trigger language plpgsql set search_path='' as $$begin new.last_seen=now();return new;end$$;
create trigger geti_talk_presence_stamp before insert or update on public.geti_talk_presence for each row execute function geti_talk_private.stamp_presence();
create function geti_talk_private.stamp_message() returns trigger language plpgsql set search_path='' as $$
begin new.created_at=now();new.body=btrim(new.body);
 if (select count(*) from public.geti_talk_messages where sender_id=new.sender_id and created_at>now()-interval '1 minute')>=30 then raise exception 'Please wait before sending more messages.'; end if;
 return new;
end$$;
create trigger geti_talk_messages_stamp before insert on public.geti_talk_messages for each row execute function geti_talk_private.stamp_message();
create function geti_talk_private.guard_call() returns trigger language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid();
begin
 if tg_op='INSERT' then
  if who is null or who<>new.caller_id or not geti_talk_private.can_contact(new.caller_id,new.callee_id) then raise exception 'Call not allowed.';end if;
  perform pg_advisory_xact_lock(hashtextextended('geti-talk:'||least(new.caller_id,new.callee_id)::text,0));
  perform pg_advisory_xact_lock(hashtextextended('geti-talk:'||greatest(new.caller_id,new.callee_id)::text,0));
  if exists(select 1 from public.geti_talk_calls c where (c.caller_id in(new.caller_id,new.callee_id) or c.callee_id in(new.caller_id,new.callee_id)) and ((c.status='ringing' and c.created_at>now()-interval '55 seconds') or (c.status='accepted' and c.answered_at>now()-interval '3 hours'))) then raise exception 'A learner is already in a call.';end if;
  if exists(select 1 from public.geti_talk_calls c where c.caller_id=who and c.created_at>now()-interval '8 seconds') then raise exception 'Please wait a moment before calling again.';end if;
  new.status='ringing';new.created_at=now();new.updated_at=now();new.answered_at=null;return new;
 end if;
 if who is null or who not in(old.caller_id,old.callee_id) or not geti_talk_private.is_member(who) then raise exception 'Call not allowed.';end if;
 if new.status=old.status then return old;end if;
 if old.status='ringing' then
  if new.status='accepted' and who=old.callee_id and old.created_at>now()-interval '55 seconds' and geti_talk_private.can_contact(old.caller_id,old.callee_id) then new.answered_at=now();
  elsif new.status='declined' and who=old.callee_id then null;
  elsif new.status='canceled' and who=old.caller_id then null;
  elsif new.status='missed' and old.created_at<=now()-interval '45 seconds' then null;
  else raise exception 'Call is no longer available.';end if;
 elsif old.status='accepted' and new.status='ended' then null;
 else raise exception 'Call has already ended.';end if;
 new.updated_at=now();return new;
end$$;
revoke all on function geti_talk_private.guard_call() from public,anon,authenticated;
create trigger geti_talk_call_guard before insert or update on public.geti_talk_calls for each row execute function geti_talk_private.guard_call();
create function geti_talk_private.directory(q text,lim integer,off integer)
returns table(user_id uuid,display_name text,online boolean,blocked_by_me boolean)
language sql stable security definer set search_path='' as $$
 select u.id,coalesce(nullif(btrim(p.full_name),''),nullif(btrim(u.raw_user_meta_data->>'full_name'),''),'GETI learner')::text,
 coalesce(pr.online and pr.last_seen>now()-interval '75 seconds',false)
 and not exists(select 1 from public.geti_talk_blocks b where (b.blocker_id=u.id and b.blocked_id=auth.uid()) or (b.blocker_id=auth.uid() and b.blocked_id=u.id)),
 exists(select 1 from public.geti_talk_blocks b where b.blocker_id=auth.uid() and b.blocked_id=u.id)
 from auth.users u left join public.profiles p on p.id=u.id left join public.geti_talk_presence pr on pr.user_id=u.id
 where geti_talk_private.is_member(auth.uid()) and u.id<>auth.uid() and geti_talk_private.is_member(u.id)
 and (coalesce(q,'')='' or strpos(lower(coalesce(p.full_name,u.raw_user_meta_data->>'full_name','GETI learner')),lower(left(q,100)))>0)
 order by 3 desc,lower(coalesce(nullif(btrim(p.full_name),''),nullif(btrim(u.raw_user_meta_data->>'full_name'),''),'GETI learner')),u.id
 limit greatest(1,least(coalesce(lim,50),100)) offset greatest(0,coalesce(off,0))
$$;
revoke all on function geti_talk_private.directory(text,integer,integer) from public,anon;
grant execute on function geti_talk_private.directory(text,integer,integer) to authenticated;
create function public.geti_talk_directory(p_search text default '',p_limit integer default 50,p_offset integer default 0)
returns table(user_id uuid,display_name text,online boolean,blocked_by_me boolean)
language sql stable security invoker set search_path='' as $$select * from geti_talk_private.directory(p_search,p_limit,p_offset)$$;
revoke all on function public.geti_talk_directory(text,integer,integer) from public,anon;
grant execute on function public.geti_talk_directory(text,integer,integer) to authenticated;
create function geti_talk_private.member_name(p_id uuid) returns text
language sql stable security definer set search_path='' as $$
 select coalesce(nullif(btrim(p.full_name),''),nullif(btrim(u.raw_user_meta_data->>'full_name'),''),'GETI learner')
 from auth.users u left join public.profiles p on p.id=u.id
 where u.id=p_id and geti_talk_private.is_member(auth.uid()) and geti_talk_private.is_member(u.id)
$$;
revoke all on function geti_talk_private.member_name(uuid) from public,anon;
grant execute on function geti_talk_private.member_name(uuid) to authenticated;
create function public.geti_talk_member_name(p_id uuid) returns text language sql stable security invoker set search_path='' as $$select geti_talk_private.member_name(p_id)$$;
revoke all on function public.geti_talk_member_name(uuid) from public,anon;
grant execute on function public.geti_talk_member_name(uuid) to authenticated;
alter publication supabase_realtime add table public.geti_talk_messages,public.geti_talk_calls,public.geti_talk_signals;
