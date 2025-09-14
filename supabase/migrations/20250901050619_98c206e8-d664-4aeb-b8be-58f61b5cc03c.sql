-- Drop ALL existing policies on group_chat_members table
DROP POLICY IF EXISTS "Allow group creators to add members" ON public.group_chat_members;
DROP POLICY IF EXISTS "Allow group creators to remove members" ON public.group_chat_members;
DROP POLICY IF EXISTS "Allow role updates by group creators" ON public.group_chat_members;
DROP POLICY IF EXISTS "Allow users to join groups" ON public.group_chat_members;
DROP POLICY IF EXISTS "Allow users to leave groups" ON public.group_chat_members;
DROP POLICY IF EXISTS "Allow users to view group memberships" ON public.group_chat_members;
DROP POLICY IF EXISTS "Users can join groups" ON public.group_chat_members;
DROP POLICY IF EXISTS "Users can view members of their groups" ON public.group_chat_members;
DROP POLICY IF EXISTS "Users can view their group memberships" ON public.group_chat_members;
DROP POLICY IF EXISTS "gcm_creator_add" ON public.group_chat_members;
DROP POLICY IF EXISTS "gcm_creator_remove" ON public.group_chat_members;
DROP POLICY IF EXISTS "gcm_creator_update" ON public.group_chat_members;
DROP POLICY IF EXISTS "gcm_creator_view_all" ON public.group_chat_members;
DROP POLICY IF EXISTS "gcm_user_join" ON public.group_chat_members;
DROP POLICY IF EXISTS "gcm_user_leave" ON public.group_chat_members;
DROP POLICY IF EXISTS "gcm_user_view_own" ON public.group_chat_members;

-- Create clean, simple policies without recursion
CREATE POLICY "view_own_memberships" 
ON public.group_chat_members 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "view_as_group_creator" 
ON public.group_chat_members 
FOR SELECT 
USING (public.is_group_creator(group_id, auth.uid()));

CREATE POLICY "insert_self_as_creator" 
ON public.group_chat_members 
FOR INSERT 
WITH CHECK (auth.uid() = user_id AND public.is_group_creator(group_id, auth.uid()));

CREATE POLICY "insert_others_as_creator" 
ON public.group_chat_members 
FOR INSERT 
WITH CHECK (public.is_group_creator(group_id, auth.uid()));

CREATE POLICY "delete_self" 
ON public.group_chat_members 
FOR DELETE 
USING (auth.uid() = user_id);

CREATE POLICY "delete_as_creator" 
ON public.group_chat_members 
FOR DELETE 
USING (public.is_group_creator(group_id, auth.uid()));

CREATE POLICY "update_as_creator" 
ON public.group_chat_members 
FOR UPDATE 
USING (public.is_group_creator(group_id, auth.uid()));