-- Club roles and multi-role mapping
-- Tables: club_roles, club_member_roles

create table if not exists public.club_roles (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  name text not null,
  is_core boolean not null default false,
  category text not null default 'member', -- core | management | member
  permissions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_club_roles_club_id on public.club_roles(club_id);

create table if not exists public.club_member_roles (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  member_id uuid not null references public.club_members(id) on delete cascade,
  role_id uuid not null references public.club_roles(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  unique (member_id, role_id)
);

create index if not exists idx_club_member_roles_member_id on public.club_member_roles(member_id);
create index if not exists idx_club_member_roles_role_id on public.club_member_roles(role_id);

-- RLS
alter table public.club_roles enable row level security;
alter table public.club_member_roles enable row level security;

-- Helper: is owner or admin of club
create or replace function public.is_club_manager(p_club_id uuid)
returns boolean language sql stable as $$
  select exists (
    select 1 from public.club_members m
    where m.club_id = p_club_id
      and m.user_id = auth.uid()
      and m.role in ('owner','admin')
  );
$$;

-- Policies for club_roles
create policy if not exists "club_roles_select_members"
on public.club_roles for select
using (
  club_id in (
    select club_id from public.club_members where user_id = auth.uid()
  )
);

create policy if not exists "club_roles_manage_by_owner_admin"
on public.club_roles for all
using ( public.is_club_manager(club_id) )
with check ( public.is_club_manager(club_id) );

-- Policies for club_member_roles
create policy if not exists "club_member_roles_select_members"
on public.club_member_roles for select
using (
  club_id in (
    select club_id from public.club_members where user_id = auth.uid()
  )
);

create policy if not exists "club_member_roles_manage_by_owner_admin"
on public.club_member_roles for all
using ( public.is_club_manager(club_id) )
with check ( public.is_club_manager(club_id) );


