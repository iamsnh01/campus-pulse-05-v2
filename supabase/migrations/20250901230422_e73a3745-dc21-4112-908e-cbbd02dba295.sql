-- Drop the existing restrictive policies and create a simple authenticated user policy
DROP POLICY IF EXISTS "Users can create group chats" ON public.group_chats;
DROP POLICY IF EXISTS "Users can create groups" ON public.group_chats;

-- Create a simple policy that allows any authenticated user to create groups
CREATE POLICY "Authenticated users can create groups" 
ON public.group_chats 
FOR INSERT 
TO authenticated
WITH CHECK (true);