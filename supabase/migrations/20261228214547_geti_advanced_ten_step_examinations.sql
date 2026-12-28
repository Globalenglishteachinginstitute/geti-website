create table public.geti_advanced_exam_attempts (
 candidate_id text primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('english proficiency','expert')),
 version integer not null default 1 check(version=1),
 current_step smallint not null default 1 check(current_step between 1 and 10),
 answers jsonb not null default '{}'::jsonb check(jsonb_typeof(answers)='object'),
 step_results jsonb not null default '[]'::jsonb check(jsonb_typeof(step_results)='array' and jsonb_array_length(step_results)<=10),
 unlock_at timestamptz not null default now(),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 finished_at timestamptz,
 constraint geti_advanced_finished_check check(finished_at is null or jsonb_array_length(step_results)=10)
);
create index geti_advanced_exam_owner_idx on public.geti_advanced_exam_attempts(user_id,kind,created_at desc);
alter table public.geti_advanced_exam_attempts enable row level security;
revoke all on public.geti_advanced_exam_attempts from public,anon,authenticated;
grant select,insert,update,delete on public.geti_advanced_exam_attempts to service_role;
-- Existing results remain intact. Stop direct client inserts for these two server-graded assessments.
create policy geti_advanced_server_graded on public.exam_results as restrictive for insert to authenticated with check (
  trim(regexp_replace(regexp_replace(regexp_replace(regexp_replace(lower(coalesce(program,'')), '\m[0-9]{1,4}[ -]*(hours?|hrs?|h)\M', ' ', 'g'), '[^a-z0-9]+', ' ', 'g'), '\mexam(ination)?\M', ' ', 'g'), '\s+', ' ', 'g')) not in ('expert','english expert','expert english','english proficiency','english language proficiency','proficiency of english')
);
create table public.geti_advanced_question_sets (
 kind text not null check(kind in ('english proficiency','expert')),
 step smallint not null check(step between 1 and 10),
 version smallint not null default 1,
 questions jsonb not null check(jsonb_typeof(questions)='array' and jsonb_array_length(questions)=150),
 primary key(kind,step,version)
);
alter table public.geti_advanced_question_sets enable row level security;
revoke all on public.geti_advanced_question_sets from public,anon,authenticated;
grant select,insert on public.geti_advanced_question_sets to service_role;
