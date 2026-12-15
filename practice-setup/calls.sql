create table public.ep_signals(
 call_id uuid primary key references public.ep_events(id) on delete cascade,
 offer text check(length(offer)<65536),answer text check(length(answer)<65536),
 ended boolean default false not null,expires timestamptz default now()+interval '100 seconds' not null
);
alter table public.ep_signals enable row level security;
revoke all on public.ep_signals from public,anon,authenticated;
create function public.ep_signal(cid uuid,op text,payload text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare ev public.ep_events; sig public.ep_signals; uid uuid:=auth.uid();
begin
 select * into ev from public.ep_events where id=cid and kind in ('voice','video');
 if uid is null or ev.id is null or uid not in (ev.sender,ev.recipient) or not public.ep_ok(ev.sender) or not public.ep_ok(ev.recipient) then raise exception 'Call unavailable';end if;
 if op='offer' then
 if uid<>ev.sender or now()-ev.created>interval '45 seconds' or payload is null or not exists(select from public.ep_members where id=ev.recipient and calls and visible) then raise exception 'Call unavailable';end if;
 delete from public.ep_signals where expires<now();
 insert into public.ep_signals(call_id,offer)values(cid,payload);
 elsif op='answer' then
 if uid<>ev.recipient or payload is null then raise exception 'Access denied';end if;
 update public.ep_signals set answer=payload,offer=null where call_id=cid and not ended and answer is null and expires>now();
 if not found then raise exception 'Call expired';end if;
 elsif op='end' then
 update public.ep_signals set ended=true,offer=null,answer=null where call_id=cid;
 elsif op<>'read' then raise exception 'Unknown action';end if;
 select * into sig from public.ep_signals where call_id=cid and expires>now();
 return jsonb_build_object('offer',case when uid=ev.recipient then sig.offer end,'answer',case when uid=ev.sender then sig.answer end,'ended',sig.ended,'expired',ev.created<now()-interval '90 seconds');
end$$;
revoke all on function public.ep_signal(uuid,text,text) from public,anon;
grant execute on function public.ep_signal(uuid,text,text) to authenticated;
