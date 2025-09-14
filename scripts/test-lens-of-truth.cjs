const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function testLensOfTruth() {
  console.log('🧪 Testing Lens of Truth Database Setup...\n');

  try {
    // Test 1: Check if tables exist
    console.log('1. Checking database tables...');
    
    const { data: posts, error: postsError } = await supabase
      .from('lens_of_truth_posts')
      .select('count')
      .limit(1);
    
    if (postsError) {
      console.log('❌ lens_of_truth_posts table not found or accessible');
      console.log('   Error:', postsError.message);
    } else {
      console.log('✅ lens_of_truth_posts table accessible');
    }

    const { data: chat, error: chatError } = await supabase
      .from('lens_of_truth_chat_messages')
      .select('count')
      .limit(1);
    
    if (chatError) {
      console.log('❌ lens_of_truth_chat_messages table not found or accessible');
      console.log('   Error:', chatError.message);
    } else {
      console.log('✅ lens_of_truth_chat_messages table accessible');
    }

    const { data: likes, error: likesError } = await supabase
      .from('lens_of_truth_likes')
      .select('count')
      .limit(1);
    
    if (likesError) {
      console.log('❌ lens_of_truth_likes table not found or accessible');
      console.log('   Error:', likesError.message);
    } else {
      console.log('✅ lens_of_truth_likes table accessible');
    }

    // Test 2: Check storage bucket
    console.log('\n2. Checking storage bucket...');
    
    const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
    
    if (bucketError) {
      console.log('❌ Storage buckets not accessible');
      console.log('   Error:', bucketError.message);
    } else {
      const lensBucket = buckets.find(b => b.id === 'lens-of-truth-images');
      if (lensBucket) {
        console.log('✅ lens-of-truth-images storage bucket exists');
      } else {
        console.log('❌ lens-of-truth-images storage bucket not found');
        console.log('   Available buckets:', buckets.map(b => b.id).join(', '));
      }
    }

    // Test 3: Check RLS policies
    console.log('\n3. Checking RLS policies...');
    
    // This would require admin access to check policies
    console.log('ℹ️  RLS policies check requires admin access');

    console.log('\n🎯 Lens of Truth Database Test Complete!');
    console.log('\n📝 Next Steps:');
    console.log('1. Navigate to http://localhost:8080 in your browser');
    console.log('2. Go to the Lens of Truth page');
    console.log('3. Try uploading a photo and using the chat features');
    console.log('4. Check the Photo Gallery and Rankings tabs');

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testLensOfTruth();
