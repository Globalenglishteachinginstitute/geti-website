create table if not exists public.geti_certificate_applications (
  id uuid primary key default gen_random_uuid(),
  exam_result_id bigint not null unique references public.exam_results(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  purpose text not null check (purpose in ('Employment','Further Studies','Professional Development','Personal Use','Other')),
  platform text check (platform in ('Facebook','LinkedIn','Instagram','WhatsApp','TikTok','X','Other')),
  post_url text check (char_length(post_url)<=2000),
  screenshot_path text,
  status text not null default 'SUBMITTED' check (status in ('SUBMITTED','APPROVED','CORRECTION_REQUESTED')),
  review_note text check (char_length(review_note)<=500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  reviewed_at timestamptz
);
alter table public.geti_certificate_applications enable row level security;
revoke all on public.geti_certificate_applications from anon, authenticated, public;
grant select,insert,update,delete on public.geti_certificate_applications to service_role;
create index if not exists geti_cert_application_user_idx on public.geti_certificate_applications(user_id);
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('geti-certificate-share-proof','geti-certificate-share-proof',false,10485760,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- Resume unfinished certificate applications (private account draft).
create table if not exists public.geti_certificate_application_drafts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  exam_result_id bigint not null references public.exam_results(id) on delete cascade,
  stage text not null default 'details' check(stage in ('details','share')),
  purpose text check(purpose is null or purpose in ('Employment','Further Studies','Professional Development','Personal Use','Other')),
  confirmed boolean not null default false,
  platform text check(platform is null or platform in ('Facebook','LinkedIn','Instagram','WhatsApp','TikTok','X','Other')),
  post_url text check(char_length(post_url)<=2000),
  updated_at timestamptz not null default now()
);
alter table public.geti_certificate_application_drafts enable row level security;
revoke all on public.geti_certificate_application_drafts from anon,authenticated,public;
grant select,insert,update,delete on public.geti_certificate_application_drafts to service_role;
