-- Seed default channels with recommended taxonomy
-- Insert default channels for existing clubs

insert into public.club_channels (
  club_id,
  name,
  description,
  type,
  default_posting,
  default_notifications,
  mention_permissions,
  created_by
)
select 
  c.id as club_id,
  'general' as name,
  'Everyday chat and important club-wide updates' as description,
  'general' as type,
  'everyone' as default_posting,
  'mentions_only' as default_notifications,
  '{
    "allow_everyone": false,
    "allow_here": false,
    "allow_role_mentions": true,
    "allow_user_mentions": true,
    "max_role_mentions": 3,
    "max_audience": 100
  }'::jsonb as mention_permissions,
  c.owner_id as created_by
from public.clubs c
where not exists (
  select 1 from public.club_channels cc 
  where cc.club_id = c.id and cc.name = 'general'
);

insert into public.club_channels (
  club_id,
  name,
  description,
  type,
  default_posting,
  default_notifications,
  mention_permissions,
  created_by
)
select 
  c.id as club_id,
  'announcements' as name,
  'Official club updates and important announcements only' as description,
  'announcements' as type,
  'admins_only' as default_posting,
  'priority' as default_notifications,
  '{
    "allow_everyone": true,
    "allow_here": false,
    "allow_role_mentions": true,
    "allow_user_mentions": true,
    "max_role_mentions": 5,
    "max_audience": 1000
  }'::jsonb as mention_permissions,
  c.owner_id as created_by
from public.clubs c
where not exists (
  select 1 from public.club_channels cc 
  where cc.club_id = c.id and cc.name = 'announcements'
);

insert into public.club_channels (
  club_id,
  name,
  description,
  type,
  default_posting,
  default_notifications,
  mention_permissions,
  created_by
)
select 
  c.id as club_id,
  'events' as name,
  'Event listings, RSVPs, and event-related discussions' as description,
  'events' as type,
  'everyone' as default_posting,
  'mentions_only' as default_notifications,
  '{
    "allow_everyone": false,
    "allow_here": false,
    "allow_role_mentions": true,
    "allow_user_mentions": true,
    "max_role_mentions": 3,
    "max_audience": 200
  }'::jsonb as mention_permissions,
  c.owner_id as created_by
from public.clubs c
where not exists (
  select 1 from public.club_channels cc 
  where cc.club_id = c.id and cc.name = 'events'
);

-- Insert default mention aliases
insert into public.club_mention_aliases (
  club_id,
  alias,
  target_roles,
  created_by
)
select 
  c.id as club_id,
  'mods' as alias,
  array['admin', 'moderator'] as target_roles,
  c.owner_id as created_by
from public.clubs c
where not exists (
  select 1 from public.club_mention_aliases cma 
  where cma.club_id = c.id and cma.alias = 'mods'
);

insert into public.club_mention_aliases (
  club_id,
  alias,
  target_roles,
  created_by
)
select 
  c.id as club_id,
  'staff' as alias,
  array['admin', 'moderator', 'secretary', 'treasurer'] as target_roles,
  c.owner_id as created_by
from public.clubs c
where not exists (
  select 1 from public.club_mention_aliases cma 
  where cma.club_id = c.id and cma.alias = 'staff'
);

insert into public.club_mention_aliases (
  club_id,
  alias,
  target_roles,
  created_by
)
select 
  c.id as club_id,
  'organizers' as alias,
  array['event_head', 'pr_lead', 'admin'] as target_roles,
  c.owner_id as created_by
from public.clubs c
where not exists (
  select 1 from public.club_mention_aliases cma 
  where cma.club_id = c.id and cma.alias = 'organizers'
);

-- Set up default notification preferences for existing members
insert into public.club_user_notifications (
  club_id,
  user_id,
  channel_id,
  notification_level,
  allow_priority_bypass
)
select 
  cm.club_id,
  cm.user_id,
  cc.id as channel_id,
  case 
    when cc.type = 'announcements' then 'priority'
    when cc.type = 'general' then 'mentions_only'
    else 'mentions_only'
  end as notification_level,
  true as allow_priority_bypass
from public.club_members cm
cross join public.club_channels cc
where cc.club_id = cm.club_id
  and cc.type in ('general', 'announcements', 'events')
  and not exists (
    select 1 from public.club_user_notifications cun 
    where cun.club_id = cm.club_id 
      and cun.user_id = cm.user_id 
      and cun.channel_id = cc.id
  );

-- Set up global notification preferences for existing members
insert into public.club_user_global_notifications (
  club_id,
  user_id,
  do_not_disturb,
  quiet_hours_start,
  quiet_hours_end,
  mobile_push_only_when_desktop_inactive,
  email_digest_frequency,
  allow_priority_bypass_quiet_hours
)
select 
  cm.club_id,
  cm.user_id,
  false as do_not_disturb,
  '23:00'::time as quiet_hours_start,
  '07:00'::time as quiet_hours_end,
  true as mobile_push_only_when_desktop_inactive,
  'weekly' as email_digest_frequency,
  true as allow_priority_bypass_quiet_hours
from public.club_members cm
where not exists (
  select 1 from public.club_user_global_notifications cugn 
  where cugn.club_id = cm.club_id and cugn.user_id = cm.user_id
);
