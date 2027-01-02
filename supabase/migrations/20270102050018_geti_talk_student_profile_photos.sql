create table public.geti_talk_avatars (
 user_id uuid primary key references auth.users(id) on delete cascade,
 photo text not null check (octet_length(photo) between 30 and 32768 and photo ~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]+={0,2}$')
);
alter table public.geti_talk_avatars enable row level security;
revoke all on table public.geti_talk_avatars from public, anon, authenticated;
grant select, insert, update, delete on table public.geti_talk_avatars to authenticated;
create policy "Verified GETI students view profile photos" on public.geti_talk_avatars for select to authenticated using ((select geti_talk_private.is_member(auth.uid())) and geti_talk_private.is_member(user_id));
create policy "Student inserts own photo" on public.geti_talk_avatars for insert to authenticated with check (user_id=(select auth.uid()) and (select geti_talk_private.is_member(auth.uid())));
create policy "Student changes own photo" on public.geti_talk_avatars for update to authenticated using (user_id=(select auth.uid()) and (select geti_talk_private.is_member(auth.uid()))) with check (user_id=(select auth.uid()) and (select geti_talk_private.is_member(auth.uid())));
create policy "Student removes own photo" on public.geti_talk_avatars for delete to authenticated using (user_id=(select auth.uid()) and (select geti_talk_private.is_member(auth.uid())));
