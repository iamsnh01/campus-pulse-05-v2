const { createClient } = require('@supabase/supabase-js');

// Load environment variables
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testLensFeatures() {
  console.log('🧪 Testing Lens of Truth features...');
  
  try {
    // Test 1: Check if we can read from posts table
    console.log('\n📸 Test 1: Reading from lens_of_truth_posts...');
    const { data: posts, error: postsError } = await supabase
      .from('lens_of_truth_posts')
      .select('*')
      .limit(5);
    
    if (postsError) {
      console.log(`❌ Error reading posts: ${postsError.message}`);
    } else {
      console.log(`✅ Successfully read ${posts?.length || 0} posts`);
      if (posts && posts.length > 0) {
        console.log('📋 Sample post:', {
          id: posts[0].id,
          username: posts[0].username,
          caption: posts[0].caption?.substring(0, 50) + '...'
        });
      }
    }
    
    // Test 2: Check storage bucket
    console.log('\n🪣 Test 2: Checking storage bucket...');
    const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();
    
    if (bucketsError) {
      console.log(`❌ Error listing buckets: ${bucketsError.message}`);
    } else {
      const lensBucket = buckets?.find(b => b.id === 'lens-of-truth-images');
      if (lensBucket) {
        console.log('✅ lens-of-truth-images bucket exists');
        console.log('📊 Bucket details:', {
          id: lensBucket.id,
          name: lensBucket.name,
          public: lensBucket.public
        });
      } else {
        console.log('❌ lens-of-truth-images bucket not found');
        console.log('💡 Available buckets:', buckets?.map(b => b.id).join(', '));
      }
    }
    
    // Test 3: Check if we can insert a test post
    console.log('\n✍️ Test 3: Testing post insertion...');
    const testPost = {
      user_id: '00000000-0000-0000-0000-000000000000', // Test user ID
      username: 'test_user',
      user_avatar: '',
      image_url: 'https://via.placeholder.com/300x200',
      caption: 'Test post for Lens of Truth',
      badges: ['test']
    };
    
    const { data: insertData, error: insertError } = await supabase
      .from('lens_of_truth_posts')
      .insert(testPost)
      .select();
    
    if (insertError) {
      console.log(`❌ Error inserting test post: ${insertError.message}`);
    } else {
      console.log('✅ Successfully inserted test post');
      console.log('🆔 Test post ID:', insertData?.[0]?.id);
      
      // Clean up test post
      if (insertData?.[0]?.id) {
        const { error: deleteError } = await supabase
          .from('lens_of_truth_posts')
          .delete()
          .eq('id', insertData[0].id);
        
        if (deleteError) {
          console.log(`⚠️ Could not clean up test post: ${deleteError.message}`);
        } else {
          console.log('🧹 Test post cleaned up');
        }
      }
    }
    
    // Test 4: Check RLS policies
    console.log('\n🔒 Test 4: Checking RLS policies...');
    const { data: policies, error: policiesError } = await supabase
      .from('pg_policies')
      .select('*')
      .eq('schemaname', 'public')
      .like('tablename', 'lens_of_truth_%');
    
    if (policiesError) {
      console.log(`❌ Error checking policies: ${policiesError.message}`);
    } else {
      console.log(`✅ Found ${policies?.length || 0} RLS policies for Lens of Truth tables`);
      if (policies && policies.length > 0) {
        policies.forEach(policy => {
          console.log(`  - ${policy.tablename}: ${policy.policyname} (${policy.cmd})`);
        });
      }
    }
    
    console.log('\n🎉 Lens of Truth feature testing completed!');
    
  } catch (error) {
    console.error('❌ Error during testing:', error);
  }
}

// Run the tests
testLensFeatures();
