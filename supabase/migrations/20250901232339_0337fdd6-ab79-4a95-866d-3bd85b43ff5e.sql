-- Add comprehensive group management features for WhatsApp-style functionality
-- This is a simplified version that won't conflict with existing policies

-- Add group settings table for advanced group controls (if not exists)
CREATE TABLE IF NOT EXISTS group_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES group_chats(id) ON DELETE CASCADE,
  only_admins_message BOOLEAN DEFAULT false,
  only_admins_edit_info BOOLEAN DEFAULT false,
  disappearing_messages BOOLEAN DEFAULT false,
  disappearing_duration INTEGER DEFAULT 24, -- hours
  join_via_link BOOLEAN DEFAULT true,
  show_member_add_history BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(group_id)
);

-- Add starred messages table
CREATE TABLE IF NOT EXISTS starred_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id UUID NOT NULL REFERENCES enhanced_messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  starred_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(message_id, user_id)
);

-- Add message mentions table for @mentions
CREATE TABLE IF NOT EXISTS message_mentions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id UUID NOT NULL REFERENCES enhanced_messages(id) ON DELETE CASCADE,
  mentioned_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(message_id, mentioned_user_id)
);

-- Add group media sharing settings (only if columns don't exist)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='group_chats' AND column_name='media_visibility') THEN
        ALTER TABLE group_chats ADD COLUMN media_visibility TEXT DEFAULT 'members' CHECK (media_visibility IN ('public', 'members', 'admins'));
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='group_chats' AND column_name='auto_download_media') THEN
        ALTER TABLE group_chats ADD COLUMN auto_download_media BOOLEAN DEFAULT true;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='group_chats' AND column_name='allow_member_invite') THEN
        ALTER TABLE group_chats ADD COLUMN allow_member_invite BOOLEAN DEFAULT true;
    END IF;
END $$;

-- Add enhanced message features (only if columns don't exist)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='enhanced_messages' AND column_name='is_starred') THEN
        ALTER TABLE enhanced_messages ADD COLUMN is_starred BOOLEAN DEFAULT false;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='enhanced_messages' AND column_name='is_pinned') THEN
        ALTER TABLE enhanced_messages ADD COLUMN is_pinned BOOLEAN DEFAULT false;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='enhanced_messages' AND column_name='message_type') THEN
        ALTER TABLE enhanced_messages ADD COLUMN message_type TEXT DEFAULT 'text';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='enhanced_messages' AND column_name='quoted_message_id') THEN
        ALTER TABLE enhanced_messages ADD COLUMN quoted_message_id UUID REFERENCES enhanced_messages(id);
    END IF;
END $$;

-- Enable RLS on new tables (only if not already enabled)
DO $$ 
BEGIN
    -- Enable RLS only if tables exist and RLS is not already enabled
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'group_settings') THEN
        ALTER TABLE group_settings ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'starred_messages') THEN
        ALTER TABLE starred_messages ENABLE ROW LEVEL SECURITY;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'message_mentions') THEN
        ALTER TABLE message_mentions ENABLE ROW LEVEL SECURITY;
    END IF;
END $$;

-- RLS Policies for group_settings (with unique names)
DO $$ 
BEGIN
    -- Only create policies if they don't exist
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'group_settings' AND policyname = 'group_settings_select_policy') THEN
        CREATE POLICY "group_settings_select_policy" ON group_settings
        FOR SELECT USING (
          EXISTS (
            SELECT 1 FROM group_chat_members 
            WHERE group_id = group_settings.group_id AND user_id = auth.uid()
          )
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'group_settings' AND policyname = 'group_settings_admin_policy') THEN
        CREATE POLICY "group_settings_admin_policy" ON group_settings
        FOR ALL USING (
          EXISTS (
            SELECT 1 FROM group_chat_members 
            WHERE group_id = group_settings.group_id AND user_id = auth.uid() AND role = 'admin'
          )
        );
    END IF;
END $$;

-- RLS Policies for starred_messages
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'starred_messages' AND policyname = 'starred_messages_user_policy') THEN
        CREATE POLICY "starred_messages_user_policy" ON starred_messages
        FOR ALL USING (auth.uid() = user_id);
    END IF;
END $$;

-- RLS Policies for message_mentions
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'message_mentions' AND policyname = 'message_mentions_view_policy') THEN
        CREATE POLICY "message_mentions_view_policy" ON message_mentions
        FOR SELECT USING (
          auth.uid() = mentioned_user_id OR
          EXISTS (
            SELECT 1 FROM enhanced_messages em 
            WHERE em.id = message_mentions.message_id AND em.sender_id = auth.uid()
          )
        );
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'message_mentions' AND policyname = 'message_mentions_insert_policy') THEN
        CREATE POLICY "message_mentions_insert_policy" ON message_mentions
        FOR INSERT WITH CHECK (
          EXISTS (
            SELECT 1 FROM enhanced_messages em 
            WHERE em.id = message_mentions.message_id AND em.sender_id = auth.uid()
          )
        );
    END IF;
END $$;

-- Create indexes for better performance (only if they don't exist)
CREATE INDEX IF NOT EXISTS idx_group_settings_group_id ON group_settings(group_id);
CREATE INDEX IF NOT EXISTS idx_starred_messages_user_id ON starred_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_message_mentions_message_id ON message_mentions(message_id);

-- Create function to auto-create group settings when group is created
CREATE OR REPLACE FUNCTION create_default_group_settings()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO group_settings (group_id)
  VALUES (NEW.id)
  ON CONFLICT (group_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for auto-creating group settings (drop first to avoid conflicts)
DROP TRIGGER IF EXISTS create_group_settings_trigger ON group_chats;
CREATE TRIGGER create_group_settings_trigger
  AFTER INSERT ON group_chats
  FOR EACH ROW
  EXECUTE FUNCTION create_default_group_settings();