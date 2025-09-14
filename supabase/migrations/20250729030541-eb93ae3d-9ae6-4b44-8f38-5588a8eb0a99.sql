-- Fix missing RLS policies for remaining tables

-- RLS policies for club_working_groups
CREATE POLICY "Club members can view working groups" 
ON public.club_working_groups FOR SELECT 
USING (
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Club admins can create working groups" 
ON public.club_working_groups FOR INSERT 
WITH CHECK (
  auth.uid() = created_by AND
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid() 
    AND role IN ('owner', 'admin')
  )
);

CREATE POLICY "Club admins can update working groups" 
ON public.club_working_groups FOR UPDATE 
USING (
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid() 
    AND role IN ('owner', 'admin')
  )
);

CREATE POLICY "Club admins can delete working groups" 
ON public.club_working_groups FOR DELETE 
USING (
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid() 
    AND role IN ('owner', 'admin')
  )
);

-- RLS policies for club_tasks
CREATE POLICY "Club members can view tasks" 
ON public.club_tasks FOR SELECT 
USING (
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Club admins can create tasks" 
ON public.club_tasks FOR INSERT 
WITH CHECK (
  auth.uid() = assigned_by AND
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid() 
    AND role IN ('owner', 'admin', 'team_lead')
  )
);

CREATE POLICY "Task assignees can update tasks" 
ON public.club_tasks FOR UPDATE 
USING (
  auth.uid() = assigned_to OR
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid() 
    AND role IN ('owner', 'admin', 'team_lead')
  )
);

CREATE POLICY "Club admins can delete tasks" 
ON public.club_tasks FOR DELETE 
USING (
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid() 
    AND role IN ('owner', 'admin', 'team_lead')
  )
);

-- RLS policies for club_applications
CREATE POLICY "Users can view their own applications" 
ON public.club_applications FOR SELECT 
USING (
  auth.uid() = user_id OR
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid() 
    AND role IN ('owner', 'admin')
  )
);

CREATE POLICY "Users can create applications" 
ON public.club_applications FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their pending applications" 
ON public.club_applications FOR UPDATE 
USING (
  auth.uid() = user_id AND status = 'applied'
);

CREATE POLICY "Club admins can review applications" 
ON public.club_applications FOR UPDATE 
USING (
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid() 
    AND role IN ('owner', 'admin')
  )
);

-- RLS policies for club_event_registrations
CREATE POLICY "Club members can view event registrations" 
ON public.club_event_registrations FOR SELECT 
USING (
  auth.uid() = user_id OR
  event_id IN (
    SELECT ce.id FROM public.club_events ce
    JOIN public.club_members cm ON ce.club_id = cm.club_id
    WHERE cm.user_id = auth.uid()
    AND cm.role IN ('owner', 'admin')
  )
);

CREATE POLICY "Users can register for events" 
ON public.club_event_registrations FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their registrations" 
ON public.club_event_registrations FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can cancel their registrations" 
ON public.club_event_registrations FOR DELETE 
USING (auth.uid() = user_id);

-- Fix function security by adding SET search_path
CREATE OR REPLACE FUNCTION public.update_club_member_count()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.clubs 
    SET member_count = member_count + 1 
    WHERE id = NEW.club_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.clubs 
    SET member_count = member_count - 1 
    WHERE id = OLD.club_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_club_status(
  club_id UUID,
  new_status club_status,
  reason TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- For now, allow any authenticated user (you can add admin check later)
  UPDATE public.clubs
  SET 
    status = new_status,
    approved_by = CASE WHEN new_status = 'approved' THEN auth.uid() ELSE NULL END,
    approved_at = CASE WHEN new_status = 'approved' THEN now() ELSE NULL END,
    rejection_reason = CASE WHEN new_status = 'rejected' THEN reason ELSE NULL END,
    updated_at = now()
  WHERE id = club_id;
  
  RETURN FOUND;
END;
$$;