-- Fix infinite recursion issue in group_chat_members RLS policies

-- Drop existing problematic policies
DROP POLICY IF EXISTS "Members can view group members" ON public.group_chat_members;
DROP POLICY IF EXISTS "Group members can view members" ON public.group_chat_members;
DROP POLICY IF EXISTS "Users can manage their own membership" ON public.group_chat_members;
DROP POLICY IF EXISTS "Group admins can manage members" ON public.group_chat_members;

-- Create new safe policies without recursion
CREATE POLICY "Allow group creators to add members" 
ON public.group_chat_members 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.group_chats 
    WHERE id = group_chat_members.group_id 
    AND created_by = auth.uid()
  )
);

CREATE POLICY "Allow users to join groups" 
ON public.group_chat_members 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Allow users to view group memberships" 
ON public.group_chat_members 
FOR SELECT 
USING (
  auth.uid() = user_id OR 
  EXISTS (
    SELECT 1 FROM public.group_chats 
    WHERE id = group_chat_members.group_id 
    AND created_by = auth.uid()
  )
);

CREATE POLICY "Allow users to leave groups" 
ON public.group_chat_members 
FOR DELETE 
USING (auth.uid() = user_id);

CREATE POLICY "Allow group creators to remove members" 
ON public.group_chat_members 
FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM public.group_chats 
    WHERE id = group_chat_members.group_id 
    AND created_by = auth.uid()
  )
);

CREATE POLICY "Allow role updates by group creators" 
ON public.group_chat_members 
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM public.group_chats 
    WHERE id = group_chat_members.group_id 
    AND created_by = auth.uid()
  )
);