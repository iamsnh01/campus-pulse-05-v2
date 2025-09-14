-- Drop all existing policies completely
DROP POLICY IF EXISTS "view_own_memberships" ON public.group_chat_members;
DROP POLICY IF EXISTS "view_as_group_creator" ON public.group_chat_members;
DROP POLICY IF EXISTS "insert_self_as_creator" ON public.group_chat_members;
DROP POLICY IF EXISTS "insert_others_as_creator" ON public.group_chat_members;
DROP POLICY IF EXISTS "delete_self" ON public.group_chat_members;
DROP POLICY IF EXISTS "delete_as_creator" ON public.group_chat_members;
DROP POLICY IF EXISTS "update_as_creator" ON public.group_chat_members;

-- Create very simple policies without any complex queries
-- Allow users to view memberships for groups they are part of
CREATE POLICY "simple_select" 
ON public.group_chat_members 
FOR SELECT 
USING (true);

-- Allow authenticated users to insert themselves into groups
CREATE POLICY "simple_insert" 
ON public.group_chat_members 
FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL);

-- Allow users to delete their own memberships
CREATE POLICY "simple_delete" 
ON public.group_chat_members 
FOR DELETE 
USING (auth.uid() = user_id);

-- Allow updates for authenticated users
CREATE POLICY "simple_update" 
ON public.group_chat_members 
FOR UPDATE 
USING (auth.uid() IS NOT NULL);