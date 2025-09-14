-- Club Hubs (Channels) Management System
create table if not exists public.club_hubs (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  name text not null,
  description text,
  type text not null check (type in ('announcement', 'discussion', 'voice', 'video', 'event', 'project')),
  category text not null default 'general',
  permissions jsonb not null default '{
    "view": ["all"],
    "post": ["admin", "owner"],
    "speak": ["admin", "owner"],
    "share_screen": ["admin", "owner"],
    "moderate": ["admin", "owner", "moderator"]
  }'::jsonb,
  is_pinned boolean not null default false,
  is_archived boolean not null default false,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Hub categories for organization
create table if not exists public.club_hub_categories (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  name text not null,
  description text,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Hub resources (pinned files, links, etc.)
create table if not exists public.club_hub_resources (
  id uuid primary key default gen_random_uuid(),
  hub_id uuid not null references public.club_hubs(id) on delete cascade,
  name text not null,
  type text not null check (type in ('file', 'link', 'text')),
  content text,
  file_url text,
  file_type text,
  is_pinned boolean not null default false,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

-- Hub messages (for discussion hubs)
create table if not exists public.club_hub_messages (
  id uuid primary key default gen_random_uuid(),
  hub_id uuid not null references public.club_hubs(id) on delete cascade,
  user_id uuid not null references public.profiles(id),
  content text not null,
  message_type text not null default 'text' check (message_type in ('text', 'file', 'link', 'poll')),
  metadata jsonb,
  parent_message_id uuid references public.club_hub_messages(id),
  is_pinned boolean not null default false,
  is_edited boolean not null default false,
  edited_at timestamptz,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_club_hubs_club_id on public.club_hubs(club_id);
create index if not exists idx_club_hubs_type on public.club_hubs(type);
create index if not exists idx_club_hubs_category on public.club_hubs(category);
create index if not exists idx_club_hub_categories_club_id on public.club_hub_categories(club_id);
create index if not exists idx_club_hub_resources_hub_id on public.club_hub_resources(hub_id);
create index if not exists idx_club_hub_messages_hub_id on public.club_hubs(id);
create index if not exists idx_club_hub_messages_parent on public.club_hub_messages(parent_message_id);

-- RLS
alter table public.club_hubs enable row level security;
alter table public.club_hub_categories enable row level security;
alter table public.club_hub_resources enable row level security;
alter table public.club_hub_messages enable row level security;

-- Policies for club_hubs
create policy if not exists "club_hubs_select_members"
on public.club_hubs for select
using (
  club_id in (
    select club_id from public.club_members where user_id = auth.uid()
  )
);

create policy if not exists "club_hubs_manage_by_owner_admin"
on public.club_hubs for all
using ( public.is_club_manager(club_id) )
with check ( public.is_club_manager(club_id) );

-- Policies for club_hub_categories
create policy if not exists "club_hub_categories_select_members"
on public.club_hub_categories for select
using (
  club_id in (
    select club_id from public.club_members where user_id = auth.uid()
  )
);

create policy if not exists "club_hub_categories_manage_by_owner_admin"
on public.club_hub_categories for all
using ( public.is_club_manager(club_id) )
with check ( public.is_club_manager(club_id) );

-- Policies for club_hub_resources
create policy if not exists "club_hub_resources_select_members"
on public.club_hub_resources for select
using (
  hub_id in (
    select id from public.club_hubs where club_id in (
      select club_id from public.club_members where user_id = auth.uid()
    )
  )
);

create policy if not exists "club_hub_resources_manage_by_owner_admin"
on public.club_hub_resources for all
using (
  hub_id in (
    select id from public.club_hubs where club_id in (
      select club_id from public.club_members where user_id = auth.uid() and role in ('owner', 'admin')
    )
  )
)
with check (
  hub_id in (
    select id from public.club_hubs where club_id in (
      select club_id from public.club_members where user_id = auth.uid() and role in ('owner', 'admin')
    )
  )
);

-- Policies for club_hub_messages
create policy if not exists "club_hub_messages_select_members"
on public.club_hub_messages for select
using (
  hub_id in (
    select id from public.club_hubs where club_id in (
      select club_id from public.club_members where user_id = auth.uid()
    )
  )
);

create policy if not exists "club_hub_messages_insert_members"
on public.club_hub_messages for insert
with check (
  auth.uid() = user_id and
  hub_id in (
    select id from public.club_hubs where club_id in (
      select club_id from public.club_members where user_id = auth.uid()
    )
  )
);

create policy if not exists "club_hub_messages_update_own"
on public.club_hub_messages for update
using ( auth.uid() = user_id );

create policy if not exists "club_hub_messages_delete_own_or_moderator"
on public.club_hub_messages for delete
using (
  auth.uid() = user_id or
  hub_id in (
    select id from public.club_hubs where club_id in (
      select club_id from public.club_members where user_id = auth.uid() and role in ('owner', 'admin', 'moderator')
    )
  )
);

-- Function to check if user can perform action in hub
create or replace function public.can_perform_hub_action(
  p_user_id uuid,
  p_hub_id uuid,
  p_action text
)
returns boolean language sql stable as $$
  select exists (
    select 1 from public.club_hubs ch
    join public.club_members cm on ch.club_id = cm.club_id
    where ch.id = p_hub_id
      and cm.user_id = p_user_id
      and (
        -- Check if user has permission based on role
        (p_action = 'view' and ch.permissions->>'view' = 'all') or
        (p_action = 'post' and cm.role in (select jsonb_array_elements_text(ch.permissions->'post'))) or
        (p_action = 'speak' and cm.role in (select jsonb_array_elements_text(ch.permissions->'speak'))) or
        (p_action = 'share_screen' and cm.role in (select jsonb_array_elements_text(ch.permissions->'share_screen'))) or
        (p_action = 'moderate' and cm.role in (select jsonb_array_elements_text(ch.permissions->'moderate')))
      )
  );
$$;
