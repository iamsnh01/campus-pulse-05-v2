-- Fix RLS policies for lens_of_truth_chat_messages table
-- This allows guest users to insert messages and images

-- First, drop existing restrictive policies
DROP POLICY IF EXISTS "Enable read access for all users" ON lens_of_truth_chat_messages;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON lens_of_truth_chat_messages;
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON lens_of_truth_chat_messages;
DROP POLICY IF EXISTS "Enable delete for users based on user_id" ON lens_of_truth_chat_messages;

-- Create new permissive policies for guest access
-- Allow anyone to read messages (public chat)
CREATE POLICY "Enable read access for all users" ON lens_of_truth_chat_messages
    FOR SELECT USING (true);

-- Allow anyone to insert messages (guest users can chat)
CREATE POLICY "Enable insert for all users" ON lens_of_truth_chat_messages
    FOR INSERT WITH CHECK (true);

-- Allow users to update their own messages
CREATE POLICY "Enable update for message owners" ON lens_of_truth_chat_messages
    FOR UPDATE USING (auth.uid()::text = user_id OR user_id = 'guest-user')
    WITH CHECK (auth.uid()::text = user_id OR user_id = 'guest-user');

-- Allow users to delete their own messages
CREATE POLICY "Enable delete for message owners" ON lens_of_truth_chat_messages
    FOR DELETE USING (auth.uid()::text = user_id OR user_id = 'guest-user');

-- Ensure RLS is enabled
ALTER TABLE lens_of_truth_chat_messages ENABLE ROW LEVEL SECURITY;

-- Grant necessary permissions
GRANT ALL ON lens_of_truth_chat_messages TO anon;
GRANT ALL ON lens_of_truth_chat_messages TO authenticated;

-- Create storage policy for message media
-- Allow anyone to upload images to message-media bucket
CREATE POLICY "Allow public uploads to message-media" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'message-media');

-- Allow anyone to view images from message-media bucket
CREATE POLICY "Allow public viewing of message-media" ON storage.objects
    FOR SELECT USING (bucket_id = 'message-media');

-- Ensure the message-media bucket exists and is public
INSERT INTO storage.buckets (id, name, public)
VALUES ('message-media', 'message-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;
