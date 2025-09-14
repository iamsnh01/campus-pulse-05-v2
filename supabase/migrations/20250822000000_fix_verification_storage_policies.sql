-- Fix conflicting storage policies for verification-docs bucket
-- This migration resolves the upload issues by simplifying the policies

-- First, drop all existing policies for verification-docs
DROP POLICY IF EXISTS "Admin can view all verification docs" ON storage.objects;
DROP POLICY IF EXISTS "Users can view their own verification docs" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own verification docs" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own verification docs" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own verification docs" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view verification docs" ON storage.objects;
DROP POLICY IF EXISTS "Public can view verification docs" ON storage.objects;

-- Ensure the bucket is private (for security)
UPDATE storage.buckets 
SET public = false 
WHERE id = 'verification-docs';

-- Create simplified, working policies
-- Users can upload files to their own folder
CREATE POLICY "Users can upload verification docs" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'verification-docs' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Users can view files in their own folder
CREATE POLICY "Users can view verification docs" 
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'verification-docs' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Users can update files in their own folder
CREATE POLICY "Users can update verification docs" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'verification-docs' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Users can delete files in their own folder
CREATE POLICY "Users can delete verification docs" 
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'verification-docs' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Admins can view all verification docs (for review purposes)
CREATE POLICY "Admins can view all verification docs" 
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'verification-docs' AND
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- Admins can delete any verification docs (for cleanup)
CREATE POLICY "Admins can delete any verification docs" 
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'verification-docs' AND
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);
