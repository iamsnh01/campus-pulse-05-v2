-- Fix storage buckets and policies for image uploads
-- This migration creates the necessary storage buckets and policies

-- 1. Create post-media bucket for post images and videos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('post-media', 'post-media', true, 52428800, ARRAY['image/*', 'video/*'])
ON CONFLICT (id) DO NOTHING;

-- 2. Create user-avatars bucket for profile pictures
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('user-avatars', 'user-avatars', true, 5242880, ARRAY['image/*'])
ON CONFLICT (id) DO NOTHING;

-- 3. Create lens-of-truth bucket for Lens of Truth photos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('lens-of-truth', 'lens-of-truth', true, 10485760, ARRAY['image/*'])
ON CONFLICT (id) DO NOTHING;

-- 4. Create storage policies for post-media bucket
-- Public access to view all files
CREATE POLICY IF NOT EXISTS "Public Access post-media" ON storage.objects 
FOR SELECT USING (bucket_id = 'post-media');

-- Authenticated users can upload files
CREATE POLICY IF NOT EXISTS "Authenticated users can upload post-media" ON storage.objects 
FOR INSERT WITH CHECK (bucket_id = 'post-media' AND auth.role() = 'authenticated');

-- Users can update their own files (based on folder structure: user_id/filename)
CREATE POLICY IF NOT EXISTS "Users can update own post-media files" ON storage.objects 
FOR UPDATE USING (bucket_id = 'post-media' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Users can delete their own files
CREATE POLICY IF NOT EXISTS "Users can delete own post-media files" ON storage.objects 
FOR DELETE USING (bucket_id = 'post-media' AND auth.uid()::text = (storage.foldername(name))[1]);

-- 5. Create storage policies for user-avatars bucket
-- Public access to view all avatars
CREATE POLICY IF NOT EXISTS "Public Access user-avatars" ON storage.objects 
FOR SELECT USING (bucket_id = 'user-avatars');

-- Authenticated users can upload avatars
CREATE POLICY IF NOT EXISTS "Authenticated users can upload user-avatars" ON storage.objects 
FOR INSERT WITH CHECK (bucket_id = 'user-avatars' AND auth.role() = 'authenticated');

-- Users can update their own avatar
CREATE POLICY IF NOT EXISTS "Users can update own avatar" ON storage.objects 
FOR UPDATE USING (bucket_id = 'user-avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Users can delete their own avatar
CREATE POLICY IF NOT EXISTS "Users can delete own avatar" ON storage.objects 
FOR DELETE USING (bucket_id = 'user-avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- 6. Create storage policies for lens-of-truth bucket
-- Public access to view all photos
CREATE POLICY IF NOT EXISTS "Public Access lens-of-truth" ON storage.objects 
FOR SELECT USING (bucket_id = 'lens-of-truth');

-- Authenticated users can upload photos
CREATE POLICY IF NOT EXISTS "Authenticated users can upload lens-of-truth" ON storage.objects 
FOR INSERT WITH CHECK (bucket_id = 'lens-of-truth' AND auth.role() = 'authenticated');

-- Users can update their own photos
CREATE POLICY IF NOT EXISTS "Users can update own lens-of-truth photos" ON storage.objects 
FOR UPDATE USING (bucket_id = 'lens-of-truth' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Users can delete their own photos
CREATE POLICY IF NOT EXISTS "Users can delete own lens-of-truth photos" ON storage.objects 
FOR DELETE USING (bucket_id = 'lens-of-truth' AND auth.uid()::text = (storage.foldername(name))[1]);

-- 7. Enable RLS on storage.objects if not already enabled
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- 8. Create a function to help with file path validation
CREATE OR REPLACE FUNCTION storage.validate_file_path()
RETURNS TRIGGER AS $$
BEGIN
  -- Ensure file path starts with user_id/
  IF NEW.bucket_id IN ('post-media', 'user-avatars', 'lens-of-truth') THEN
    IF NOT (storage.foldername(NEW.name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      RAISE EXCEPTION 'File path must start with a valid UUID (user_id)';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 9. Create trigger for file path validation
DROP TRIGGER IF EXISTS validate_file_path_trigger ON storage.objects;
CREATE TRIGGER validate_file_path_trigger
  BEFORE INSERT OR UPDATE ON storage.objects
  FOR EACH ROW EXECUTE FUNCTION storage.validate_file_path();

-- 10. Grant necessary permissions
GRANT ALL ON storage.objects TO authenticated;
GRANT SELECT ON storage.objects TO anon;
GRANT ALL ON storage.buckets TO authenticated;
GRANT SELECT ON storage.buckets TO anon;
