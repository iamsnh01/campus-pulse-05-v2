-- RLS policies to allow club managers to create and manage events

-- Ensure RLS is enabled (safe if already enabled)
alter table if exists public.club_events enable row level security;

-- Allow owners/admins/team_leads to insert events for their club
create policy if not exists "club_events_insert_by_managers"
on public.club_events for insert
with check (
  created_by = auth.uid() and
  exists (
    select 1
    from public.club_members cm
    where cm.club_id = club_events.club_id
      and cm.user_id = auth.uid()
      and cm.role in ('owner','admin','team_lead')
  )
);

-- Allow owners/admins/team_leads to update events for their club
create policy if not exists "club_events_update_by_managers"
on public.club_events for update
using (
  exists (
    select 1
    from public.club_members cm
    where cm.club_id = club_events.club_id
      and cm.user_id = auth.uid()
      and cm.role in ('owner','admin','team_lead')
  )
)
with check (
  exists (
    select 1
    from public.club_members cm
    where cm.club_id = club_events.club_id
      and cm.user_id = auth.uid()
      and cm.role in ('owner','admin','team_lead')
  )
);


