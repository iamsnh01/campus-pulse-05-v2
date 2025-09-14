-- Public club pages, global posts, followers, and event registration forms

-- Extend clubs for public page
alter table public.clubs
  add column if not exists public_slug text unique,
  add column if not exists has_public_page boolean not null default true,
  add column if not exists notify_followers_by_default boolean not null default true;

-- Followers (any authenticated user can follow a club)
create table if not exists public.club_followers (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(club_id, user_id)
);

-- Public posts that can be broadcast to the whole ConnectX community
create table if not exists public.club_public_posts (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  title text not null,
  content text,
  image_url text,
  video_url text,
  is_priority boolean not null default true,
  notify_all boolean not null default true,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

-- Event registration forms (schema can be simple or advanced JSON)
create table if not exists public.event_forms (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.club_events(id) on delete cascade,
  title text not null,
  description text,
  schema jsonb not null default '{
    "fields": [
      { "name": "full_name", "label": "Full Name", "type": "text", "required": true },
      { "name": "email", "label": "Email", "type": "email", "required": true },
      { "name": "phone", "label": "Phone", "type": "tel", "required": false }
    ]
  }'::jsonb,
  is_public boolean not null default true,
  notify_all boolean not null default false,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

-- Form submissions by users
create table if not exists public.event_form_submissions (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.event_forms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  answers jsonb not null,
  created_at timestamptz not null default now(),
  unique(form_id, user_id)
);

-- Indexes
create index if not exists idx_club_followers_club_id on public.club_followers(club_id);
create index if not exists idx_club_followers_user_id on public.club_followers(user_id);
create index if not exists idx_club_public_posts_club_id on public.club_public_posts(club_id);
create index if not exists idx_event_forms_event_id on public.event_forms(event_id);
create index if not exists idx_event_form_submissions_form_id on public.event_form_submissions(form_id);

-- RLS
alter table public.club_followers enable row level security;
alter table public.club_public_posts enable row level security;
alter table public.event_forms enable row level security;
alter table public.event_form_submissions enable row level security;

-- Policies: Followers
create policy if not exists "club_followers_select_own_clubs"
  on public.club_followers for select
  using ( user_id = auth.uid() or club_id in (select club_id from public.club_members where user_id = auth.uid()) );

create policy if not exists "club_followers_insert_self"
  on public.club_followers for insert
  with check ( user_id = auth.uid() );

create policy if not exists "club_followers_delete_self"
  on public.club_followers for delete
  using ( user_id = auth.uid() );

-- Policies: Public posts (readable by all authenticated users)
create policy if not exists "club_public_posts_select_all"
  on public.club_public_posts for select
  using ( auth.role() = 'authenticated' );

create policy if not exists "club_public_posts_manage_by_managers"
  on public.club_public_posts for all
  using ( public.is_club_manager(club_id) )
  with check ( public.is_club_manager(club_id) );

-- Policies: Event forms (read by all if public)
create policy if not exists "event_forms_select_public_or_manager"
  on public.event_forms for select
  using ( is_public = true or public.is_club_manager((select club_id from public.club_events e where e.id = event_id)) );

create policy if not exists "event_forms_manage_by_managers"
  on public.event_forms for all
  using ( public.is_club_manager((select club_id from public.club_events e where e.id = event_id)) )
  with check ( public.is_club_manager((select club_id from public.club_events e where e.id = event_id)) );

-- Policies: Event form submissions (insert by any authenticated user; managers can view all, users can view own)
create policy if not exists "event_form_submissions_select_manager_or_own"
  on public.event_form_submissions for select
  using (
    user_id = auth.uid() or
    exists (
      select 1 from public.event_forms f
      join public.club_events ce on f.event_id = ce.id
      where f.id = form_id and public.is_club_manager(ce.club_id)
    )
  );

create policy if not exists "event_form_submissions_insert_user"
  on public.event_form_submissions for insert
  with check ( user_id = auth.uid() );

-- Helper: default slugs for existing clubs if missing
update public.clubs set public_slug = lower(replace(name, ' ', '-'))
where public_slug is null;

-- Storage bucket setup (run manually in Supabase dashboard):
-- 1. Create storage bucket named 'club-media'
-- 2. Set bucket to public
-- 3. Add RLS policy: "Allow authenticated users to upload club media"
-- 4. Add RLS policy: "Allow public access to club media"
