create table public.ep_teacher_requests(
 member uuid primary key default auth.uid() references public.ep_members on delete cascade,
 experience text not null check(length(trim(experience)) between 10 and 1200),
 created timestamptz default now()
);
create table public.ep_lessons(
 id uuid primary key default gen_random_uuid(),
 teacher uuid not null default auth.uid() references public.ep_members on delete cascade,
 title text not null check(length(trim(title)) between 2 and 120),
 description text not null check(length(description) between 1 and 1200),
 level text not null check(level in ('All levels','A1','A2','B1','B2','C1','C2')),
 starts timestamptz not null, minutes integer not null check(minutes between 15 and 180),
 capacity integer not null check(capacity between 1 and 30),
 published boolean not null default false
);
create index ep_lesson_calendar on public.ep_lessons(teacher,starts);
create table public.ep_bookings(
 lesson uuid references public.ep_lessons on delete cascade,
 student uuid default auth.uid() references public.ep_members on delete cascade,
 created timestamptz default now(),primary key(lesson,student)
);
create index ep_student_agenda on public.ep_bookings(student);
create table public.ep_lesson_items(
 id uuid primary key default gen_random_uuid(), lesson uuid not null references public.ep_lessons on delete cascade,
 author uuid not null default auth.uid() references public.ep_members on delete cascade,
 kind text not null check(kind in ('Lesson','Exercise','Board','Question','Reply','Resource')),
 body text not null check(length(trim(body)) between 1 and 8000),
 attachment text check(length(attachment)<240), created timestamptz not null default now()
);
create index ep_lesson_timeline on public.ep_lesson_items(lesson,created);
alter table public.ep_teacher_requests enable row level security;
alter table public.ep_lessons enable row level security;
alter table public.ep_bookings enable row level security;
alter table public.ep_lesson_items enable row level security;
revoke all on public.ep_teacher_requests,public.ep_lessons,public.ep_bookings,public.ep_lesson_items from public,anon,authenticated;
grant select,delete on public.ep_teacher_requests,public.ep_lessons,public.ep_bookings,public.ep_lesson_items to authenticated;
grant insert(experience) on public.ep_teacher_requests to authenticated;
grant insert(title,description,level,starts,minutes,capacity),update(published) on public.ep_lessons to authenticated;
grant insert(lesson,kind,body,attachment) on public.ep_lesson_items to authenticated;
create function public.ep_teaches(lid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select public.ep_role() in ('teacher','admin') and exists(select from public.ep_lessons where id=lid and teacher=auth.uid()) $$;
create function public.ep_attends(lid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select public.ep_teaches(lid) or exists(select from public.ep_lessons l join public.ep_members t on t.id=l.teacher
 join public.ep_bookings b on b.lesson=l.id where l.id=lid and l.published and t.role in ('teacher','admin') and b.student=auth.uid() and public.ep_ok(l.teacher)) $$;
create function public.ep_enrol(lid uuid) returns void language plpgsql security definer set search_path='' as $$
declare l public.ep_lessons;begin
 select * into l from public.ep_lessons where id=lid for update;
 if l.id is null or not l.published or l.teacher=auth.uid() or not coalesce(public.ep_ok(l.teacher),false)
 or l.starts+make_interval(mins=>l.minutes)<=now() or not exists(select from public.ep_members where id=l.teacher and visible and role in ('teacher','admin'))
 then raise exception 'This class is unavailable.';end if;
 if exists(select from public.ep_bookings where student=auth.uid() and lesson=lid) then return;end if;
 if (select count(*) from public.ep_bookings where lesson=lid)>=l.capacity then raise exception 'This class is full.';end if;
 insert into public.ep_bookings(lesson,student) values(lid,auth.uid());end $$;
create function public.ep_seats() returns table(lesson uuid,taken bigint) language sql stable security definer set search_path='' as $$
 select l.id,count(b.student) from public.ep_lessons l left join public.ep_bookings b on b.lesson=l.id
 where (l.published and public.ep_ok(l.teacher)) or public.ep_teaches(l.id) group by l.id $$;
create function public.ep_roll(lid uuid) returns table(student uuid,display_name text) language sql stable security definer set search_path='' as $$
 select b.student,m.name from public.ep_bookings b join public.ep_members m on m.id=b.student where b.lesson=lid and public.ep_teaches(lid) $$;
revoke execute on function public.ep_teaches(uuid),public.ep_attends(uuid),public.ep_enrol(uuid),public.ep_seats(),public.ep_roll(uuid) from public,anon;
grant execute on function public.ep_teaches(uuid),public.ep_attends(uuid),public.ep_enrol(uuid),public.ep_seats(),public.ep_roll(uuid) to authenticated;
create policy teacher_submit on public.ep_teacher_requests for insert to authenticated with check(member=auth.uid() and public.ep_role()='student');
create policy teacher_read on public.ep_teacher_requests for select to authenticated using(member=auth.uid() or public.ep_role()='admin');
create policy teacher_clear on public.ep_teacher_requests for delete to authenticated using(member=auth.uid() or public.ep_role()='admin');
create policy lesson_list on public.ep_lessons for select to authenticated using(teacher=auth.uid() or public.ep_role()='admin' or public.ep_attends(id) or (published and public.ep_ok(teacher) and exists(select from public.ep_members m where m.id=teacher and m.visible and m.role in ('teacher','admin'))));
create policy lesson_create on public.ep_lessons for insert to authenticated with check(teacher=auth.uid() and public.ep_role() in ('teacher','admin'));
create policy lesson_publish on public.ep_lessons for update to authenticated using(public.ep_teaches(id)) with check(teacher=auth.uid() and (not published or exists(select from public.ep_members where id=auth.uid() and visible)));
create policy lesson_cancel on public.ep_lessons for delete to authenticated using(public.ep_teaches(id) or public.ep_role()='admin');
create policy booking_read on public.ep_bookings for select to authenticated using(student=auth.uid() or public.ep_teaches(lesson));
create policy booking_cancel on public.ep_bookings for delete to authenticated using(student=auth.uid() or public.ep_teaches(lesson));
create policy lesson_read on public.ep_lesson_items for select to authenticated using(public.ep_attends(lesson));
create policy lesson_post on public.ep_lesson_items for insert to authenticated with check(author=auth.uid() and ((public.ep_teaches(lesson) and (attachment is null or split_part(attachment,'/',1)=lesson::text)) or (public.ep_attends(lesson) and kind in ('Question','Reply') and attachment is null)));
create policy lesson_moderate on public.ep_lesson_items for delete to authenticated using(author=auth.uid() or public.ep_teaches(lesson));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)values('ep-class','ep-class',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf','audio/mpeg','video/mp4']);
create policy lesson_upload on storage.objects for insert to authenticated with check(bucket_id='ep-class' and exists(select from public.ep_lessons l where l.id::text=split_part(name,'/',1) and public.ep_teaches(l.id)));
create policy lesson_download on storage.objects for select to authenticated using(bucket_id='ep-class' and exists(select from public.ep_lessons l where l.id::text=split_part(name,'/',1) and public.ep_attends(l.id)));
create policy lesson_remove on storage.objects for delete to authenticated using(bucket_id='ep-class' and exists(select from public.ep_lessons l where l.id::text=split_part(name,'/',1) and public.ep_teaches(l.id)));
alter publication supabase_realtime add table public.ep_lesson_items;
