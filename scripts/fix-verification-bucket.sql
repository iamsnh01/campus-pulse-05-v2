-- Fix verification bucket issue
-- Run this in your Supabase SQL editor

-- 1. Create the verification-docs bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public) 
VALUES ('verification-docs', 'verification-docs', false)
ON CONFLICT (id) DO NOTHING;

-- 2. Create storage policies for verification documents
DROP POLICY IF EXISTS "Users can upload their verification docs" ON storage.objects;
CREATE POLICY "Users can upload their verification docs" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'verification-docs' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

DROP POLICY IF EXISTS "Users can view their own verification docs" ON storage.objects;
CREATE POLICY "Users can view their own verification docs" 
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'verification-docs' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

DROP POLICY IF EXISTS "Users can update their own verification docs" ON storage.objects;
CREATE POLICY "Users can update their own verification docs" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'verification-docs' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- 3. Verify the bucket was created
SELECT * FROM storage.buckets WHERE id = 'verification-docs';

-- 4. Check existing policies
SELECT * FROM storage.policies WHERE bucket_id = 'verification-docs';
