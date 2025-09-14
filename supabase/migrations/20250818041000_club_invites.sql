-- Club Invites and Join Links
create table if not exists public.club_invites (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  email text,
  code text,
  max_uses int default 1,
  uses int default 0,
  expires_at timestamptz,
  created_by uuid not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_club_invites_club_id on public.club_invites(club_id);
create index if not exists idx_club_invites_code on public.club_invites(code);

alter table public.club_invites enable row level security;

create policy if not exists "club_invites_select_members"
on public.club_invites for select
using (
  club_id in (
    select club_id from public.club_members where user_id = auth.uid()
  )
);

create policy if not exists "club_invites_manage_by_owner_admin"
on public.club_invites for all
using ( public.is_club_manager(club_id) )
with check ( public.is_club_manager(club_id) );


