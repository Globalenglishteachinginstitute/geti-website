-- Add-only migration. Existing advanced attempts and results are untouched.
create table if not exists public.geti_flat_exam_control (
 id boolean primary key default true check (id=true),
 enabled boolean not null default false,
 updated_at timestamptz not null default now()
);
insert into public.geti_flat_exam_control(id,enabled) values(true,false) on conflict(id) do nothing;
create table if not exists public.geti_flat_exam_attempts (
 candidate_id text primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null,
 format_version integer not null default 1 check(format_version=1),
 answers jsonb not null default '{}'::jsonb check(jsonb_typeof(answers)='object'),
 subject_results jsonb not null default '[]'::jsonb check(jsonb_typeof(subject_results)='array' and jsonb_array_length(subject_results)<=10),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 finished_at timestamptz,
 check(finished_at is null or jsonb_array_length(subject_results)=10)
);
create index if not exists geti_flat_attempt_owner_kind_idx on public.geti_flat_exam_attempts(user_id,kind,created_at desc);
alter table public.geti_flat_exam_control enable row level security;
alter table public.geti_flat_exam_attempts enable row level security;
revoke all on public.geti_flat_exam_control,public.geti_flat_exam_attempts from anon,authenticated,public;
grant select,insert,update,delete on public.geti_flat_exam_control,public.geti_flat_exam_attempts to service_role;
