-- First, let's see what policies currently exist and drop them all
DROP POLICY IF EXISTS "Users can view their own membership" ON public.group_chat_members;
DROP POLICY IF EXISTS "Group creators can view all members" ON public.group_chat_members;
DROP POLICY IF EXISTS "Users can join groups as themselves" ON public.group_chat_members;
DROP POLICY IF EXISTS "Group creators can add any member" ON public.group_chat_members;
DROP POLICY IF EXISTS "Users can leave groups" ON public.group_chat_members;
DROP POLICY IF EXISTS "Group creators can remove members" ON public.group_chat_members;
DROP POLICY IF EXISTS "Group creators can update member roles" ON public.group_chat_members;

-- Drop any other potential policy names
DROP POLICY IF EXISTS "Members can view group members" ON public.group_chat_members;
DROP POLICY IF EXISTS "Group members can view members" ON public.group_chat_members;
DROP POLICY IF EXISTS "Users can manage their own membership" ON public.group_chat_members;
DROP POLICY IF EXISTS "Group admins can manage members" ON public.group_chat_members;

-- Create a security definer function to check if user is group creator
CREATE OR REPLACE FUNCTION public.is_group_creator(p_group_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.group_chats 
    WHERE id = p_group_id AND created_by = p_user_id
  );
END;
$$;

-- Create completely new policies with unique names
CREATE POLICY "gcm_user_view_own" 
ON public.group_chat_members 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "gcm_creator_view_all" 
ON public.group_chat_members 
FOR SELECT 
USING (public.is_group_creator(group_id, auth.uid()));

CREATE POLICY "gcm_user_join" 
ON public.group_chat_members 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "gcm_creator_add" 
ON public.group_chat_members 
FOR INSERT 
WITH CHECK (public.is_group_creator(group_id, auth.uid()));

CREATE POLICY "gcm_user_leave" 
ON public.group_chat_members 
FOR DELETE 
USING (auth.uid() = user_id);

CREATE POLICY "gcm_creator_remove" 
ON public.group_chat_members 
FOR DELETE 
USING (public.is_group_creator(group_id, auth.uid()));

CREATE POLICY "gcm_creator_update" 
ON public.group_chat_members 
FOR UPDATE 
USING (public.is_group_creator(group_id, auth.uid()));