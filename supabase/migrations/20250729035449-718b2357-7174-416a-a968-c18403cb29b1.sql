-- Fix infinite recursion in club policies by using security definer functions

-- Create security definer function to check if user is club owner
CREATE OR REPLACE FUNCTION public.is_club_owner(club_id uuid, user_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.clubs 
    WHERE id = club_id AND owner_id = user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Create security definer function to check if user is club member
CREATE OR REPLACE FUNCTION public.is_club_member(club_id uuid, user_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.club_members 
    WHERE club_id = club_id AND user_id = user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Drop existing problematic policies
DROP POLICY IF EXISTS "Club members can view their clubs" ON public.clubs;
DROP POLICY IF EXISTS "Club owners can manage members" ON public.club_members;

-- Recreate clubs policies without recursion
CREATE POLICY "Club members can view their clubs" ON public.clubs
FOR SELECT USING (
  public.is_club_member(id, auth.uid())
);

-- Recreate club_members policies without recursion  
CREATE POLICY "Club owners can manage members" ON public.club_members
FOR ALL USING (
  public.is_club_owner(club_id, auth.uid())
);

-- Fix storage policies for avatars bucket
INSERT INTO storage.buckets (id, name, public) 
VALUES ('club-assets', 'club-assets', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Create storage policies for club assets
CREATE POLICY "Anyone can view club assets" ON storage.objects
FOR SELECT USING (bucket_id = 'club-assets');

CREATE POLICY "Authenticated users can upload club assets" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'club-assets' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Users can update their own club assets" ON storage.objects
FOR UPDATE USING (
  bucket_id = 'club-assets' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own club assets" ON storage.objects
FOR DELETE USING (
  bucket_id = 'club-assets' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);