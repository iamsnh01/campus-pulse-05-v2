-- Create table to store personalized user recommendations
create table if not exists public.user_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recommended_user_id uuid not null references auth.users(id) on delete cascade,
  score numeric not null,
  reason text,
  features jsonb,
  rank int,
  created_at timestamptz not null default now(),
  unique(user_id, recommended_user_id)
);

-- Enable Row Level Security
alter table public.user_recommendations enable row level security;

-- Policies: users can manage their own recommendations
create policy if not exists "Users can view their own recommendations"
  on public.user_recommendations for select
  using (auth.uid() = user_id);

create policy if not exists "Users can insert their own recommendations"
  on public.user_recommendations for insert
  with check (auth.uid() = user_id);

create policy if not exists "Users can update their own recommendations"
  on public.user_recommendations for update
  using (auth.uid() = user_id);

create policy if not exists "Users can delete their own recommendations"
  on public.user_recommendations for delete
  using (auth.uid() = user_id);

-- Helpful indexes
create index if not exists idx_user_recommendations_user_id on public.user_recommendations(user_id);
create index if not exists idx_user_recommendations_score on public.user_recommendations(user_id, score desc);

-- Add to realtime publication so UI can subscribe (optional but useful)
alter publication supabase_realtime add table public.user_recommendations;
