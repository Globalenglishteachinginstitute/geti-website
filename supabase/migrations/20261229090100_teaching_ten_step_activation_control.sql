create table public.geti_teaching_assessment_control (
 id boolean primary key default true check(id),
 enabled boolean not null default false,
 updated_at timestamptz not null default now()
);
alter table public.geti_teaching_assessment_control enable row level security;
revoke all on table public.geti_teaching_assessment_control from public,anon,authenticated;
grant select on table public.geti_teaching_assessment_control to service_role;
insert into public.geti_teaching_assessment_control (id,enabled) values (true,false);