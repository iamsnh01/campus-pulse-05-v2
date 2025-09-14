-- Enhanced Permissions System
-- Extend club_roles with detailed permissions

alter table public.club_roles 
  add column if not exists permissions jsonb not null default '{
    "manage_club": false,
    "manage_channels": false,
    "manage_events": false,
    "manage_members": false,
    "post_announcements": false,
    "moderate_discussions": false,
    "voice_permissions": false,
    "video_permissions": false,
    "share_screen": false,
    "access_analytics": false
  }'::jsonb,
  add column if not exists hierarchy_level integer not null default 0,
  add column if not exists is_custom boolean not null default false;

-- Update existing roles with proper permissions and hierarchy
update public.club_roles set 
  permissions = '{
    "manage_club": true,
    "manage_channels": true,
    "manage_events": true,
    "manage_members": true,
    "post_announcements": true,
    "moderate_discussions": true,
    "voice_permissions": true,
    "video_permissions": true,
    "share_screen": true,
    "access_analytics": true
  }'::jsonb,
  hierarchy_level = 100
where name = 'President';

update public.club_roles set 
  permissions = '{
    "manage_club": false,
    "manage_channels": true,
    "manage_events": true,
    "manage_members": true,
    "post_announcements": true,
    "moderate_discussions": true,
    "voice_permissions": true,
    "video_permissions": true,
    "share_screen": true,
    "access_analytics": true
  }'::jsonb,
  hierarchy_level = 90
where name = 'Vice President';

update public.club_roles set 
  permissions = '{
    "manage_club": false,
    "manage_channels": false,
    "manage_events": false,
    "manage_members": false,
    "post_announcements": true,
    "moderate_discussions": false,
    "voice_permissions": true,
    "video_permissions": true,
    "share_screen": false,
    "access_analytics": false
  }'::jsonb,
  hierarchy_level = 80
where name = 'Treasurer';

update public.club_roles set 
  permissions = '{
    "manage_club": false,
    "manage_channels": false,
    "manage_events": false,
    "manage_members": false,
    "post_announcements": true,
    "moderate_discussions": false,
    "voice_permissions": true,
    "video_permissions": true,
    "share_screen": false,
    "access_analytics": false
  }'::jsonb,
  hierarchy_level = 80
where name = 'PR Lead';

update public.club_roles set 
  permissions = '{
    "manage_club": false,
    "manage_channels": false,
    "manage_events": true,
    "manage_members": false,
    "post_announcements": true,
    "moderate_discussions": false,
    "voice_permissions": true,
    "video_permissions": true,
    "share_screen": true,
    "access_analytics": false
  }'::jsonb,
  hierarchy_level = 80
where name = 'Event Head';

update public.club_roles set 
  permissions = '{
    "manage_club": false,
    "manage_channels": false,
    "manage_events": false,
    "manage_members": false,
    "post_announcements": false,
    "moderate_discussions": false,
    "voice_permissions": true,
    "video_permissions": true,
    "share_screen": false,
    "access_analytics": false
  }'::jsonb,
  hierarchy_level = 50
where name = 'Admin';

update public.club_roles set 
  permissions = '{
    "manage_club": false,
    "manage_channels": false,
    "manage_events": false,
    "manage_members": false,
    "post_announcements": false,
    "moderate_discussions": true,
    "voice_permissions": true,
    "video_permissions": true,
    "share_screen": false,
    "access_analytics": false
  }'::jsonb,
  hierarchy_level = 40
where name = 'Moderator';

update public.club_roles set 
  permissions = '{
    "manage_club": false,
    "manage_channels": false,
    "manage_events": false,
    "manage_members": false,
    "post_announcements": false,
    "moderate_discussions": false,
    "voice_permissions": true,
    "video_permissions": true,
    "share_screen": false,
    "access_analytics": false
  }'::jsonb,
  hierarchy_level = 10
where name = 'Member';

update public.club_roles set 
  permissions = '{
    "manage_club": false,
    "manage_channels": false,
    "manage_events": false,
    "manage_members": false,
    "post_announcements": false,
    "moderate_discussions": false,
    "voice_permissions": false,
    "video_permissions": false,
    "share_screen": false,
    "access_analytics": false
  }'::jsonb,
  hierarchy_level = 5
where name = 'Guest';

update public.club_roles set 
  permissions = '{
    "manage_club": false,
    "manage_channels": false,
    "manage_events": false,
    "manage_members": false,
    "post_announcements": false,
    "moderate_discussions": false,
    "voice_permissions": false,
    "video_permissions": false,
    "share_screen": false,
    "access_analytics": false
  }'::jsonb,
  hierarchy_level = 0
where name = 'Alumni';

-- Create index for hierarchy sorting
create index if not exists idx_club_roles_hierarchy on public.club_roles(hierarchy_level desc);

-- Function to get user permissions (cumulative from all roles)
create or replace function public.get_user_club_permissions(p_user_id uuid, p_club_id uuid)
returns jsonb language sql stable as $$
  select coalesce(
    jsonb_object_agg(
      perm.key, 
      bool_or(perm.value::boolean)
    ),
    '{}'::jsonb
  )
  from public.club_member_roles cmr
  join public.club_roles cr on cmr.role_id = cr.id
  join public.club_members cm on cmr.member_id = cm.id
  cross join jsonb_each(cr.permissions) as perm(key, value)
  where cm.user_id = p_user_id 
    and cm.club_id = p_club_id
    and cm.role != 'alumni';
$$;
