-- Per-account conversation history and deletion markers for GETI Talk.
-- Existing messages/calls and their policies remain unchanged. Deleting a chat
-- hides earlier activity for its owner only; new messages reopen the chat.
create table public.geti_talk_conversation_deletions (
 user_id uuid not null references auth.users(id) on delete cascade,
 peer_id uuid not null references auth.users(id) on delete cascade,
 deleted_before timestamptz not null default statement_timestamp(),
 primary key(user_id,peer_id),
 check(user_id<>peer_id)
);
create index geti_talk_conversation_deletions_peer_idx on public.geti_talk_conversation_deletions(peer_id);
alter table public.geti_talk_conversation_deletions enable row level security;
revoke all on public.geti_talk_conversation_deletions from public, anon, authenticated;
grant select, insert, update on public.geti_talk_conversation_deletions to authenticated;
create policy geti_talk_conversation_self_select on public.geti_talk_conversation_deletions for select to authenticated
 using (user_id=(select auth.uid()) and (select geti_talk_private.is_member(auth.uid())));
create policy geti_talk_conversation_self_insert on public.geti_talk_conversation_deletions for insert to authenticated
 with check (user_id=(select auth.uid()) and (select geti_talk_private.is_member(auth.uid())));
create policy geti_talk_conversation_self_update on public.geti_talk_conversation_deletions for update to authenticated
 using (user_id=(select auth.uid()) and (select geti_talk_private.is_member(auth.uid())))
 with check (user_id=(select auth.uid()) and (select geti_talk_private.is_member(auth.uid())));

-- Same online visibility rules as the existing student directory.
create function geti_talk_private.conversation_peer_online(p_peer uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select coalesce((select pr.online and pr.last_seen>now()-interval '75 seconds'
  from public.geti_talk_presence pr
  where pr.user_id=p_peer and geti_talk_private.is_member(auth.uid())
    and geti_talk_private.is_member(p_peer)
    and not exists(select 1 from public.geti_talk_blocks b
       where (b.blocker_id=p_peer and b.blocked_id=auth.uid())
          or (b.blocker_id=auth.uid() and b.blocked_id=p_peer))), false)
$$;
revoke all on function geti_talk_private.conversation_peer_online(uuid) from public, anon;
grant execute on function geti_talk_private.conversation_peer_online(uuid) to authenticated;

create function public.geti_talk_conversations(p_search text default '',p_limit integer default 50,p_offset integer default 0)
returns table(user_id uuid, display_name text, online boolean, blocked_by_me boolean, last_body text, last_at timestamptz, last_type text, deleted_before timestamptz)
language sql stable security invoker set search_path='' as $$
 with me as (select auth.uid() as id),
 events as (
   select m.recipient_id as peer_id,m.id,m.body,m.created_at,'message'::text as event_type
     from public.geti_talk_messages m,me where m.sender_id=me.id
   union all
   select m.sender_id,m.id,m.body,m.created_at,'message'::text
     from public.geti_talk_messages m,me where m.recipient_id=me.id
   union all
   select case when c.caller_id=me.id then c.callee_id else c.caller_id end,c.id,
      (case c.kind when 'video' then 'Video call' else 'Audio call' end)||' · '||
      (case c.status when 'ringing' then 'Calling' when 'accepted' then 'Connected' when 'missed' then 'Missed' when 'declined' then 'Declined' when 'canceled' then 'Canceled' else 'Ended' end),
      c.created_at,'call'::text
     from public.geti_talk_calls c,me where me.id in(c.caller_id,c.callee_id)
 ), latest as (
   select distinct on(e.peer_id) e.peer_id,e.body,e.created_at,e.event_type,d.deleted_before
   from events e cross join me left join public.geti_talk_conversation_deletions d on d.user_id=me.id and d.peer_id=e.peer_id
   where d.deleted_before is null or e.created_at>d.deleted_before
   order by e.peer_id,e.created_at desc,e.id desc
 ), named as (
   select l.*,coalesce(geti_talk_private.member_name(l.peer_id),'GETI learner') as name from latest l
 )
 select n.peer_id,n.name,geti_talk_private.conversation_peer_online(n.peer_id),
   exists(select 1 from public.geti_talk_blocks b,me where b.blocker_id=me.id and b.blocked_id=n.peer_id),
   left(n.body,160),n.created_at,n.event_type,n.deleted_before
 from named n
 where coalesce(p_search,'')='' or strpos(lower(n.name),lower(left(p_search,100)))>0
 order by n.created_at desc,n.peer_id
 limit greatest(1,least(coalesce(p_limit,50),100)) offset greatest(0,coalesce(p_offset,0))
$$;
revoke all on function public.geti_talk_conversations(text,integer,integer) from public, anon;
grant execute on function public.geti_talk_conversations(text,integer,integer) to authenticated;

create function public.geti_talk_history(p_peer uuid,p_before timestamptz default null,p_before_id uuid default null,p_limit integer default 60)
returns jsonb language sql stable security invoker set search_path='' as $$
 with me as (select auth.uid() id),
 cutoff as (
   select d.deleted_before from public.geti_talk_conversation_deletions d,me where d.user_id=me.id and d.peer_id=p_peer
 ), events as (
   select m.id,m.sender_id,m.recipient_id,m.body,m.created_at,'message'::text entry_type,null::text call_kind,null::text call_status
   from public.geti_talk_messages m,me
   where (m.sender_id=me.id and m.recipient_id=p_peer) or (m.sender_id=p_peer and m.recipient_id=me.id)
   union all
   select c.id,c.caller_id,c.callee_id,
      (case c.kind when 'video' then 'Video call' else 'Audio call' end)||' · '||
      (case c.status when 'ringing' then 'Calling' when 'accepted' then 'Connected' when 'missed' then 'Missed' when 'declined' then 'Declined' when 'canceled' then 'Canceled' else 'Ended' end),
      c.created_at,'call'::text,c.kind,c.status
   from public.geti_talk_calls c,me
   where (c.caller_id=me.id and c.callee_id=p_peer) or (c.caller_id=p_peer and c.callee_id=me.id)
 ), size as (select greatest(1,least(coalesce(p_limit,60),100)) as n),
 batch as (
   select e.* from events e
   where e.created_at>coalesce((select deleted_before from cutoff),'-infinity'::timestamptz)
     and (p_before is null or e.created_at<p_before or (e.created_at=p_before and p_before_id is not null and e.id<p_before_id))
   order by e.created_at desc,e.id desc limit (select n+1 from size)
 ), page as (select * from batch order by created_at desc,id desc limit (select n from size))
 select jsonb_build_object(
   'deleted_before',(select deleted_before from cutoff),
   'has_more',(select count(*) from batch)>(select n from size),
   'messages',coalesce((select jsonb_agg(to_jsonb(p) order by p.created_at desc,p.id desc) from page p),'[]'::jsonb))
$$;
revoke all on function public.geti_talk_history(uuid,timestamptz,uuid,integer) from public, anon;
grant execute on function public.geti_talk_history(uuid,timestamptz,uuid,integer) to authenticated;

create function public.geti_talk_delete_conversation(p_peer uuid)
returns timestamptz language plpgsql security invoker set search_path='' as $$
declare me uuid:=auth.uid(); removed timestamptz;
begin
 if me is null or p_peer is null or me=p_peer or not geti_talk_private.is_member(me) then raise exception 'Conversation unavailable.'; end if;
 insert into public.geti_talk_conversation_deletions as d(user_id,peer_id,deleted_before)
 values(me,p_peer,clock_timestamp())
 on conflict(user_id,peer_id) do update set deleted_before=greatest(d.deleted_before,excluded.deleted_before)
 returning deleted_before into removed;
 return removed;
end
$$;
revoke all on function public.geti_talk_delete_conversation(uuid) from public, anon;
grant execute on function public.geti_talk_delete_conversation(uuid) to authenticated;