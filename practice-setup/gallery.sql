alter table public.ep_members add column decor smallint not null default 0 check(decor between 0 and 5);
grant insert(decor),update(decor) on public.ep_members to authenticated;
create table public.ep_gallery(
 owner uuid not null default auth.uid() references public.ep_members(id) on delete cascade,
 slot smallint not null check(slot between 1 and 12),
 photo text not null check(length(photo) between 30 and 340000 and left(photo,23)='data:image/jpeg;base64,'),
 primary key(owner,slot)
);
alter table public.ep_gallery enable row level security;
revoke all on public.ep_gallery from public,anon,authenticated;
grant select,delete,insert(slot,photo) on public.ep_gallery to authenticated;
create policy album_view on public.ep_gallery for select to authenticated using (
 owner=auth.uid() or (public.ep_ok(owner) and exists(select 1 from public.ep_members m where m.id=owner and m.visible))
);
create policy album_add on public.ep_gallery for insert to authenticated with check(owner=auth.uid() and public.ep_ok(owner));
create policy album_remove on public.ep_gallery for delete to authenticated using(owner=auth.uid());
