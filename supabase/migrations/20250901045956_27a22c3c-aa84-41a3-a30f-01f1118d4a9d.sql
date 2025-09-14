-- Drop all existing group_chat_members policies to start fresh
DROP POLICY IF EXISTS "Allow group creators to add members" ON public.group_chat_members;
DROP POLICY IF EXISTS "Allow users to join groups" ON public.group_chat_members;
DROP POLICY IF EXISTS "Allow users to view group memberships" ON public.group_chat_members;
DROP POLICY IF EXISTS "Allow users to leave groups" ON public.group_chat_members;
DROP POLICY IF EXISTS "Allow group creators to remove members" ON public.group_chat_members;
DROP POLICY IF EXISTS "Allow role updates by group creators" ON public.group_chat_members;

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

-- Create simple, non-recursive policies
CREATE POLICY "Users can view their own membership" 
ON public.group_chat_members 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Group creators can view all members" 
ON public.group_chat_members 
FOR SELECT 
USING (public.is_group_creator(group_id, auth.uid()));

CREATE POLICY "Users can join groups as themselves" 
ON public.group_chat_members 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Group creators can add any member" 
ON public.group_chat_members 
FOR INSERT 
WITH CHECK (public.is_group_creator(group_id, auth.uid()));

CREATE POLICY "Users can leave groups" 
ON public.group_chat_members 
FOR DELETE 
USING (auth.uid() = user_id);

CREATE POLICY "Group creators can remove members" 
ON public.group_chat_members 
FOR DELETE 
USING (public.is_group_creator(group_id, auth.uid()));

CREATE POLICY "Group creators can update member roles" 
ON public.group_chat_members 
FOR UPDATE 
USING (public.is_group_creator(group_id, auth.uid()));