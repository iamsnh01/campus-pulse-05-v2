-- Club Applications Table
create table if not exists public.club_applications (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  message text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  rejection_reason text,
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists idx_club_applications_club_id on public.club_applications(club_id);
create index if not exists idx_club_applications_user_id on public.club_applications(user_id);
create index if not exists idx_club_applications_status on public.club_applications(status);

-- RLS
alter table public.club_applications enable row level security;

-- Policies
create policy if not exists "club_applications_select_members"
on public.club_applications for select
using (
  club_id in (
    select club_id from public.club_members where user_id = auth.uid()
  )
);

create policy if not exists "club_applications_insert_users"
on public.club_applications for insert
with check (auth.uid() = user_id);

create policy if not exists "club_applications_update_by_owner_admin"
on public.club_applications for update
using ( public.is_club_manager(club_id) )
with check ( public.is_club_manager(club_id) );
