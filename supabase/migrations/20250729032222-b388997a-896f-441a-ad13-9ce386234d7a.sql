-- First drop any conflicting policies and recreate them properly
DROP POLICY IF EXISTS "Users can view their own verification docs" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own verification docs" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own verification docs" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own verification docs" ON storage.objects;
DROP POLICY IF EXISTS "Admin can view all verification docs" ON storage.objects;

-- Create comprehensive policies for verification-docs bucket
CREATE POLICY "Public can view verification docs" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'verification-docs');

-- Allow users to manage their own verification docs
CREATE POLICY "Users can manage their verification docs" 
ON storage.objects 
FOR ALL
USING (
  bucket_id = 'verification-docs' AND
  auth.uid()::text = (storage.foldername(name))[1]
)
WITH CHECK (
  bucket_id = 'verification-docs' AND
  auth.uid()::text = (storage.foldername(name))[1]
);