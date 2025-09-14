-- Drop existing problematic policies
DROP POLICY IF EXISTS "Club admins can manage members" ON public.club_members;
DROP POLICY IF EXISTS "Club admins can update members" ON public.club_members;
DROP POLICY IF EXISTS "Club members are viewable by club members" ON public.club_members;
DROP POLICY IF EXISTS "Users can join clubs" ON public.club_members;

-- Create new policies without recursion
CREATE POLICY "Club members are viewable by authenticated users" 
ON public.club_members 
FOR SELECT 
TO authenticated
USING (true);

CREATE POLICY "Users can join clubs directly" 
ON public.club_members 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Club owners can manage members" 
ON public.club_members 
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.clubs 
    WHERE clubs.id = club_members.club_id 
    AND clubs.owner_id = auth.uid()
  )
);

-- Also fix similar issues in other club-related policies
DROP POLICY IF EXISTS "Club admins can create tasks" ON public.club_tasks;
DROP POLICY IF EXISTS "Club admins can delete tasks" ON public.club_tasks;
DROP POLICY IF EXISTS "Club members can view tasks" ON public.club_tasks;
DROP POLICY IF EXISTS "Task assignees can update tasks" ON public.club_tasks;

CREATE POLICY "Club members can view tasks" 
ON public.club_tasks 
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.club_members 
    WHERE club_members.club_id = club_tasks.club_id 
    AND club_members.user_id = auth.uid()
  )
);

CREATE POLICY "Club owners can manage tasks" 
ON public.club_tasks 
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.clubs 
    WHERE clubs.id = club_tasks.club_id 
    AND clubs.owner_id = auth.uid()
  )
);

-- Fix club events policies
DROP POLICY IF EXISTS "Club members can view club events" ON public.club_events;

CREATE POLICY "Club members can view club events" 
ON public.club_events 
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.club_members 
    WHERE club_members.club_id = club_events.club_id 
    AND club_members.user_id = auth.uid()
  )
);

-- Fix club posts policies  
DROP POLICY IF EXISTS "Club members can create posts" ON public.club_posts;
DROP POLICY IF EXISTS "Club members can view club posts" ON public.club_posts;

CREATE POLICY "Club members can view club posts" 
ON public.club_posts 
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.club_members 
    WHERE club_members.club_id = club_posts.club_id 
    AND club_members.user_id = auth.uid()
  )
);

CREATE POLICY "Club members can create posts" 
ON public.club_posts 
FOR INSERT 
TO authenticated
WITH CHECK (
  auth.uid() = created_by AND
  EXISTS (
    SELECT 1 FROM public.club_members 
    WHERE club_members.club_id = club_posts.club_id 
    AND club_members.user_id = auth.uid()
  )
);

-- Fix club applications policies
DROP POLICY IF EXISTS "Club admins can review applications" ON public.club_applications;
DROP POLICY IF EXISTS "Users can view their own applications" ON public.club_applications;

CREATE POLICY "Users can view their own applications" 
ON public.club_applications 
FOR SELECT 
TO authenticated
USING (
  auth.uid() = user_id OR
  EXISTS (
    SELECT 1 FROM public.clubs 
    WHERE clubs.id = club_applications.club_id 
    AND clubs.owner_id = auth.uid()
  )
);

CREATE POLICY "Club owners can review applications" 
ON public.club_applications 
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.clubs 
    WHERE clubs.id = club_applications.club_id 
    AND clubs.owner_id = auth.uid()
  )
);

-- Fix working groups policies
DROP POLICY IF EXISTS "Club admins can create working groups" ON public.club_working_groups;
DROP POLICY IF EXISTS "Club admins can delete working groups" ON public.club_working_groups;
DROP POLICY IF EXISTS "Club admins can update working groups" ON public.club_working_groups;
DROP POLICY IF EXISTS "Club members can view working groups" ON public.club_working_groups;

CREATE POLICY "Club members can view working groups" 
ON public.club_working_groups 
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.club_members 
    WHERE club_members.club_id = club_working_groups.club_id 
    AND club_members.user_id = auth.uid()
  )
);

CREATE POLICY "Club owners can manage working groups" 
ON public.club_working_groups 
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.clubs 
    WHERE clubs.id = club_working_groups.club_id 
    AND clubs.owner_id = auth.uid()
  )
);