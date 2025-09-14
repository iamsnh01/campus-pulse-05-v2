-- Fix infinite recursion in group_chat_members RLS policies

-- First, drop ALL existing policies on group_chat_members
DROP POLICY IF EXISTS "Users can view groups they are members of" ON public.group_chat_members;
DROP POLICY IF EXISTS "Users can join groups" ON public.group_chat_members;
DROP POLICY IF EXISTS "Users can leave groups" ON public.group_chat_members;
DROP POLICY IF EXISTS "Users can view group members" ON public.group_chat_members;
DROP POLICY IF EXISTS "Group members can view other members" ON public.group_chat_members;

-- Drop any existing function
DROP FUNCTION IF EXISTS public.is_group_member(uuid, uuid);

-- Create a security definer function to check group membership
CREATE OR REPLACE FUNCTION public.is_group_member(p_group_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.group_chat_members 
    WHERE group_id = p_group_id AND user_id = p_user_id
  );
END;
$$;

-- Create new RLS policies using the function
CREATE POLICY "Users can view groups they are members of" 
ON public.group_chat_members 
FOR SELECT 
USING (
  auth.uid() = user_id OR 
  is_group_member(group_id, auth.uid())
);

CREATE POLICY "Users can join groups" 
ON public.group_chat_members 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave groups" 
ON public.group_chat_members 
FOR DELETE 
USING (auth.uid() = user_id);

-- Also fix group_chats table policies if needed
DROP POLICY IF EXISTS "Users can view groups they're in" ON public.group_chats;
DROP POLICY IF EXISTS "Users can create groups" ON public.group_chats;
DROP POLICY IF EXISTS "Group creators can update groups" ON public.group_chats;

CREATE POLICY "Users can view groups they're in" 
ON public.group_chats 
FOR SELECT 
USING (
  is_group_member(id, auth.uid())
);

CREATE POLICY "Users can create groups" 
ON public.group_chats 
FOR INSERT 
WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Group creators can update groups" 
ON public.group_chats 
FOR UPDATE 
USING (auth.uid() = created_by);