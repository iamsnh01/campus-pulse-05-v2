-- Create message-media storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('message-media', 'message-media', true);

-- Create storage policies for message media
CREATE POLICY "Users can view message media" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'message-media');

CREATE POLICY "Users can upload message media" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'message-media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own message media" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'message-media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own message media" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'message-media' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Add media fields to messages table
ALTER TABLE public.messages 
ADD COLUMN media_url TEXT,
ADD COLUMN media_type TEXT CHECK (media_type IN ('image', 'video')),
ADD COLUMN thumbnail_url TEXT;

-- Update messages table to allow content to be nullable for media-only messages
ALTER TABLE public.messages 
ALTER COLUMN content DROP NOT NULL;