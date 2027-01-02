create or replace function geti_talk_private.guard_call() returns trigger language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid();
begin
 if tg_op='INSERT' then
  if who is null or who<>new.caller_id or not geti_talk_private.can_contact(new.caller_id,new.callee_id) then raise exception 'Call not allowed.';end if;
  perform pg_advisory_xact_lock(hashtextextended('geti-talk:'||least(new.caller_id,new.callee_id)::text,0));
  perform pg_advisory_xact_lock(hashtextextended('geti-talk:'||greatest(new.caller_id,new.callee_id)::text,0));
  if exists(select 1 from public.geti_talk_calls c where (c.caller_id in(new.caller_id,new.callee_id) or c.callee_id in(new.caller_id,new.callee_id)) and ((c.status='ringing' and c.created_at>now()-interval '55 seconds') or (c.status='accepted' and c.updated_at>now()-interval '90 seconds' and c.answered_at>now()-interval '3 hours'))) then raise exception 'A learner is already in a call.';end if;
  if exists(select 1 from public.geti_talk_calls c where c.caller_id=who and c.created_at>now()-interval '8 seconds') then raise exception 'Please wait a moment before calling again.';end if;
  new.status='ringing';new.created_at=now();new.updated_at=now();new.answered_at=null;return new;
 end if;
 if who is null or who not in(old.caller_id,old.callee_id) or not geti_talk_private.is_member(who) then raise exception 'Call not allowed.';end if;
 if new.status=old.status then
  if old.status='accepted' and old.answered_at>now()-interval '3 hours' and old.updated_at>now()-interval '90 seconds' then new.updated_at=now();return new;end if;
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
end$$;

-- Signaling is transient; retain private SDP/ICE only while needed.
select cron.schedule('geti-talk-expire-signals','17 3 * * *',$job$delete from public.geti_talk_signals where created_at < now()-interval '24 hours'$job$);
