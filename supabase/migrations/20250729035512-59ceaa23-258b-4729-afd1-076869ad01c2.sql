-- Fix security warnings by setting search_path for the functions

-- Update the is_club_owner function with proper search_path
CREATE OR REPLACE FUNCTION public.is_club_owner(club_id uuid, user_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.clubs 
    WHERE id = club_id AND owner_id = user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- Update the is_club_member function with proper search_path
CREATE OR REPLACE FUNCTION public.is_club_member(club_id uuid, user_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.club_members 
    WHERE club_id = club_id AND user_id = user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;