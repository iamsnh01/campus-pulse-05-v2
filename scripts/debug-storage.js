import { createClient } from '@supabase/supabase-js';

// Replace with your actual Supabase URL and anon key
const supabaseUrl = 'https://lldlumlmvfpalcliubvr.supabase.co';
const supabaseAnonKey = 'YOUR_ANON_KEY_HERE'; // You'll need to get this from your Supabase dashboard

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function debugStorage() {
  console.log('🔍 Debugging Supabase Storage...\n');

  try {
    // 1. Check if we can connect to Supabase
    console.log('1. Testing Supabase connection...');
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.log('❌ Auth error:', authError.message);
      console.log('💡 You may need to sign in first or check your API keys');
      return;
    }
    
    console.log('✅ Connected to Supabase');
    console.log('👤 User:', user?.id || 'Not authenticated');

    // 2. List all storage buckets
    console.log('\n2. Checking storage buckets...');
    const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();
    
    if (bucketsError) {
      console.log('❌ Error listing buckets:', bucketsError.message);
      return;
    }
    
    console.log('📦 Available buckets:', buckets.map(b => b.id));
    
    // 3. Check if verification-docs bucket exists
    const verificationBucket = buckets.find(b => b.id === 'verification-docs');
    
    if (!verificationBucket) {
      console.log('❌ verification-docs bucket not found!');
      console.log('💡 This bucket should be created by your migrations');
      return;
    }
    
    console.log('✅ verification-docs bucket found');
    console.log('📋 Bucket details:', {
      id: verificationBucket.id,
      name: verificationBucket.name,
      public: verificationBucket.public,
      file_size_limit: verificationBucket.file_size_limit,
      allowed_mime_types: verificationBucket.allowed_mime_types
    });

    // 4. Test bucket access
    console.log('\n3. Testing bucket access...');
    
    if (user?.id) {
      // Try to list files in user's folder
      const { data: files, error: listError } = await supabase.storage
        .from('verification-docs')
        .list(user.id, { limit: 1 });
      
      if (listError) {
        console.log('❌ Error listing files:', listError.message);
        console.log('💡 This might be a permissions issue');
      } else {
        console.log('✅ Can list files in bucket');
        console.log('📁 Files in user folder:', files?.length || 0);
      }
    } else {
      console.log('⚠️  No authenticated user to test with');
    }

    // 5. Test upload permissions
    console.log('\n4. Testing upload permissions...');
    
    if (user?.id) {
      const testContent = 'Test file for debugging';
      const testFile = new File([testContent], 'debug-test.txt', { type: 'text/plain' });
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('verification-docs')
        .upload(`${user.id}/debug-test-${Date.now()}.txt`, testFile);
      
      if (uploadError) {
        console.log('❌ Upload test failed:', uploadError.message);
        console.log('💡 This indicates a permissions or policy issue');
      } else {
        console.log('✅ Upload test successful!');
        console.log('📤 File uploaded to:', uploadData.path);
        
        // Clean up test file
        await supabase.storage
          .from('verification-docs')
          .remove([uploadData.path]);
        console.log('🧹 Test file cleaned up');
      }
    }

  } catch (error) {
    console.error('💥 Unexpected error:', error);
  }
}

// Run the debug function
debugStorage();
