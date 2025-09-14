-- Fix ambiguous column reference by using different parameter names

-- Update the is_club_owner function with different parameter names
CREATE OR REPLACE FUNCTION public.is_club_owner(p_club_id uuid, p_user_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.clubs 
    WHERE id = p_club_id AND owner_id = p_user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- Update the is_club_member function with different parameter names
CREATE OR REPLACE FUNCTION public.is_club_member(p_club_id uuid, p_user_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.club_members 
    WHERE club_id = p_club_id AND user_id = p_user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- Update the policies to use the new function signatures
DROP POLICY IF EXISTS "Club members can view their clubs" ON public.clubs;
DROP POLICY IF EXISTS "Club owners can manage members" ON public.club_members;

-- Recreate clubs policies with updated function calls
CREATE POLICY "Club members can view their clubs" ON public.clubs
FOR SELECT USING (
  public.is_club_member(id, auth.uid())
);

-- Recreate club_members policies with updated function calls
CREATE POLICY "Club owners can manage members" ON public.club_members
FOR ALL USING (
  public.is_club_owner(club_id, auth.uid())
);