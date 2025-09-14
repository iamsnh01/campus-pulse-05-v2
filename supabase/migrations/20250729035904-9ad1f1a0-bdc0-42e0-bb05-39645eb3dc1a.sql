-- Drop existing policies first
DROP POLICY IF EXISTS "Club members can view their clubs" ON public.clubs;
DROP POLICY IF EXISTS "Club owners can manage members" ON public.club_members;

-- Drop existing functions
DROP FUNCTION IF EXISTS public.is_club_owner(uuid, uuid);
DROP FUNCTION IF EXISTS public.is_club_member(uuid, uuid);

-- Recreate functions with proper parameter names to avoid ambiguity
CREATE OR REPLACE FUNCTION public.is_club_owner(p_club_id uuid, p_user_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.clubs 
    WHERE id = p_club_id AND owner_id = p_user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_club_member(p_club_id uuid, p_user_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.club_members 
    WHERE club_id = p_club_id AND user_id = p_user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- Recreate policies with the new functions
CREATE POLICY "Club members can view their clubs" ON public.clubs
FOR SELECT USING (
  public.is_club_member(id, auth.uid())
);

CREATE POLICY "Club owners can manage members" ON public.club_members
FOR ALL USING (
  public.is_club_owner(club_id, auth.uid())
);