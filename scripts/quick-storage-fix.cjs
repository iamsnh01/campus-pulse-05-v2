const fs = require('fs');

console.log('🔧 Quick Storage Fix for Supabase\n');

console.log('📋 To fix image storage, copy and paste this SQL into your Supabase SQL Editor:\n');

const sql = `-- Quick Storage Fix
-- Run this in your Supabase SQL Editor to enable image uploads

-- 1. Create storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('post-media', 'post-media', true, 52428800, ARRAY['image/*', 'video/*']),
  ('user-avatars', 'user-avatars', true, 5242880, ARRAY['image/*']),
  ('lens-of-truth', 'lens-of-truth', true, 10485760, ARRAY['image/*'])
ON CONFLICT (id) DO NOTHING;

-- 2. Create storage policies
CREATE POLICY IF NOT EXISTS "Public Access post-media" ON storage.objects 
FOR SELECT USING (bucket_id = 'post-media');

CREATE POLICY IF NOT EXISTS "Authenticated users can upload post-media" ON storage.objects 
FOR INSERT WITH CHECK (bucket_id = 'post-media' AND auth.role() = 'authenticated');

CREATE POLICY IF NOT EXISTS "Users can update own post-media files" ON storage.objects 
FOR UPDATE USING (bucket_id = 'post-media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY IF NOT EXISTS "Users can delete own post-media files" ON storage.objects 
FOR DELETE USING (bucket_id = 'post-media' AND auth.uid()::text = (storage.foldername(name))[1]);

-- 3. Grant permissions
GRANT ALL ON storage.objects TO authenticated;
GRANT SELECT ON storage.objects TO anon;
GRANT ALL ON storage.buckets TO authenticated;
GRANT SELECT ON storage.buckets TO anon;`;

console.log('=' .repeat(80));
console.log(sql);
console.log('=' .repeat(80));

console.log('\n📋 Steps:');
console.log('1. Go to your Supabase Dashboard');
console.log('2. Click on "SQL Editor" in the left sidebar');
console.log('3. Paste the SQL above and click "Run"');
console.log('4. Test image uploads in your app');

console.log('\n💾 SQL also saved to quick-storage-fix.sql');

// Save to file
fs.writeFileSync('quick-storage-fix.sql', sql);
