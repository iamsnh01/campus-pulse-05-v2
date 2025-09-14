-- Make the verification-docs bucket public
UPDATE storage.buckets 
SET public = true 
WHERE id = 'verification-docs';

-- Also ensure we have the right policies
DROP POLICY IF EXISTS "Public can view verification docs" ON storage.objects;

-- Create a simple public read policy
CREATE POLICY "Anyone can view verification docs" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'verification-docs');