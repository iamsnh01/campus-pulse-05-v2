const { createClient } = require('@supabase/supabase-js');

// Load environment variables
require('dotenv').config();

// Use the public key (same as frontend)
const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabasePublicKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM3NTA1NDcsImV4cCI6MjA2OTMyNjU0N30.NEmf_jPNuac01w-XiR2aPqp5Ue8tSYDP0OVCD9fOZNc";

const supabase = createClient(supabaseUrl, supabasePublicKey);

async function testFrontendAccess() {
  console.log('🧪 Testing frontend access to Lens of Truth data...');
  console.log('🔑 Using public key (same as frontend)');
  
  try {
    // Test 1: Read chat messages (same query as PhotographerChat component)
    console.log('\n📨 Test 1: Reading chat messages...');
    const { data: messages, error: messagesError } = await supabase
      .from('lens_of_truth_chat_messages')
      .select(`
        id,
        content,
        created_at,
        user_id,
        username,
        user_avatar,
        media_url,
        message_type
      `)
      .order('created_at', { ascending: true })
      .limit(100);

    if (messagesError) {
      console.log(`❌ Error reading chat messages: ${messagesError.message}`);
      console.log('🔒 This suggests an RLS policy issue');
    } else {
      console.log(`✅ Successfully read ${messages?.length || 0} chat messages`);
      if (messages && messages.length > 0) {
        console.log('📋 Sample message:', {
          id: messages[0].id,
          username: messages[0].username,
          content: messages[0].content?.substring(0, 50) + '...',
          created_at: messages[0].created_at
        });
      }
    }
    
    // Test 2: Read photo posts (same query as PhotoGallery component)
    console.log('\n📸 Test 2: Reading photo posts...');
    const { data: posts, error: postsError } = await supabase
      .from('lens_of_truth_posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5);

    if (postsError) {
      console.log(`❌ Error reading photo posts: ${postsError.message}`);
      console.log('🔒 This suggests an RLS policy issue');
    } else {
      console.log(`✅ Successfully read ${posts?.length || 0} photo posts`);
      if (posts && posts.length > 0) {
        console.log('📋 Sample post:', {
          id: posts[0].id,
          username: posts[0].username,
          caption: posts[0].caption?.substring(0, 50) + '...',
          created_at: posts[0].created_at
        });
      }
    }
    
    // Test 3: Read likes (same query as PhotoGallery component)
    console.log('\n❤️ Test 3: Reading likes...');
    const { data: likes, error: likesError } = await supabase
      .from('lens_of_truth_likes')
      .select('*')
      .limit(5);

    if (likesError) {
      console.log(`❌ Error reading likes: ${likesError.message}`);
      console.log('🔒 This suggests an RLS policy issue');
    } else {
      console.log(`✅ Successfully read ${likes?.length || 0} likes`);
    }
    
    // Test 4: Read comments (same query as PhotoGallery component)
    console.log('\n💬 Test 4: Reading comments...');
    const { data: comments, error: commentsError } = await supabase
      .from('lens_of_truth_comments')
      .select('*')
      .limit(5);

    if (commentsError) {
      console.log(`❌ Error reading comments: ${commentsError.message}`);
      console.log('🔒 This suggests an RLS policy issue');
    } else {
      console.log(`✅ Successfully read ${comments?.length || 0} comments`);
    }
    
    console.log('\n🎉 Frontend access testing completed!');
    
    if (messagesError || postsError || likesError || commentsError) {
      console.log('\n🔒 RLS Policy Issues Detected:');
      console.log('💡 The frontend cannot read data due to Row Level Security policies.');
      console.log('💡 You need to update the RLS policies in your Supabase dashboard:');
      console.log('   1. Go to Authentication > Policies');
      console.log('   2. Find the lens_of_truth_* tables');
      console.log('   3. Ensure SELECT policies allow public access');
      console.log('   4. Ensure INSERT/UPDATE/DELETE policies allow authenticated users');
    } else {
      console.log('\n✅ All data is accessible from the frontend!');
      console.log('💡 If the page still doesn\'t work, check the browser console for JavaScript errors.');
    }
    
  } catch (error) {
    console.error('❌ Error during testing:', error);
  }
}

// Run the test
testFrontendAccess();
