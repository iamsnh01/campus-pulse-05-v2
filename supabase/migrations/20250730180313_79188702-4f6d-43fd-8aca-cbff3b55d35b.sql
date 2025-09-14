-- Fix message sending RLS policy to allow messaging between verified users
-- Drop the existing restrictive policy
DROP POLICY IF EXISTS "Users can send messages to connected users" ON public.messages;

-- Create a new policy that allows messaging between any authenticated users
CREATE POLICY "Users can send messages to others" 
ON public.messages 
FOR INSERT 
WITH CHECK (auth.uid() = sender_id);

-- Also ensure users can still view their messages
-- The existing "Users can view their own messages" policy should remain