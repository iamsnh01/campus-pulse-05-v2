-- Add media-related columns to lens_of_truth_chat_messages table
-- This migration adds support for photo uploads in the live chat

-- Add media_type column with constraints
ALTER TABLE public.lens_of_truth_chat_messages 
ADD COLUMN IF NOT EXISTS media_type TEXT CHECK (media_type IN ('image', 'video', 'audio', 'document'));

-- Add thumbnail_url column for media previews
ALTER TABLE public.lens_of_truth_chat_messages 
ADD COLUMN IF NOT EXISTS thumbnail_url TEXT;

-- Update existing messages to have 'text' as default media_type
UPDATE public.lens_of_truth_chat_messages 
SET media_type = 'text' 
WHERE media_type IS NULL;

-- Make media_type NOT NULL with default value
ALTER TABLE public.lens_of_truth_chat_messages 
ALTER COLUMN media_type SET DEFAULT 'text';

-- Make content nullable for media-only messages
ALTER TABLE public.lens_of_truth_chat_messages 
ALTER COLUMN content DROP NOT NULL;

-- Add comment to explain the columns
COMMENT ON COLUMN public.lens_of_truth_chat_messages.media_type IS 'Type of media in the message (text, image, video, audio, document)';
COMMENT ON COLUMN public.lens_of_truth_chat_messages.media_url IS 'URL to the uploaded media file';
COMMENT ON COLUMN public.lens_of_truth_chat_messages.thumbnail_url IS 'URL to the thumbnail/preview of the media';

-- Create index for better performance when filtering by media type
CREATE INDEX IF NOT EXISTS idx_lens_of_truth_chat_messages_media_type 
ON public.lens_of_truth_chat_messages(media_type);

-- Create index for media_url for faster lookups
CREATE INDEX IF NOT EXISTS idx_lens_of_truth_chat_messages_media_url 
ON public.lens_of_truth_chat_messages(media_url) WHERE media_url IS NOT NULL;
