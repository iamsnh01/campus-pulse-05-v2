const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  console.log('VITE_SUPABASE_URL:', supabaseUrl ? '✅ Set' : '❌ Missing');
  console.log('VITE_SUPABASE_PUBLISHABLE_KEY:', supabaseKey ? '✅ Set' : '❌ Missing');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testImageUpload() {
  console.log('🔍 Testing image upload functionality...\n');

  try {
    // 1. Check if post-media bucket exists
    console.log('1️⃣ Checking post-media bucket...');
    const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();
    
    if (bucketsError) {
      console.error('❌ Error listing buckets:', bucketsError);
      return;
    }

    const postMediaBucket = buckets.find(b => b.name === 'post-media');
    if (!postMediaBucket) {
      console.error('❌ post-media bucket not found!');
      console.log('Available buckets:', buckets.map(b => b.name));
      return;
    }
    console.log('✅ post-media bucket found');

    // 2. Check bucket policies
    console.log('\n2️⃣ Checking bucket policies...');
    const { data: policies, error: policiesError } = await supabase.storage.getBucket('post-media');
    
    if (policiesError) {
      console.error('❌ Error getting bucket policies:', policiesError);
    } else {
      console.log('✅ Bucket policies:', policies);
    }

    // 3. Check if we can list files
    console.log('\n3️⃣ Testing file listing...');
    const { data: files, error: listError } = await supabase.storage
      .from('post-media')
      .list('', { limit: 10 });

    if (listError) {
      console.error('❌ Error listing files:', listError);
    } else {
      console.log('✅ Files in bucket:', files?.length || 0);
      if (files && files.length > 0) {
        console.log('Sample files:', files.slice(0, 3).map(f => f.name));
      }
    }

    // 4. Check posts table for image_url
    console.log('\n4️⃣ Checking posts table for images...');
    const { data: posts, error: postsError } = await supabase
      .from('posts')
      .select('id, content, image_url, created_at')
      .not('image_url', 'is', null)
      .order('created_at', { ascending: false })
      .limit(5);

    if (postsError) {
      console.error('❌ Error fetching posts:', postsError);
    } else {
      console.log('✅ Posts with images:', posts?.length || 0);
      if (posts && posts.length > 0) {
        posts.forEach(post => {
          console.log(`  - Post ${post.id}: ${post.image_url}`);
          console.log(`    Content: ${post.content?.substring(0, 50)}...`);
          console.log(`    Created: ${post.created_at}`);
        });
      }
    }

    // 5. Test creating a dummy post with image URL
    console.log('\n5️⃣ Testing post creation with image...');
    const testImageUrl = 'https://picsum.photos/400/300';
    const { data: newPost, error: postError } = await supabase
      .from('posts')
      .insert({
        user_id: 'test-user-id',
        content: 'Test post with image for debugging',
        image_url: testImageUrl
      })
      .select();

    if (postError) {
      console.error('❌ Error creating test post:', postError);
    } else {
      console.log('✅ Test post created:', newPost);
      
      // Clean up test post
      await supabase
        .from('posts')
        .delete()
        .eq('id', newPost[0].id);
      console.log('🧹 Test post cleaned up');
    }

    // 6. Check RLS policies on posts table
    console.log('\n6️⃣ Checking posts table RLS...');
    const { data: rlsInfo, error: rlsError } = await supabase.rpc('get_table_policies', { table_name: 'posts' });
    
    if (rlsError) {
      console.log('ℹ️  RLS info not available via RPC, checking direct access...');
      
      // Try to insert without auth
      const { error: insertError } = await supabase
        .from('posts')
        .insert({
          user_id: 'anonymous-test',
          content: 'Anonymous test post',
          image_url: 'https://example.com/test.jpg'
        });

      if (insertError) {
        console.log('ℹ️  Insert blocked (likely RLS working):', insertError.message);
      } else {
        console.log('⚠️  Insert succeeded without auth (RLS may not be working)');
      }
    } else {
      console.log('✅ RLS policies:', rlsInfo);
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

async function testStorageAccess() {
  console.log('\n🔍 Testing storage access...\n');

  try {
    // Test if we can access a public image
    const { data: publicUrl } = supabase.storage
      .from('post-media')
      .getPublicUrl('test-image.jpg');
    
    console.log('✅ Public URL generated:', publicUrl.publicUrl);

    // Test if we can upload a small text file (simulating image)
    const testFile = new Blob(['test image content'], { type: 'image/jpeg' });
    const fileName = `test-${Date.now()}.jpg`;
    
    console.log('📤 Attempting test upload...');
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('post-media')
      .upload(fileName, testFile, {
        contentType: 'image/jpeg',
        cacheControl: '3600'
      });

    if (uploadError) {
      console.error('❌ Upload failed:', uploadError);
      
      if (uploadError.message.includes('policy')) {
        console.log('💡 This suggests an RLS policy issue on the storage bucket');
      }
    } else {
      console.log('✅ Test upload successful:', uploadData);
      
      // Clean up test file
      await supabase.storage
        .from('post-media')
        .remove([fileName]);
      console.log('🧹 Test file cleaned up');
    }

  } catch (error) {
    console.error('❌ Storage test error:', error);
  }
}

async function main() {
  console.log('🚀 Starting image upload diagnostics...\n');
  
  await testImageUpload();
  await testStorageAccess();
  
  console.log('\n✨ Diagnostics complete!');
}

main().catch(console.error);
