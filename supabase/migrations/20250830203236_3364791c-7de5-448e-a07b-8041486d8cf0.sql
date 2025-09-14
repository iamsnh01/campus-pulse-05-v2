-- Fix the profiles.last_seen column issue by using the correct table
-- The last_seen data is in user_last_seen table, not profiles

-- Fix the infinite recursion in group_chat_members RLS policies
DROP POLICY IF EXISTS "Users can view their group memberships" ON group_chat_members;
DROP POLICY IF EXISTS "Users can join groups" ON group_chat_members;

-- Create proper RLS policies without recursion
CREATE POLICY "Users can view their group memberships" 
ON group_chat_members 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can join groups" 
ON group_chat_members 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave groups" 
ON group_chat_members 
FOR DELETE 
USING (auth.uid() = user_id);