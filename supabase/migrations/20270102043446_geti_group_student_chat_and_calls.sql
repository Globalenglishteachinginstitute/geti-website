-- GETI Group: only verified, non-blocked GETI learners. Additive; no existing tables are changed.
create schema if not exists geti_group_private;
revoke all on schema geti_group_private from public, anon;
grant usage on schema geti_group_private to authenticated;

create table public.geti_group_messages(
 id bigint generated always as identity primary key,
 sender_id uuid not null references auth.users(id) on delete cascade,
 sender_name text not null check(char_length(sender_name)<=120),
 body text not null check(char_length(btrim(body)) between 1 and 3000),
 created_at timestamptz not null default now()
);
create index geti_group_messages_sender_time on public.geti_group_messages(sender_id,created_at desc);
create table public.geti_group_calls(
 id uuid primary key default gen_random_uuid(),
 starter_id uuid references auth.users(id) on delete set null,
 starter_name text not null check(char_length(starter_name)<=120),
 kind text not null check(kind in ('audio','video')),
 created_at timestamptz not null default now(),
 ended_at timestamptz
);
create unique index geti_group_one_open_call on public.geti_group_calls((true)) where ended_at is null;
create table public.geti_group_members(
 id uuid primary key default gen_random_uuid(),
 call_id uuid not null references public.geti_group_calls(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 display_name text not null check(char_length(display_name)<=120),
 joined_at timestamptz not null default now(),
 last_seen timestamptz not null default now(),
 left_at timestamptz
);
create index geti_group_members_live on public.geti_group_members(call_id,last_seen desc) where left_at is null;
create index geti_group_members_user on public.geti_group_members(user_id);
create table public.geti_group_signals(
 id bigint generated always as identity primary key,
 call_id uuid not null references public.geti_group_calls(id) on delete cascade,
 sender_join uuid not null references public.geti_group_members(id) on delete cascade,
 recipient_join uuid not null references public.geti_group_members(id) on delete cascade,
 recipient_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('offer','answer','ice')),
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=65536),
 created_at timestamptz not null default now(),
 check(sender_join<>recipient_join)
);
create index geti_group_signals_received on public.geti_group_signals(recipient_join,id);
create index geti_group_signals_call on public.geti_group_signals(call_id);
create index geti_group_signals_sender_time on public.geti_group_signals(sender_join,created_at desc);
create index geti_group_signals_recipient_user on public.geti_group_signals(recipient_id);
create index geti_group_calls_starter on public.geti_group_calls(starter_id,created_at desc);

alter table public.geti_group_messages enable row level security;
alter table public.geti_group_calls enable row level security;
alter table public.geti_group_members enable row level security;
alter table public.geti_group_signals enable row level security;
revoke all on public.geti_group_messages, public.geti_group_calls, public.geti_group_members, public.geti_group_signals from public, anon, authenticated;
grant select on public.geti_group_messages, public.geti_group_calls, public.geti_group_members, public.geti_group_signals to authenticated;
create policy geti_group_messages_read on public.geti_group_messages for select to authenticated using ((select geti_talk_private.is_member(auth.uid())));
create policy geti_group_calls_read on public.geti_group_calls for select to authenticated using ((select geti_talk_private.is_member(auth.uid())));
create policy geti_group_members_read on public.geti_group_members for select to authenticated using ((select geti_talk_private.is_member(auth.uid())) and left_at is null and last_seen>now()-interval '75 seconds');
create policy geti_group_signals_read on public.geti_group_signals for select to authenticated using (
 recipient_id=(select auth.uid()) and (select geti_talk_private.is_member(auth.uid()))
 and exists(select 1 from public.geti_group_members m join public.geti_group_calls c on c.id=m.call_id where m.id=recipient_join and m.user_id=(select auth.uid()) and m.call_id=geti_group_signals.call_id and c.ended_at is null and c.created_at>now()-interval '3 hours')
);

create function geti_group_private.send_message(p_body text) returns public.geti_group_messages
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); result public.geti_group_messages; clean text:=btrim(p_body);
begin
 if not geti_talk_private.is_member(me) then raise exception 'Verified GETI learner required.'; end if;
 if clean is null or char_length(clean) not between 1 and 3000 then raise exception 'Message must contain 1–3000 characters.'; end if;
 perform pg_advisory_xact_lock(hashtextextended('geti-group-msg:'||me::text,0));
 if (select count(*) from public.geti_group_messages where sender_id=me and created_at>now()-interval '10 seconds')>=5 then raise exception 'Please wait before sending another message.'; end if;
 insert into public.geti_group_messages(sender_id,sender_name,body) values(me,left(coalesce(geti_talk_private.member_name(me),'GETI learner'),120),clean) returning * into result;
 return result;
end $$;

create function public.geti_group_current() returns jsonb
language sql stable set search_path='' as $$
 select jsonb_build_object('id',c.id,'kind',c.kind,'starter_name',c.starter_name,'created_at',c.created_at,'participants',count(m.id))
 from public.geti_group_calls c join public.geti_group_members m on m.call_id=c.id
 where geti_talk_private.is_member(auth.uid()) and c.ended_at is null and c.created_at>now()-interval '3 hours' and m.left_at is null and m.last_seen>now()-interval '75 seconds'
 group by c.id limit 1
$$;

create function geti_group_private.join_call(p_kind text,p_call_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); c public.geti_group_calls; m public.geti_group_members; n integer;
begin
 if not geti_talk_private.is_member(me) then raise exception 'Verified GETI learner required.'; end if;
 if p_kind is not null and p_kind not in ('audio','video') then raise exception 'Invalid call type.'; end if;
 perform pg_advisory_xact_lock(hashtextextended('geti-group-global-call',0));
 update public.geti_group_calls gc set ended_at=now() where gc.ended_at is null and(gc.created_at<=now()-interval '3 hours' or not exists(select 1 from public.geti_group_members gm where gm.call_id=gc.id and gm.left_at is null and gm.last_seen>now()-interval '75 seconds'));
 if exists(select 1 from public.geti_talk_calls pc where me in(pc.caller_id,pc.callee_id) and ((pc.status='ringing' and pc.created_at>now()-interval '55 seconds') or (pc.status='accepted' and pc.updated_at>now()-interval '90 seconds' and pc.answered_at>now()-interval '3 hours'))) then raise exception 'Finish your private call first.'; end if;
 select * into c from public.geti_group_calls where ended_at is null limit 1;
 if p_call_id is not null and (c.id is null or c.id<>p_call_id) then raise exception 'This group call has ended.'; end if;
 if c.id is null then
   if p_kind is null then raise exception 'No active group call.'; end if;
   if exists(select 1 from public.geti_group_calls where starter_id=me and created_at>now()-interval '20 seconds') then raise exception 'Please wait before starting another group call.'; end if;
   insert into public.geti_group_calls(starter_id,starter_name,kind) values(me,left(coalesce(geti_talk_private.member_name(me),'GETI learner'),120),p_kind) returning * into c;
 elsif p_kind is not null and c.kind<>p_kind then raise exception 'A group call is already active. Join the existing call.'; end if;
 if exists(select 1 from public.geti_group_members gm where gm.call_id=c.id and gm.user_id=me and gm.left_at is null and gm.last_seen>now()-interval '75 seconds') then raise exception 'Your account is already in this group call.'; end if;
 select count(*) into n from public.geti_group_members gm where gm.call_id=c.id and gm.left_at is null and gm.last_seen>now()-interval '75 seconds';
 if n>=8 then raise exception 'Group call is full (8 participants).'; end if;
 update public.geti_group_members set left_at=now() where user_id=me and left_at is null;
 insert into public.geti_group_members(call_id,user_id,display_name) values(c.id,me,left(coalesce(geti_talk_private.member_name(me),'GETI learner'),120)) returning * into m;
 return jsonb_build_object('call_id',c.id,'join_id',m.id,'kind',c.kind,'display_name',m.display_name,'created_at',c.created_at);
end $$;
create function geti_group_private.heartbeat(p_join uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not geti_talk_private.is_member(auth.uid()) then return false; end if;
 update public.geti_group_members m set last_seen=now() from public.geti_group_calls c
 where m.id=p_join and m.user_id=auth.uid() and m.left_at is null and m.last_seen>now()-interval '75 seconds' and c.id=m.call_id and c.ended_at is null and c.created_at>now()-interval '3 hours';
 return found;
end $$;
create function geti_group_private.leave_call(p_join uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare cid uuid;
begin
 if not geti_talk_private.is_member(auth.uid()) then return false; end if;
 perform pg_advisory_xact_lock(hashtextextended('geti-group-global-call',0));
 update public.geti_group_members set left_at=now() where id=p_join and user_id=auth.uid() and left_at is null returning call_id into cid;
 if cid is null then return false; end if;
 update public.geti_group_calls c set ended_at=now() where c.id=cid and c.ended_at is null and not exists(select 1 from public.geti_group_members m where m.call_id=cid and m.left_at is null and m.last_seen>now()-interval '75 seconds');
 return true;
end $$;
create function geti_group_private.send_signal(p_from uuid,p_to uuid,p_kind text,p_payload jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare a public.geti_group_members; b public.geti_group_members;
begin
 if not geti_talk_private.is_member(auth.uid()) or p_from=p_to or p_kind is null or p_kind not in ('offer','answer','ice') or p_payload is null or jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>65536 then return false; end if;
 select * into a from public.geti_group_members where id=p_from and user_id=auth.uid() and left_at is null and last_seen>now()-interval '75 seconds';
 select * into b from public.geti_group_members where id=p_to and left_at is null and last_seen>now()-interval '75 seconds';
 if a.id is null or b.id is null or a.call_id<>b.call_id or not geti_talk_private.can_contact(a.user_id,b.user_id) or not exists(select 1 from public.geti_group_calls where id=a.call_id and ended_at is null and created_at>now()-interval '3 hours') then return false; end if;
 if (select count(*) from public.geti_group_signals where sender_join=a.id and created_at>now()-interval '30 seconds')>=1000 then return false; end if;
 insert into public.geti_group_signals(call_id,sender_join,recipient_join,recipient_id,kind,payload) values(a.call_id,a.id,b.id,b.user_id,p_kind,p_payload);
 return true;
end $$;

-- Public functions are SECURITY INVOKER; implementations are in a non-exposed schema.
create function public.geti_group_send(p_body text) returns public.geti_group_messages language sql set search_path='' as $$select geti_group_private.send_message(p_body)$$;
create function public.geti_group_join(p_kind text default null,p_call_id uuid default null) returns jsonb language sql set search_path='' as $$select geti_group_private.join_call(p_kind,p_call_id)$$;
create function public.geti_group_heartbeat(p_join uuid) returns boolean language sql set search_path='' as $$select geti_group_private.heartbeat(p_join)$$;
create function public.geti_group_leave(p_join uuid) returns boolean language sql set search_path='' as $$select geti_group_private.leave_call(p_join)$$;
create function public.geti_group_signal(p_from uuid,p_to uuid,p_kind text,p_payload jsonb) returns boolean language sql set search_path='' as $$select geti_group_private.send_signal(p_from,p_to,p_kind,p_payload)$$;
revoke execute on all functions in schema geti_group_private from public, anon;
grant execute on all functions in schema geti_group_private to authenticated;
revoke execute on function public.geti_group_current(),public.geti_group_send(text),public.geti_group_join(text,uuid),public.geti_group_heartbeat(uuid),public.geti_group_leave(uuid),public.geti_group_signal(uuid,uuid,text,jsonb) from public, anon;
grant execute on function public.geti_group_current(),public.geti_group_send(text),public.geti_group_join(text,uuid),public.geti_group_heartbeat(uuid),public.geti_group_leave(uuid),public.geti_group_signal(uuid,uuid,text,jsonb) to authenticated;
alter publication supabase_realtime add table public.geti_group_messages,public.geti_group_calls,public.geti_group_signals;
-- Short-lived signaling records; ongoing call state is leased and expired automatically.
select cron.schedule('geti-group-call-cleanup','*/15 * * * *',$cleanup$
 update public.geti_group_calls c set ended_at=now() where c.ended_at is null and(c.created_at<=now()-interval '3 hours' or not exists(select 1 from public.geti_group_members m where m.call_id=c.id and m.left_at is null and m.last_seen>now()-interval '75 seconds'));
 delete from public.geti_group_signals s where s.created_at<now()-interval '3 hours' or exists(select 1 from public.geti_group_calls c where c.id=s.call_id and c.ended_at<now()-interval '10 minutes');
 delete from public.geti_group_calls where ended_at<now()-interval '7 days';
$cleanup$);
