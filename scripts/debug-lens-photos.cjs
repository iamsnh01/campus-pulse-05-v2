const { createClient } = require('@supabase/supabase-js');

// Using the same Supabase configuration as the client
const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function debugLensPhotos() {
  console.log('🔍 Debugging Lens of Truth Photos...\n');

  try {
    // 1. Check if there are any posts
    console.log('1. Checking lens_of_truth_posts...');
    const { data: posts, error: postsError } = await supabase
      .from('lens_of_truth_posts')
      .select('*')
      .order('created_at', { ascending: false });

    if (postsError) {
      console.error('❌ Error fetching posts:', postsError);
      return;
    }

    console.log(`✅ Found ${posts?.length || 0} posts`);

    if (posts && posts.length > 0) {
      console.log('\n📸 Sample posts:');
      posts.slice(0, 3).forEach((post, index) => {
        console.log(`  ${index + 1}. ID: ${post.id}`);
        console.log(`     User: ${post.username || 'N/A'}`);
        console.log(`     Caption: ${post.caption || 'N/A'}`);
        console.log(`     Likes: ${post.likes_count || 0}`);
        console.log(`     Created: ${post.created_at}`);
        console.log('');
      });
    } else {
      console.log('ℹ️  No posts found. This might be why like buttons appear not to work.');
      console.log('💡 Try uploading a photo first using the "Share Photo" button.');
    }

    // 2. Check likes table
    console.log('\n2. Checking lens_of_truth_likes...');
    const { data: likes, error: likesError } = await supabase
      .from('lens_of_truth_likes')
      .select('*')
      .limit(10);

    if (likesError) {
      console.error('❌ Error fetching likes:', likesError);
      return;
    }

    console.log(`✅ Found ${likes?.length || 0} likes`);

    // 3. Check chat messages
    console.log('\n3. Checking lens_of_truth_chat_messages...');
    const { data: messages, error: messagesError } = await supabase
      .from('lens_of_truth_chat_messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5);

    if (messagesError) {
      console.error('❌ Error fetching messages:', messagesError);
      return;
    }

    console.log(`✅ Found ${messages?.length || 0} chat messages`);

    if (messages && messages.length > 0) {
      console.log('\n💬 Sample messages:');
      messages.forEach((msg, index) => {
        console.log(`  ${index + 1}. ${msg.username || 'Anonymous'}: ${msg.content?.substring(0, 50) || 'N/A'}${msg.content?.length > 50 ? '...' : ''}`);
        console.log(`     Reactions: ${JSON.stringify(msg.reactions || {})}`);
      });
    }

    // 4. Test table permissions
    console.log('\n4. Testing table permissions...');
    try {
      const { data: testInsert, error: insertError } = await supabase
        .from('lens_of_truth_posts')
        .insert({
          user_id: '00000000-0000-0000-0000-000000000000', // Dummy UUID
          username: 'test-user',
          user_avatar: '',
          image_url: 'https://example.com/test.jpg',
          caption: 'Test post - will be deleted',
          category: 'test',
          likes_count: 0,
          comments_count: 0,
          badges: [],
          score: 0
        })
        .select()
        .single();

      if (insertError) {
        console.log(`⚠️  Insert test failed: ${insertError.message}`);
        console.log('   This might indicate RLS (Row Level Security) issues');
      } else {
        console.log('✅ Insert test passed');
        
        // Clean up test post
        await supabase
          .from('lens_of_truth_posts')
          .delete()
          .eq('id', testInsert.id);
        console.log('🧹 Cleaned up test post');
      }
    } catch (error) {
      console.log(`⚠️  Insert test error: ${error.message}`);
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }

  console.log('\n🎯 Debugging Complete!');
  console.log('\n📝 Next Steps:');
  console.log('1. Check the browser console for any JavaScript errors');
  console.log('2. Make sure you are signed in to the application');
  console.log('3. Try uploading a photo first if none exist');
  console.log('4. Check the browser Network tab for failed API requests');
  console.log(`5. Visit http://localhost:8083 and test the like functionality`);
}

debugLensPhotos().catch(console.error);
