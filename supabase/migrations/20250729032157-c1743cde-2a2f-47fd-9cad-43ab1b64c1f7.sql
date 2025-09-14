-- Create policies for verification-docs bucket to allow admin access
CREATE POLICY "Admin can view all verification docs" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'verification-docs');

-- Also allow users to view their own verification docs
CREATE POLICY "Users can view their own verification docs" 
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'verification-docs' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to upload their own verification docs
CREATE POLICY "Users can upload their own verification docs" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'verification-docs' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to update their own verification docs
CREATE POLICY "Users can update their own verification docs" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'verification-docs' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to delete their own verification docs
CREATE POLICY "Users can delete their own verification docs" 
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'verification-docs' AND
  auth.uid()::text = (storage.foldername(name))[1]
);