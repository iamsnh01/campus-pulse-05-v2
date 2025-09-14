const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function setupStorageBuckets() {
  console.log('🔧 Setting up storage buckets...\n');

  try {
    // 1. List existing buckets
    console.log('1️⃣ Checking existing buckets...');
    const { data: existingBuckets, error: listError } = await supabase.storage.listBuckets();
    
    if (listError) {
      console.error('❌ Error listing buckets:', listError);
      return;
    }

    console.log('Current buckets:', existingBuckets.map(b => b.name));

    // 2. Create post-media bucket if it doesn't exist
    const postMediaBucket = existingBuckets.find(b => b.name === 'post-media');
    if (!postMediaBucket) {
      console.log('\n2️⃣ Creating post-media bucket...');
      const { data: newBucket, error: createError } = await supabase.storage.createBucket('post-media', {
        public: true,
        allowedMimeTypes: ['image/*', 'video/*'],
        fileSizeLimit: 52428800 // 50MB
      });

      if (createError) {
        console.error('❌ Error creating post-media bucket:', createError);
        return;
      }
      console.log('✅ post-media bucket created:', newBucket);
    } else {
      console.log('✅ post-media bucket already exists');
    }

    // 3. Create user-avatars bucket if it doesn't exist
    const userAvatarsBucket = existingBuckets.find(b => b.name === 'user-avatars');
    if (!userAvatarsBucket) {
      console.log('\n3️⃣ Creating user-avatars bucket...');
      const { data: newBucket, error: createError } = await supabase.storage.createBucket('user-avatars', {
        public: true,
        allowedMimeTypes: ['image/*'],
        fileSizeLimit: 5242880 // 5MB
      });

      if (createError) {
        console.error('❌ Error creating user-avatars bucket:', createError);
        return;
      }
      console.log('✅ user-avatars bucket created:', newBucket);
    } else {
      console.log('✅ user-avatars bucket already exists');
    }

    // 4. Create lens-of-truth bucket if it doesn't exist
    const lensBucket = existingBuckets.find(b => b.name === 'lens-of-truth');
    if (!lensBucket) {
      console.log('\n4️⃣ Creating lens-of-truth bucket...');
      const { data: newBucket, error: createError } = await supabase.storage.createBucket('lens-of-truth', {
        public: true,
        allowedMimeTypes: ['image/*'],
        fileSizeLimit: 10485760 // 10MB
      });

      if (createError) {
        console.error('❌ Error creating lens-of-truth bucket:', createError);
        return;
      }
      console.log('✅ lens-of-truth bucket created:', newBucket);
    } else {
      console.log('✅ lens-of-truth bucket already exists');
    }

    // 5. Test bucket access
    console.log('\n5️⃣ Testing bucket access...');
    const { data: testFiles, error: testError } = await supabase.storage
      .from('post-media')
      .list('', { limit: 1 });

    if (testError) {
      console.error('❌ Error accessing post-media bucket:', testError);
    } else {
      console.log('✅ post-media bucket accessible, files:', testFiles?.length || 0);
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

async function createStoragePolicies() {
  console.log('\n🔒 Creating storage policies...\n');

  try {
    // Note: Storage policies are typically created via SQL migrations
    // This is just to document what should exist
    
    console.log('📋 Storage policies that should exist:');
    console.log('1. post-media bucket:');
    console.log('   - SELECT: Everyone can view');
    console.log('   - INSERT: Authenticated users can upload');
    console.log('   - UPDATE: Users can update their own files');
    console.log('   - DELETE: Users can delete their own files');
    
    console.log('\n2. user-avatars bucket:');
    console.log('   - SELECT: Everyone can view');
    console.log('   - INSERT: Authenticated users can upload');
    console.log('   - UPDATE: Users can update their own avatar');
    console.log('   - DELETE: Users can delete their own avatar');
    
    console.log('\n3. lens-of-truth bucket:');
    console.log('   - SELECT: Everyone can view');
    console.log('   - INSERT: Authenticated users can upload');
    console.log('   - UPDATE: Users can update their own photos');
    console.log('   - DELETE: Users can delete their own photos');

  } catch (error) {
    console.error('❌ Error creating policies:', error);
  }
}

async function testImageUpload() {
  console.log('\n🧪 Testing image upload...\n');

  try {
    // Create a test image file
    const testImageContent = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=';
    
    // Convert base64 to blob
    const response = await fetch(testImageContent);
    const testFile = await response.blob();
    
    const fileName = `test-${Date.now()}.jpg`;
    
    console.log('📤 Uploading test image...');
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('post-media')
      .upload(fileName, testFile, {
        contentType: 'image/jpeg',
        cacheControl: '3600'
      });

    if (uploadError) {
      console.error('❌ Upload failed:', uploadError);
      
      if (uploadError.message.includes('policy')) {
        console.log('💡 RLS policy issue detected');
        console.log('💡 You need to create storage policies via SQL');
      }
    } else {
      console.log('✅ Test upload successful:', uploadData);
      
      // Get public URL
      const { data: publicUrl } = supabase.storage
        .from('post-media')
        .getPublicUrl(fileName);
      
      console.log('🔗 Public URL:', publicUrl.publicUrl);
      
      // Clean up test file
      await supabase.storage
        .from('post-media')
        .remove([fileName]);
      console.log('🧹 Test file cleaned up');
    }

  } catch (error) {
    console.error('❌ Upload test error:', error);
  }
}

async function createSQLMigration() {
  console.log('\n📝 Creating SQL migration for storage policies...\n');
  
  const sql = `-- Storage bucket policies
-- Run this in your Supabase SQL editor

-- 1. Create post-media bucket policies
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('post-media', 'post-media', true, 52428800, ARRAY['image/*', 'video/*'])
ON CONFLICT (id) DO NOTHING;

-- 2. Create user-avatars bucket policies  
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('user-avatars', 'user-avatars', true, 5242880, ARRAY['image/*'])
ON CONFLICT (id) DO NOTHING;

-- 3. Create lens-of-truth bucket policies
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('lens-of-truth', 'lens-of-truth', true, 10485760, ARRAY['image/*'])
ON CONFLICT (id) DO NOTHING;

-- 4. Create storage policies for post-media
CREATE POLICY "Public Access" ON storage.objects FOR SELECT USING (bucket_id = 'post-media');
CREATE POLICY "Authenticated users can upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'post-media' AND auth.role() = 'authenticated');
CREATE POLICY "Users can update own files" ON storage.objects FOR UPDATE USING (bucket_id = 'post-media' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete own files" ON storage.objects FOR DELETE USING (bucket_id = 'post-media' AND auth.uid()::text = (storage.foldername(name))[1]);

-- 5. Create storage policies for user-avatars
CREATE POLICY "Public Access" ON storage.objects FOR SELECT USING (bucket_id = 'user-avatars');
CREATE POLICY "Authenticated users can upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'user-avatars' AND auth.role() = 'authenticated');
CREATE POLICY "Users can update own avatar" ON storage.objects FOR UPDATE USING (bucket_id = 'user-avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete own avatar" ON storage.objects FOR DELETE USING (bucket_id = 'user-avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- 6. Create storage policies for lens-of-truth
CREATE POLICY "Public Access" ON storage.objects FOR SELECT USING (bucket_id = 'lens-of-truth');
CREATE POLICY "Authenticated users can upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'lens-of-truth' AND auth.role() = 'authenticated');
CREATE POLICY "Users can update own photos" ON storage.objects FOR UPDATE USING (bucket_id = 'lens-of-truth' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete own photos" ON storage.objects FOR DELETE USING (bucket_id = 'lens-of-truth' AND auth.uid()::text = (storage.foldername(name))[1]);`;

  console.log('📋 Copy and paste this SQL into your Supabase SQL editor:');
  console.log('=' .repeat(80));
  console.log(sql);
  console.log('=' .repeat(80));
}

async function main() {
  console.log('🚀 Starting storage setup...\n');
  
  await setupStorageBuckets();
  await createStoragePolicies();
  await testImageUpload();
  await createSQLMigration();
  
  console.log('\n✨ Storage setup complete!');
  console.log('\n📋 Next steps:');
  console.log('1. Copy the SQL above into your Supabase SQL editor');
  console.log('2. Run the SQL to create storage policies');
  console.log('3. Test image uploads again');
}

main().catch(console.error);
