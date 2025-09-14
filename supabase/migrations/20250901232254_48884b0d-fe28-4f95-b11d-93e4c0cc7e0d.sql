-- Add comprehensive group management features for WhatsApp-style functionality

-- Add group settings table for advanced group controls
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
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add group polls table for WhatsApp-style polls
CREATE TABLE IF NOT EXISTS group_polls (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES group_chats(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  allow_multiple_answers BOOLEAN DEFAULT false,
  anonymous_voting BOOLEAN DEFAULT false,
  show_results BOOLEAN DEFAULT true,
  expires_at TIMESTAMP WITH TIME ZONE,
  is_public BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add group poll votes table
CREATE TABLE IF NOT EXISTS group_poll_votes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  poll_id UUID NOT NULL REFERENCES group_polls(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  option_index INTEGER NOT NULL,
  voted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(poll_id, user_id, option_index)
);

-- Add group invite links table
CREATE TABLE IF NOT EXISTS group_invite_links (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES group_chats(id) ON DELETE CASCADE,
  link_code TEXT NOT NULL UNIQUE,
  created_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  expires_at TIMESTAMP WITH TIME ZONE,
  max_uses INTEGER,
  current_uses INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  revoked_at TIMESTAMP WITH TIME ZONE
);

-- Add group events table for event management
CREATE TABLE IF NOT EXISTS group_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES group_chats(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  event_date TIMESTAMP WITH TIME ZONE NOT NULL,
  location TEXT,
  max_attendees INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add group event attendees table
CREATE TABLE IF NOT EXISTS group_event_attendees (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES group_events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT CHECK (status IN ('going', 'maybe', 'not_going')) DEFAULT 'going',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(event_id, user_id)
);

-- Add message mentions table for @mentions
CREATE TABLE IF NOT EXISTS message_mentions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id UUID NOT NULL REFERENCES enhanced_messages(id) ON DELETE CASCADE,
  mentioned_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(message_id, mentioned_user_id)
);

-- Add starred messages table
CREATE TABLE IF NOT EXISTS starred_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id UUID NOT NULL REFERENCES enhanced_messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  starred_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(message_id, user_id)
);

-- Add disappearing messages table
CREATE TABLE IF NOT EXISTS disappearing_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id UUID NOT NULL REFERENCES enhanced_messages(id) ON DELETE CASCADE,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add group media sharing settings
ALTER TABLE group_chats ADD COLUMN IF NOT EXISTS media_visibility TEXT DEFAULT 'members' CHECK (media_visibility IN ('public', 'members', 'admins'));
ALTER TABLE group_chats ADD COLUMN IF NOT EXISTS auto_download_media BOOLEAN DEFAULT true;
ALTER TABLE group_chats ADD COLUMN IF NOT EXISTS allow_member_invite BOOLEAN DEFAULT true;

-- Add enhanced message features
ALTER TABLE enhanced_messages ADD COLUMN IF NOT EXISTS is_starred BOOLEAN DEFAULT false;
ALTER TABLE enhanced_messages ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN DEFAULT false;
ALTER TABLE enhanced_messages ADD COLUMN IF NOT EXISTS message_type TEXT DEFAULT 'text';
ALTER TABLE enhanced_messages ADD COLUMN IF NOT EXISTS thread_id UUID REFERENCES enhanced_messages(id);
ALTER TABLE enhanced_messages ADD COLUMN IF NOT EXISTS quoted_message_id UUID REFERENCES enhanced_messages(id);

-- Enable RLS on new tables
ALTER TABLE group_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_invite_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_event_attendees ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_mentions ENABLE ROW LEVEL SECURITY;
ALTER TABLE starred_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE disappearing_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for group_settings
CREATE POLICY "Group members can view settings" ON group_settings
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM group_chat_members 
    WHERE group_id = group_settings.group_id AND user_id = auth.uid()
  )
);

CREATE POLICY "Group admins can manage settings" ON group_settings
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM group_chat_members 
    WHERE group_id = group_settings.group_id AND user_id = auth.uid() AND role = 'admin'
  )
);

-- RLS Policies for group_polls
CREATE POLICY "Group members can view polls" ON group_polls
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM group_chat_members 
    WHERE group_id = group_polls.group_id AND user_id = auth.uid()
  )
);

CREATE POLICY "Group members can create polls" ON group_polls
FOR INSERT WITH CHECK (
  auth.uid() = created_by AND
  EXISTS (
    SELECT 1 FROM group_chat_members 
    WHERE group_id = group_polls.group_id AND user_id = auth.uid()
  )
);

CREATE POLICY "Poll creators can update their polls" ON group_polls
FOR UPDATE USING (auth.uid() = created_by);

-- RLS Policies for group_poll_votes
CREATE POLICY "Users can manage their own votes" ON group_poll_votes
FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Group members can view votes" ON group_poll_votes
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM group_polls gp
    JOIN group_chat_members gcm ON gp.group_id = gcm.group_id
    WHERE gp.id = group_poll_votes.poll_id AND gcm.user_id = auth.uid()
  )
);

-- RLS Policies for starred_messages
CREATE POLICY "Users can manage their starred messages" ON starred_messages
FOR ALL USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_group_settings_group_id ON group_settings(group_id);
CREATE INDEX IF NOT EXISTS idx_group_polls_group_id ON group_polls(group_id);
CREATE INDEX IF NOT EXISTS idx_group_poll_votes_poll_id ON group_poll_votes(poll_id);
CREATE INDEX IF NOT EXISTS idx_group_poll_votes_user_id ON group_poll_votes(user_id);
CREATE INDEX IF NOT EXISTS idx_message_mentions_message_id ON message_mentions(message_id);
CREATE INDEX IF NOT EXISTS idx_starred_messages_user_id ON starred_messages(user_id);

-- Create function to auto-create group settings when group is created
CREATE OR REPLACE FUNCTION create_default_group_settings()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO group_settings (group_id)
  VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for auto-creating group settings
DROP TRIGGER IF EXISTS create_group_settings_trigger ON group_chats;
CREATE TRIGGER create_group_settings_trigger
  AFTER INSERT ON group_chats
  FOR EACH ROW
  EXECUTE FUNCTION create_default_group_settings();