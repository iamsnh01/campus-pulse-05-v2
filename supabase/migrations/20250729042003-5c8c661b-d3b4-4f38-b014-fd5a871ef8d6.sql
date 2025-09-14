-- Fix function search path security issue
CREATE OR REPLACE FUNCTION public.update_working_group_member_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.club_working_groups 
    SET member_count = member_count + 1 
    WHERE id = NEW.working_group_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.club_working_groups 
    SET member_count = member_count - 1 
    WHERE id = OLD.working_group_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;