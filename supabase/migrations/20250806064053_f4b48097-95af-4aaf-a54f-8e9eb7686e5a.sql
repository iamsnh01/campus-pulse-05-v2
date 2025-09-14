-- Allow content to be nullable for media-only messages
ALTER TABLE public.messages 
ALTER COLUMN content DROP NOT NULL;