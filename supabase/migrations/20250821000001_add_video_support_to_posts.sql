-- Add video support to posts table
-- This migration adds video_url and media_type columns to support video posts

-- Add video_url column for video posts
ALTER TABLE public.posts 
ADD COLUMN IF NOT EXISTS video_url TEXT;

-- Add media_type column to distinguish between image and video posts
ALTER TABLE public.posts 
ADD COLUMN IF NOT EXISTS media_type TEXT CHECK (media_type IN ('image', 'video'));

-- Update existing posts to set media_type based on image_url
UPDATE public.posts 
SET media_type = 'image' 
WHERE image_url IS NOT NULL AND media_type IS NULL;

-- Update existing posts to set media_type based on video_url
UPDATE public.posts 
SET media_type = 'video' 
WHERE video_url IS NOT NULL AND media_type IS NULL;

-- Create index for better performance when filtering by media type
CREATE INDEX IF NOT EXISTS idx_posts_media_type 
ON public.posts(media_type);

-- Create index for video_url for faster lookups
CREATE INDEX IF NOT EXISTS idx_posts_video_url 
ON public.posts(video_url) WHERE video_url IS NOT NULL;

-- Add comment to explain the new columns
COMMENT ON COLUMN public.posts.video_url IS 'URL to the uploaded video file';
COMMENT ON COLUMN public.posts.media_type IS 'Type of media in the post (image, video)';

-- Update RLS policies to include new columns
-- The existing policies should work with the new columns automatically
-- since they use SELECT * and don't restrict specific columns
