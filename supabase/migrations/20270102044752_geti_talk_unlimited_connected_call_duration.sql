-- Unlimited connected call duration; preserve ringing deadlines, authenticated ownership, contact blocks and live leases.
CREATE OR REPLACE FUNCTION geti_talk_private.guard_call()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare who uuid:=auth.uid();
begin
 if tg_op='INSERT' then
  if who is null or who<>new.caller_id or not geti_talk_private.can_contact(new.caller_id,new.callee_id) then raise exception 'Call not allowed.';end if;
  perform pg_advisory_xact_lock(hashtextextended('geti-talk:'||least(new.caller_id,new.callee_id)::text,0));
  perform pg_advisory_xact_lock(hashtextextended('geti-talk:'||greatest(new.caller_id,new.callee_id)::text,0));
  if exists(select 1 from public.geti_talk_calls c where (c.caller_id in(new.caller_id,new.callee_id) or c.callee_id in(new.caller_id,new.callee_id)) and ((c.status='ringing' and c.created_at>now()-interval '55 seconds') or (c.status='accepted' and c.updated_at>now()-interval '90 seconds' and c.answered_at is not null))) then raise exception 'A learner is already in a call.';end if;
  if exists(select 1 from public.geti_talk_calls c where c.caller_id=who and c.created_at>now()-interval '8 seconds') then raise exception 'Please wait a moment before calling again.';end if;
  new.status='ringing';new.created_at=now();new.updated_at=now();new.answered_at=null;return new;
 end if;
 if who is null or who not in(old.caller_id,old.callee_id) or not geti_talk_private.is_member(who) then raise exception 'Call not allowed.';end if;
 if new.status=old.status then
  if old.status='accepted' and old.answered_at is not null and old.updated_at>now()-interval '90 seconds' then new.updated_at=now();return new;end if;
  return old;
 end if;
 if old.status='ringing' then
  if new.status='accepted' and who=old.callee_id and old.created_at>now()-interval '55 seconds' and geti_talk_private.can_contact(old.caller_id,old.callee_id) then new.answered_at=now();
  elsif new.status='declined' and who=old.callee_id then null;
  elsif new.status='canceled' and who=old.caller_id then null;
  elsif new.status='missed' and old.created_at<=now()-interval '45 seconds' then null;
  else raise exception 'Call is no longer available.';end if;
 elsif old.status='accepted' and new.status='ended' then null;
 else raise exception 'Call has already ended.';end if;
 new.updated_at=now();return new;
end$function$;

CREATE OR REPLACE FUNCTION geti_group_private.join_call(p_kind text, p_call_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me uuid:=auth.uid(); c public.geti_group_calls; m public.geti_group_members; n integer;
begin
 if not geti_talk_private.is_member(me) then raise exception 'Verified GETI learner required.'; end if;
 if p_kind is not null and p_kind not in ('audio','video') then raise exception 'Invalid call type.'; end if;
 perform pg_advisory_xact_lock(hashtextextended('geti-group-global-call',0));
 update public.geti_group_calls gc set ended_at=now() where gc.ended_at is null and(not exists(select 1 from public.geti_group_members gm where gm.call_id=gc.id and gm.left_at is null and gm.last_seen>now()-interval '75 seconds'));
 if exists(select 1 from public.geti_talk_calls pc where me in(pc.caller_id,pc.callee_id) and ((pc.status='ringing' and pc.created_at>now()-interval '55 seconds') or (pc.status='accepted' and pc.updated_at>now()-interval '90 seconds' and pc.answered_at is not null))) then raise exception 'Finish your private call first.'; end if;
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
end $function$;

CREATE OR REPLACE FUNCTION geti_group_private.heartbeat(p_join uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if not geti_talk_private.is_member(auth.uid()) then return false; end if;
 update public.geti_group_members m set last_seen=now() from public.geti_group_calls c
 where m.id=p_join and m.user_id=auth.uid() and m.left_at is null and m.last_seen>now()-interval '75 seconds' and c.id=m.call_id and c.ended_at is null;
 return found;
end $function$;

CREATE OR REPLACE FUNCTION geti_group_private.send_signal(p_from uuid, p_to uuid, p_kind text, p_payload jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a public.geti_group_members; b public.geti_group_members;
begin
 if not geti_talk_private.is_member(auth.uid()) or p_from=p_to or p_kind is null or p_kind not in ('offer','answer','ice') or p_payload is null or jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>65536 then return false; end if;
 select * into a from public.geti_group_members where id=p_from and user_id=auth.uid() and left_at is null and last_seen>now()-interval '75 seconds';
 select * into b from public.geti_group_members where id=p_to and left_at is null and last_seen>now()-interval '75 seconds';
 if a.id is null or b.id is null or a.call_id<>b.call_id or not geti_talk_private.can_contact(a.user_id,b.user_id) or not exists(select 1 from public.geti_group_calls where id=a.call_id and ended_at is null) then return false; end if;
 if (select count(*) from public.geti_group_signals where sender_join=a.id and created_at>now()-interval '30 seconds')>=1000 then return false; end if;
 insert into public.geti_group_signals(call_id,sender_join,recipient_join,recipient_id,kind,payload) values(a.call_id,a.id,b.id,b.user_id,p_kind,p_payload);
 return true;
end $function$;

CREATE OR REPLACE FUNCTION public.geti_group_current()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 select jsonb_build_object('id',c.id,'kind',c.kind,'starter_name',c.starter_name,'created_at',c.created_at,'participants',count(m.id))
 from public.geti_group_calls c join public.geti_group_members m on m.call_id=c.id
 where geti_talk_private.is_member(auth.uid()) and c.ended_at is null and m.left_at is null and m.last_seen>now()-interval '75 seconds'
 group by c.id limit 1
$function$;

alter policy geti_talk_signal_insert on public.geti_talk_signals with check (((sender_id = ( SELECT auth.uid() AS uid)) AND geti_talk_private.can_contact(sender_id, recipient_id) AND (EXISTS ( SELECT 1
   FROM geti_talk_calls c
  WHERE ((c.id = geti_talk_signals.call_id) AND (((c.caller_id = geti_talk_signals.sender_id) AND (c.callee_id = geti_talk_signals.recipient_id)) OR ((c.callee_id = geti_talk_signals.sender_id) AND (c.caller_id = geti_talk_signals.recipient_id))) AND (((c.status = 'ringing'::text) AND (c.created_at > (now() - '00:00:55'::interval))) OR ((c.status = 'accepted'::text) AND (c.answered_at IS NOT NULL) AND (c.updated_at > (now() - '00:01:30'::interval)))))))));
alter policy geti_group_signals_read on public.geti_group_signals using (((recipient_id = ( SELECT auth.uid() AS uid)) AND ( SELECT geti_talk_private.is_member(( SELECT auth.uid() AS uid)) AS is_member) AND (EXISTS ( SELECT 1
   FROM (geti_group_members m
     JOIN geti_group_calls c ON ((c.id = m.call_id)))
  WHERE ((m.id = geti_group_signals.recipient_join) AND (m.user_id = ( SELECT auth.uid() AS uid)) AND (m.call_id = geti_group_signals.call_id) AND (c.ended_at IS NULL))))));

-- Only close rooms without a live member. Old signaling rows still expire independently.
select cron.alter_job(jobid, command := $cleanup$
 update public.geti_group_calls c set ended_at=now() where c.ended_at is null and(not exists(select 1 from public.geti_group_members m where m.call_id=c.id and m.left_at is null and m.last_seen>now()-interval '75 seconds'));
 delete from public.geti_group_signals s where s.created_at<now()-interval '3 hours' or exists(select 1 from public.geti_group_calls c where c.id=s.call_id and c.ended_at<now()-interval '10 minutes');
 delete from public.geti_group_calls where ended_at<now()-interval '7 days';
$cleanup$) from cron.job where jobname='geti-group-call-cleanup';
