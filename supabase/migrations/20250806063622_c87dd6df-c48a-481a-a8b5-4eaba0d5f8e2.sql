-- Remove any existing policies for message-media bucket (just in case)
DROP POLICY IF EXISTS "Users can view message media" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload message media" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own message media" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own message media" ON storage.objects;

-- Create proper storage policies for message media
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