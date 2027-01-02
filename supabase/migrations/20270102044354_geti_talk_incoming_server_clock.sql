-- Incoming call validity uses database time, never the learner's device clock.
create function public.geti_talk_pending_incoming() returns jsonb
language sql stable security invoker set search_path = '' as $$
 select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object('remaining_ms',
    greatest(0, floor(extract(epoch from (c.created_at + interval '55 seconds' - now())) * 1000))::integer)
    order by c.created_at desc), '[]'::jsonb)
 from (
   select id,caller_id,callee_id,kind,status,created_at,updated_at,answered_at
   from public.geti_talk_calls
   where callee_id=(select auth.uid()) and status='ringing' and created_at>now()-interval '55 seconds'
   order by created_at desc limit 4
 ) c
$$;
revoke execute on function public.geti_talk_pending_incoming() from public, anon;
grant execute on function public.geti_talk_pending_incoming() to authenticated;
