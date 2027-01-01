
create table public.geti_holiday_calendar_cache (
 event_key text not null check (event_key in ('fitr','adha','holi','diwali','lunar_new_year','mid_autumn')),
 event_year integer not null check (event_year between 2027 and 2199),
 holiday_date date not null,
 source text not null check (source in ('baseline','officeholidays')),
 checked_at timestamptz not null default now(),
 primary key(event_key,event_year),
 check (extract(year from holiday_date)=event_year)
);
alter table public.geti_holiday_calendar_cache enable row level security;
revoke all on public.geti_holiday_calendar_cache from public,anon,authenticated;
grant select,insert,update on public.geti_holiday_calendar_cache to service_role;
create table geti_maintenance.holiday_feed_requests (
 country text primary key check(country in ('madagascar','india','china')),
 request_id bigint not null,
 requested_at timestamptz not null default now(),
 processed_at timestamptz,
 last_http_status integer,
 matched_events integer,
 error_summary text
);
alter table geti_maintenance.holiday_feed_requests enable row level security;
revoke all on geti_maintenance.holiday_feed_requests from public,anon,authenticated;
insert into public.geti_holiday_calendar_cache(event_key,event_year,holiday_date,source)
select key,extract(year from day)::int,day,'baseline' from (values
 ('fitr',date '2027-03-10'),('adha',date '2027-05-17'),('holi',date '2027-03-22'),('diwali',date '2027-10-29'),('lunar_new_year',date '2027-02-06'),('mid_autumn',date '2027-09-15'),
 ('fitr',date '2028-02-27'),('adha',date '2028-05-05'),('holi',date '2028-03-11'),('diwali',date '2028-10-17'),('lunar_new_year',date '2028-01-26'),('mid_autumn',date '2028-10-03'),
 ('fitr',date '2029-02-15'),('adha',date '2029-04-24'),('holi',date '2029-03-01'),('diwali',date '2029-11-05'),('lunar_new_year',date '2029-02-13'),('mid_autumn',date '2029-09-22'),
 ('fitr',date '2030-02-05'),('adha',date '2030-04-14'),('holi',date '2030-03-20'),('diwali',date '2030-10-26'),('lunar_new_year',date '2030-02-03'),('mid_autumn',date '2030-09-12'),
 ('fitr',date '2031-01-25'),('adha',date '2031-04-03'),('holi',date '2031-03-09'),('diwali',date '2031-11-14'),('lunar_new_year',date '2031-01-23'),('mid_autumn',date '2031-10-01')
) v(key,day);
create function geti_maintenance.fetch_holiday_feeds() returns integer language plpgsql security invoker set search_path='' as $$
declare c text; rid bigint; n integer:=0;
begin
 foreach c in array array['madagascar','india','china'] loop
   rid:=net.http_get(url:='https://www.officeholidays.com/ics-all/'||c,timeout_milliseconds:=30000);
   insert into geti_maintenance.holiday_feed_requests(country,request_id,requested_at)
   values(c,rid,now()) on conflict(country) do update set request_id=excluded.request_id,requested_at=excluded.requested_at,processed_at=null,last_http_status=null,matched_events=null,error_summary=null;
   n:=n+1;
 end loop;
 return n;
end $$;
create function geti_maintenance.apply_holiday_feeds() returns integer language plpgsql security invoker set search_path='' as $$
declare req record; r record; n integer:=0; matched integer; result_date date; old_date date; changed integer;
begin
 for req in select f.*,h.status_code,h.content,h.error_msg from geti_maintenance.holiday_feed_requests f left join net._http_response h on h.id=f.request_id where f.processed_at is null for update of f loop
  if req.status_code is null and req.error_msg is null and req.requested_at>now()-interval '10 minutes' then continue; end if;
  if req.status_code is distinct from 200 or req.content is null or length(req.content)>1000000 or left(req.content,15)<>'BEGIN:VCALENDAR' then
   update geti_maintenance.holiday_feed_requests set processed_at=now(),last_http_status=req.status_code,matched_events=0,error_summary='Feed unavailable or invalid; previous calendar retained' where country=req.country;
   continue;
  end if;
  matched:=0;
  for r in
   with events as (
    select e[1] as v from regexp_matches(regexp_replace(req.content,E'\\r?\\n[ \\t]','','g'),'BEGIN:VEVENT([\s\S]*?)END:VEVENT','g') e
   ), parts as (
    select substring(v from 'DTSTART[^:]*:([0-9]{8})[\r\n]') as raw_date,
    lower(trim(regexp_replace(substring(v from 'SUMMARY[^:]*:([^\r\n]+)'), ' \([^)]*\)$',''))) as label from events
   ), classified as (
    select raw_date,case
    when req.country='madagascar' and label in ('eid ul-fitr','eid al-fitr','eid el fitr','eid al fitr','eid-ul-fitr') then 'fitr'
    when req.country='madagascar' and label in ('eid al adha','eid al-adha','eid ul-adha','eid-ul-adha','eid el kebir','eid al adha (tentative date)') then 'adha'
    when req.country='india' and label='holi' then 'holi'
    when req.country='india' and label in ('diwali','deepavali','diwali/deepavali') then 'diwali'
    when req.country='china' and label in ('spring festival','chinese new year','lunar new year') then 'lunar_new_year'
    when req.country='china' and label in ('mid-autumn festival','mid autumn festival') then 'mid_autumn' end as key
    from parts where raw_date ~ '^[0-9]{8}$'
   ), valid as (
    select distinct key,to_date(raw_date,'YYYYMMDD') as day from classified where key is not null and raw_date between '20270101' and '21991231'
    and raw_date ~ '^[0-9]{4}(0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])$'
   )
   select key,extract(year from day)::int as yr,array_agg(day order by day) as days from valid group by key,extract(year from day)
  loop
   if r.days[array_length(r.days,1)]-r.days[1]>3 then continue; end if;
   select holiday_date into old_date from public.geti_holiday_calendar_cache where event_key=r.key and event_year=r.yr;
   -- If regional listings disagree, prefer the last known date when supplied; otherwise use
   -- the middle date for Diwali and the first date for Holi. One greeting per event/year.
   result_date:=case when old_date=any(r.days) then old_date when r.key='diwali' then r.days[(array_length(r.days,1)+1)/2] else r.days[1] end;
   matched:=matched+1;
   -- Freeze dates within two days to avoid duplicate greetings when tentative dates move.
   if old_date is not null and old_date <= current_date+2 and result_date<>old_date then continue; end if;
   if result_date <= current_date+2 and (old_date is null or result_date<>old_date) then continue; end if;
   insert into public.geti_holiday_calendar_cache(event_key,event_year,holiday_date,source,checked_at)
   values(r.key,r.yr,result_date,'officeholidays',now())
   on conflict(event_key,event_year) do update set holiday_date=excluded.holiday_date,source=excluded.source,checked_at=excluded.checked_at;
   get diagnostics changed=row_count; n:=n+changed;
  end loop;
  update geti_maintenance.holiday_feed_requests set processed_at=now(),last_http_status=req.status_code,matched_events=matched,error_summary=case when matched=0 then 'No recognized holiday dates; previous calendar retained' else null end where country=req.country;
 end loop;
 return n;
end $$;
revoke all on function geti_maintenance.fetch_holiday_feeds() from public,anon,authenticated;
revoke all on function geti_maintenance.apply_holiday_feeds() from public,anon,authenticated;
