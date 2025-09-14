-- Fix critical RLS issues for group chat features

-- Enable RLS on tables that have policies but RLS disabled
ALTER TABLE group_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE starred_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_mentions ENABLE ROW LEVEL SECURITY;

-- Create missing RLS policies for group_settings
CREATE POLICY "Users can view group settings for their groups" ON group_settings
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM group_chat_members 
    WHERE group_id = group_settings.group_id 
    AND user_id = auth.uid()
  )
);

CREATE POLICY "Group admins can update settings" ON group_settings
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM group_chat_members 
    WHERE group_id = group_settings.group_id 
    AND user_id = auth.uid() 
    AND role = 'admin'
  )
);

-- Create RLS policies for starred_messages
CREATE POLICY "Users can manage their own starred messages" ON starred_messages
FOR ALL USING (user_id = auth.uid());

-- Create RLS policies for message_mentions
CREATE POLICY "Users can view mentions of them" ON message_mentions
FOR SELECT USING (mentioned_user_id = auth.uid());

CREATE POLICY "Users can create mentions" ON message_mentions
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM enhanced_messages 
    WHERE id = message_mentions.message_id 
    AND sender_id = auth.uid()
  )
);

-- Create RLS policies for group_polls (if the table exists)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'group_polls') THEN
    -- Enable RLS on group_polls
    EXECUTE 'ALTER TABLE group_polls ENABLE ROW LEVEL SECURITY';
    
    -- Create policies for group_polls
    EXECUTE 'CREATE POLICY "Group members can view polls" ON group_polls
    FOR SELECT USING (
      EXISTS (
        SELECT 1 FROM group_chat_members 
        WHERE group_id = group_polls.group_id 
        AND user_id = auth.uid()
      )
    )';
    
    EXECUTE 'CREATE POLICY "Group members can create polls" ON group_polls
    FOR INSERT WITH CHECK (
      auth.uid() = user_id AND
      EXISTS (
        SELECT 1 FROM group_chat_members 
        WHERE group_id = group_polls.group_id 
        AND user_id = auth.uid()
      )
    )';
    
    EXECUTE 'CREATE POLICY "Poll creators can update their polls" ON group_polls
    FOR UPDATE USING (user_id = auth.uid())';
  END IF;
END $$;