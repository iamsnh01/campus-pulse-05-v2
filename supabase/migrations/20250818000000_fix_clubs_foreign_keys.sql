-- Fix missing foreign key constraints for clubs table
-- This migration adds the missing foreign key relationship between clubs.owner_id and profiles.id

-- Add foreign key constraint for clubs.owner_id -> profiles.id
ALTER TABLE public.clubs 
ADD CONSTRAINT clubs_owner_id_fkey 
FOREIGN KEY (owner_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Add foreign key constraint for club_members.user_id -> profiles.id
ALTER TABLE public.club_members 
ADD CONSTRAINT club_members_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Add foreign key constraint for club_members.invited_by -> profiles.id
ALTER TABLE public.club_members 
ADD CONSTRAINT club_members_invited_by_fkey 
FOREIGN KEY (invited_by) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Add foreign key constraint for club_working_groups.lead_id -> profiles.id
ALTER TABLE public.club_working_groups 
ADD CONSTRAINT club_working_groups_lead_id_fkey 
FOREIGN KEY (lead_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Add foreign key constraint for club_working_groups.created_by -> profiles.id
ALTER TABLE public.club_working_groups 
ADD CONSTRAINT club_working_groups_created_by_fkey 
FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Add foreign key constraint for club_events.created_by -> profiles.id
ALTER TABLE public.club_events 
ADD CONSTRAINT club_events_created_by_fkey 
FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Add foreign key constraint for club_posts.created_by -> profiles.id
ALTER TABLE public.club_posts 
ADD CONSTRAINT club_posts_created_by_fkey 
FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Add foreign key constraint for club_tasks.assigned_to -> profiles.id
ALTER TABLE public.club_tasks 
ADD CONSTRAINT club_tasks_assigned_to_fkey 
FOREIGN KEY (assigned_to) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Add foreign key constraint for club_tasks.assigned_by -> profiles.id
ALTER TABLE public.club_tasks 
ADD CONSTRAINT club_tasks_assigned_by_fkey 
FOREIGN KEY (assigned_by) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Add foreign key constraint for club_applications.user_id -> profiles.id
ALTER TABLE public.club_applications 
ADD CONSTRAINT club_applications_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Add foreign key constraint for club_applications.reviewed_by -> profiles.id
ALTER TABLE public.club_applications 
ADD CONSTRAINT club_applications_reviewed_by_fkey 
FOREIGN KEY (reviewed_by) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Add foreign key constraint for club_event_registrations.user_id -> profiles.id
ALTER TABLE public.club_event_registrations 
ADD CONSTRAINT club_event_registrations_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Add foreign key constraint for clubs.approved_by -> profiles.id
ALTER TABLE public.clubs 
ADD CONSTRAINT clubs_approved_by_fkey 
FOREIGN KEY (approved_by) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_clubs_owner_id ON public.clubs(owner_id);
CREATE INDEX IF NOT EXISTS idx_clubs_status ON public.clubs(status);
CREATE INDEX IF NOT EXISTS idx_club_members_user_id ON public.club_members(user_id);
CREATE INDEX IF NOT EXISTS idx_club_members_club_id ON public.club_members(club_id);
CREATE INDEX IF NOT EXISTS idx_club_events_club_id ON public.club_events(club_id);
CREATE INDEX IF NOT EXISTS idx_club_posts_club_id ON public.club_posts(club_id);
