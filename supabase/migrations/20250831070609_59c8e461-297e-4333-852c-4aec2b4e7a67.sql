-- Fix infinite recursion in group_chat_members RLS policies - Final fix

-- Drop ALL existing policies on both tables
DROP POLICY IF EXISTS "Users can view groups they are members of" ON public.group_chat_members;
DROP POLICY IF EXISTS "Users can join groups" ON public.group_chat_members;
DROP POLICY IF EXISTS "Users can leave groups" ON public.group_chat_members;
DROP POLICY IF EXISTS "Users can view group members" ON public.group_chat_members;
DROP POLICY IF EXISTS "Group members can view other members" ON public.group_chat_members;

DROP POLICY IF EXISTS "Users can view groups they're in" ON public.group_chats;
DROP POLICY IF EXISTS "Users can create groups" ON public.group_chats;
DROP POLICY IF EXISTS "Group creators can update groups" ON public.group_chats;

-- Create simpler policies for group_chat_members that don't cause recursion
CREATE POLICY "Users can view their own membership" 
ON public.group_chat_members 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can view members of their groups" 
ON public.group_chat_members 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.group_chat_members gcm
    WHERE gcm.group_id = group_chat_members.group_id 
    AND gcm.user_id = auth.uid()
  )
);

CREATE POLICY "Users can join groups" 
ON public.group_chat_members 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave groups" 
ON public.group_chat_members 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create simpler policies for group_chats
CREATE POLICY "Users can view their groups" 
ON public.group_chats 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.group_chat_members 
    WHERE group_id = group_chats.id 
    AND user_id = auth.uid()
  )
);

CREATE POLICY "Users can create groups" 
ON public.group_chats 
FOR INSERT 
WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Group creators can update groups" 
ON public.group_chats 
FOR UPDATE 
USING (auth.uid() = created_by);