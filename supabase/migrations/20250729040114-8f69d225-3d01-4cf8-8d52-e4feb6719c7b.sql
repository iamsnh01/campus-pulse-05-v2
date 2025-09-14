-- Fix the INSERT policy for clubs to allow users to create clubs they own
-- The current policy checking for membership doesn't work since membership is added after club creation

-- Drop the problematic INSERT policy
DROP POLICY IF EXISTS "Users can create clubs" ON public.clubs;

-- Create a proper INSERT policy that allows users to create clubs they will own
CREATE POLICY "Users can create clubs" ON public.clubs
FOR INSERT 
WITH CHECK (auth.uid() = owner_id);

-- Also ensure the SELECT policy works for club owners even if they're not in club_members yet
DROP POLICY IF EXISTS "Club owners can view their clubs" ON public.clubs;

CREATE POLICY "Club owners can view their clubs" ON public.clubs
FOR SELECT USING (auth.uid() = owner_id);