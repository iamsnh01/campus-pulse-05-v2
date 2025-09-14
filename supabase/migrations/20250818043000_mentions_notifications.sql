-- Comprehensive Mentions & Notifications System
-- Channel taxonomy, mention types, notification levels, and routing

-- Channel taxonomy and default settings
create table if not exists public.club_channels (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  name text not null,
  description text,
  type text not null check (type in ('general', 'announcements', 'events', 'committee', 'project', 'social')),
  default_posting text not null default 'everyone' check (default_posting in ('everyone', 'admins_only', 'read_only')),
  default_notifications text not null default 'mentions_only' check (default_notifications in ('all_messages', 'mentions_only', 'priority', 'muted')),
  mention_permissions jsonb not null default '{
    "allow_everyone": false,
    "allow_here": false,
    "allow_role_mentions": true,
    "allow_user_mentions": true,
    "max_role_mentions": 5,
    "max_audience": 500
  }'::jsonb,
  is_pinned boolean not null default false,
  is_archived boolean not null default false,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Channel mention aliases (system aliases like @mods, @staff)
create table if not exists public.club_mention_aliases (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  alias text not null,
  target_roles text[] not null,
  is_mentionable boolean not null default true,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique(club_id, alias)
);

-- User notification preferences per channel
create table if not exists public.club_user_notifications (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  channel_id uuid not null references public.club_channels(id) on delete cascade,
  notification_level text not null default 'mentions_only' check (notification_level in ('all_messages', 'mentions_only', 'priority', 'muted')),
  allow_priority_bypass boolean not null default true,
  keywords text[] default '{}',
  snooze_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(club_id, user_id, channel_id)
);

-- Global user notification settings
create table if not exists public.club_user_global_notifications (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  do_not_disturb boolean not null default false,
  quiet_hours_start time default '23:00',
  quiet_hours_end time default '07:00',
  mobile_push_only_when_desktop_inactive boolean not null default true,
  email_digest_frequency text not null default 'weekly' check (email_digest_frequency in ('never', 'daily', 'weekly')),
  allow_priority_bypass_quiet_hours boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(club_id, user_id)
);

-- Message mentions tracking
create table if not exists public.club_message_mentions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.club_hub_messages(id) on delete cascade,
  mentioned_user_id uuid references public.profiles(id),
  mentioned_role_id uuid references public.club_roles(id),
  mention_type text not null check (mention_type in ('user', 'role', 'everyone', 'here')),
  is_silent boolean not null default false,
  created_at timestamptz not null default now()
);

-- Notification audit log
create table if not exists public.club_notification_audit (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  user_id uuid not null references public.profiles(id),
  action text not null check (action in ('mention_everyone', 'mention_here', 'mention_role', 'mention_user', 'mass_mention')),
  channel_id uuid not null references public.club_channels(id),
  audience_count integer not null,
  message_preview text,
  created_at timestamptz not null default now()
);

-- Mass mention cooldowns and rate limiting
create table if not exists public.club_mention_cooldowns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  club_id uuid not null references public.clubs(id) on delete cascade,
  mention_type text not null check (mention_type in ('everyone', 'here', 'mass_role')),
  last_used timestamptz not null default now(),
  usage_count integer not null default 1,
  is_muted boolean not null default false,
  muted_until timestamptz,
  created_at timestamptz not null default now(),
  unique(user_id, club_id, mention_type)
);

-- Indexes for performance
create index if not exists idx_club_channels_club_id on public.club_channels(club_id);
create index if not exists idx_club_channels_type on public.club_channels(type);
create index if not exists idx_club_mention_aliases_club_id on public.club_mention_aliases(club_id);
create index if not exists idx_club_user_notifications_user_channel on public.club_user_notifications(user_id, channel_id);
create index if not exists idx_club_user_global_notifications_user on public.club_user_global_notifications(user_id);
create index if not exists idx_club_message_mentions_message on public.club_message_mentions(message_id);
create index if not exists idx_club_notification_audit_user on public.club_notification_audit(user_id);
create index if not exists idx_club_mention_cooldowns_user on public.club_mention_cooldowns(user_id);

-- RLS Policies
alter table public.club_channels enable row level security;
alter table public.club_mention_aliases enable row level security;
alter table public.club_user_notifications enable row level security;
alter table public.club_user_global_notifications enable row level security;
alter table public.club_message_mentions enable row level security;
alter table public.club_notification_audit enable row level security;
alter table public.club_mention_cooldowns enable row level security;

-- Policies for club_channels
create policy if not exists "club_channels_select_members"
on public.club_channels for select
using (
  club_id in (
    select club_id from public.club_members where user_id = auth.uid()
  )
);

create policy if not exists "club_channels_manage_by_owner_admin"
on public.club_channels for all
using ( public.is_club_manager(club_id) )
with check ( public.is_club_manager(club_id) );

-- Policies for club_mention_aliases
create policy if not exists "club_mention_aliases_select_members"
on public.club_mention_aliases for select
using (
  club_id in (
    select club_id from public.club_members where user_id = auth.uid()
  )
);

create policy if not exists "club_mention_aliases_manage_by_owner_admin"
on public.club_mention_aliases for all
using ( public.is_club_manager(club_id) )
with check ( public.is_club_manager(club_id) );

-- Policies for club_user_notifications
create policy if not exists "club_user_notifications_select_own"
on public.club_user_notifications for select
using ( user_id = auth.uid() );

create policy if not exists "club_user_notifications_insert_own"
on public.club_user_notifications for insert
with check ( user_id = auth.uid() );

create policy if not exists "club_user_notifications_update_own"
on public.club_user_notifications for update
using ( user_id = auth.uid() );

-- Policies for club_user_global_notifications
create policy if not exists "club_user_global_notifications_select_own"
on public.club_user_global_notifications for select
using ( user_id = auth.uid() );

create policy if not exists "club_user_global_notifications_insert_own"
on public.club_user_global_notifications for insert
with check ( user_id = auth.uid() );

create policy if not exists "club_user_global_notifications_update_own"
on public.club_user_global_notifications for update
using ( user_id = auth.uid() );

-- Policies for club_message_mentions
create policy if not exists "club_message_mentions_select_members"
on public.club_message_mentions for select
using (
  message_id in (
    select m.id from public.club_hub_messages m
    join public.club_channels c on m.hub_id = c.id
    where c.club_id in (
      select club_id from public.club_members where user_id = auth.uid()
    )
  )
);

create policy if not exists "club_message_mentions_insert_author"
on public.club_message_mentions for insert
with check (
  message_id in (
    select id from public.club_hub_messages where user_id = auth.uid()
  )
);

-- Policies for club_notification_audit
create policy if not exists "club_notification_audit_select_admins"
on public.club_notification_audit for select
using (
  club_id in (
    select club_id from public.club_members where user_id = auth.uid() and role in ('owner', 'admin')
  )
);

create policy if not exists "club_notification_audit_insert_system"
on public.club_notification_audit for insert
with check ( true ); -- System inserts

-- Policies for club_mention_cooldowns
create policy if not exists "club_mention_cooldowns_select_own"
on public.club_mention_cooldowns for select
using ( user_id = auth.uid() );

create policy if not exists "club_mention_cooldowns_insert_own"
on public.club_mention_cooldowns for insert
with check ( user_id = auth.uid() );

create policy if not exists "club_mention_cooldowns_update_own"
on public.club_mention_cooldowns for update
using ( user_id = auth.uid() );

-- Functions for notification logic

-- Check if user can use specific mention type
create or replace function public.can_use_mention(
  p_user_id uuid,
  p_club_id uuid,
  p_channel_id uuid,
  p_mention_type text
)
returns boolean language sql stable as $$
  select case
    when p_mention_type = 'everyone' then
      exists (
        select 1 from public.club_channels c
        join public.club_members cm on c.club_id = cm.club_id
        where c.id = p_channel_id
          and cm.user_id = p_user_id
          and c.mention_permissions->>'allow_everyone' = 'true'
          and (cm.role = 'owner' or cm.role = 'admin' or 
               exists (select 1 from public.club_roles cr 
                      join public.club_member_roles cmr on cr.id = cmr.role_id
                      where cmr.member_id = cm.id and cr.permissions->>'mention_everyone' = 'true'))
      )
    when p_mention_type = 'here' then
      exists (
        select 1 from public.club_channels c
        join public.club_members cm on c.club_id = cm.club_id
        where c.id = p_channel_id
          and cm.user_id = p_user_id
          and c.mention_permissions->>'allow_here' = 'true'
      )
    when p_mention_type = 'role' then
      exists (
        select 1 from public.club_channels c
        join public.club_members cm on c.club_id = cm.club_id
        where c.id = p_channel_id
          and cm.user_id = p_user_id
          and c.mention_permissions->>'allow_role_mentions' = 'true'
      )
    when p_mention_type = 'user' then
      exists (
        select 1 from public.club_channels c
        join public.club_members cm on c.club_id = cm.club_id
        where c.id = p_channel_id
          and cm.user_id = p_user_id
          and c.mention_permissions->>'allow_user_mentions' = 'true'
      )
    else false
  end;
$$;

-- Get notification audience for a message
create or replace function public.get_notification_audience(
  p_channel_id uuid,
  p_mentions jsonb,
  p_is_priority boolean default false
)
returns table (
  user_id uuid,
  notification_level text,
  reason text
) language sql stable as $$
  with mention_data as (
    select 
      (p_mentions->>'everyone')::boolean as everyone,
      (p_mentions->>'here')::boolean as here,
      p_mentions->'users' as users,
      p_mentions->'roles' as roles
    ),
    channel_members as (
      select 
        cm.user_id,
        coalesce(cun.notification_level, c.default_notifications) as notification_level,
        c.default_notifications as channel_default
      from public.club_channels c
      join public.club_members cm on c.club_id = cm.club_id
      left join public.club_user_notifications cun on c.id = cun.channel_id and cm.user_id = cun.user_id
      where c.id = p_channel_id
        and cm.role != 'alumni'
    )
  select 
    cm.user_id,
    cm.notification_level,
    case
      when p_is_priority and cm.notification_level = 'muted' then 'priority_bypass'
      when p_mentions->>'everyone' = 'true' then 'everyone_mention'
      when p_mentions->>'here' = 'true' then 'here_mention'
      when p_mentions->'users' ? cm.user_id::text then 'user_mention'
      when exists (
        select 1 from mention_data md
        cross join jsonb_array_elements_text(md.roles) as role_id
        join public.club_member_roles cmr on role_id::uuid = cmr.role_id
        where cmr.member_id = cm.id
      ) then 'role_mention'
      when cm.notification_level = 'all_messages' then 'all_messages'
      when cm.notification_level = 'mentions_only' then 'mentions_only'
      else 'no_notification'
    end as reason
  from channel_members cm
  where 
    (p_is_priority and cm.notification_level = 'muted' and 
     exists (select 1 from public.club_user_notifications cun 
            where cun.channel_id = p_channel_id and cun.user_id = cm.user_id 
              and cun.allow_priority_bypass = true))
    or
    (p_mentions->>'everyone' = 'true')
    or
    (p_mentions->>'here' = 'true')
    or
    (p_mentions->'users' ? cm.user_id::text)
    or
    exists (
      select 1 from mention_data md
      cross join jsonb_array_elements_text(md.roles) as role_id
      join public.club_member_roles cmr on role_id::uuid = cmr.role_id
      where cmr.member_id = cm.id
    )
    or
    cm.notification_level = 'all_messages'
    or
    cm.notification_level = 'mentions_only';
$$;

-- Check mention cooldown and rate limits
create or replace function public.check_mention_limits(
  p_user_id uuid,
  p_club_id uuid,
  p_mention_type text,
  p_audience_count integer
)
returns table (
  can_proceed boolean,
  reason text,
  cooldown_remaining interval
) language plpgsql as $$
declare
  v_cooldown record;
  v_max_audience integer;
  v_max_role_mentions integer;
begin
  -- Get cooldown info
  select * into v_cooldown
  from public.club_mention_cooldowns
  where user_id = p_user_id and club_id = p_club_id and mention_type = p_mention_type;
  
  -- Check if user is muted
  if v_cooldown.is_muted and v_cooldown.muted_until > now() then
    return query select false, 'User is muted for mass mentions', 
                  v_cooldown.muted_until - now();
    return;
  end if;
  
  -- Check cooldown
  if v_cooldown.last_used is not null then
    case p_mention_type
      when 'everyone' then
        if v_cooldown.last_used > now() - interval '10 minutes' then
          return query select false, 'Cooldown: @everyone can only be used once per 10 minutes', 
                        interval '10 minutes' - (now() - v_cooldown.last_used);
          return;
        end if;
      when 'here' then
        if v_cooldown.last_used > now() - interval '5 minutes' then
          return query select false, 'Cooldown: @here can only be used once per 5 minutes', 
                        interval '5 minutes' - (now() - v_cooldown.last_used);
          return;
        end if;
      when 'mass_role' then
        if v_cooldown.last_used > now() - interval '2 minutes' then
          return query select false, 'Cooldown: Mass role mentions limited to once per 2 minutes', 
                        interval '2 minutes' - (now() - v_cooldown.last_used);
          return;
        end if;
    end case;
  end if;
  
  -- Check audience limits
  select mention_permissions->>'max_audience' into v_max_audience
  from public.club_channels
  where club_id = p_club_id and type = 'general';
  
  if p_audience_count > coalesce(v_max_audience::integer, 500) then
    return query select false, 'Audience too large for this mention type', interval '0';
    return;
  end if;
  
  -- All checks passed
  return query select true, 'Proceed with mention', interval '0';
end;
$$;
