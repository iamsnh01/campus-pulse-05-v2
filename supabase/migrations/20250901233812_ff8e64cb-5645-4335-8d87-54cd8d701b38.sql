-- Fix RLS on group_chats table
ALTER TABLE group_chats ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for group_chats
CREATE POLICY "Group members can view group chats" ON group_chats
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM group_chat_members 
    WHERE group_id = group_chats.id 
    AND user_id = auth.uid()
  )
);

CREATE POLICY "Users can create group chats" ON group_chats
FOR INSERT WITH CHECK (created_by = auth.uid());

CREATE POLICY "Group admins can update group chats" ON group_chats
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM group_chat_members 
    WHERE group_id = group_chats.id 
    AND user_id = auth.uid() 
    AND role = 'admin'
  )
);