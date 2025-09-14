-- Create RLS policies for group_chats table
-- Allow authenticated users to create group chats
CREATE POLICY "Users can create group chats" 
ON public.group_chats 
FOR INSERT 
WITH CHECK (auth.uid() = created_by);

-- Allow group members to view group chats
CREATE POLICY "Group members can view group chats" 
ON public.group_chats 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.group_chat_members 
    WHERE group_id = group_chats.id 
    AND user_id = auth.uid()
  )
);

-- Allow group creators to update their groups
CREATE POLICY "Group creators can update their groups" 
ON public.group_chats 
FOR UPDATE 
USING (auth.uid() = created_by);

-- Allow group creators to delete their groups
CREATE POLICY "Group creators can delete their groups" 
ON public.group_chats 
FOR DELETE 
USING (auth.uid() = created_by);