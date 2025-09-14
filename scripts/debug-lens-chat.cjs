const { createClient } = require('@supabase/supabase-js');

// Load environment variables
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function debugLensChat() {
  console.log('🔍 Debugging Lens of Truth Chat...');
  
  try {
    // Check if chat messages table has data
    console.log('\n📨 Checking chat messages...');
    const { data: messages, error: messagesError } = await supabase
      .from('lens_of_truth_chat_messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (messagesError) {
      console.log(`❌ Error reading chat messages: ${messagesError.message}`);
    } else {
      console.log(`✅ Found ${messages?.length || 0} chat messages`);
      if (messages && messages.length > 0) {
        messages.forEach((msg, index) => {
          console.log(`  ${index + 1}. ${msg.username}: "${msg.content}" (${new Date(msg.created_at).toLocaleString()})`);
        });
      } else {
        console.log('💡 No chat messages found. Let\'s create some test data...');
        await createTestChatData();
      }
    }
    
    // Check if posts table has data
    console.log('\n📸 Checking photo posts...');
    const { data: posts, error: postsError } = await supabase
      .from('lens_of_truth_posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (postsError) {
      console.log(`❌ Error reading posts: ${postsError.message}`);
    } else {
      console.log(`✅ Found ${posts?.length || 0} photo posts`);
      if (posts && posts.length > 0) {
        posts.forEach((post, index) => {
          console.log(`  ${index + 1}. ${post.username}: "${post.caption}" (${new Date(post.created_at).toLocaleString()})`);
        });
      } else {
        console.log('💡 No photo posts found. Let\'s create some test data...');
        await createTestPhotoData();
      }
    }
    
    // Check RLS policies
    console.log('\n🔒 Checking RLS policies...');
    try {
      const { data: policies, error: policiesError } = await supabase
        .from('pg_policies')
        .select('*')
        .eq('schemaname', 'public')
        .like('tablename', 'lens_of_truth_%');
      
      if (policiesError) {
        console.log(`⚠️ Could not check policies: ${policiesError.message}`);
      } else {
        console.log(`✅ Found ${policies?.length || 0} RLS policies`);
      }
    } catch (e) {
      console.log('⚠️ Could not check RLS policies:', e.message);
    }
    
    // Test inserting a chat message
    console.log('\n✍️ Testing chat message insertion...');
    await testChatMessageInsertion();
    
  } catch (error) {
    console.error('❌ Error during debugging:', error);
  }
}

async function createTestChatData() {
  console.log('🔨 Creating test chat data...');
  
  try {
    const testMessages = [
      {
        user_id: '00000000-0000-0000-0000-000000000000',
        username: 'test_user_1',
        user_avatar: '',
        content: 'Welcome to Lens of Truth! This is a test message.',
        message_type: 'text'
      },
      {
        user_id: '00000000-0000-0000-0000-000000000000',
        username: 'test_user_2',
        user_avatar: '',
        content: 'Hello photographers! How is everyone doing today?',
        message_type: 'text'
      },
      {
        user_id: '00000000-0000-0000-0000-000000000000',
        username: 'test_user_3',
        user_avatar: '',
        content: 'Just uploaded some new photos. Check them out!',
        message_type: 'text'
      }
    ];
    
    for (const message of testMessages) {
      const { error } = await supabase
        .from('lens_of_truth_chat_messages')
        .insert(message);
      
      if (error) {
        console.log(`⚠️ Could not insert test message: ${error.message}`);
      } else {
        console.log(`✅ Inserted test message: "${message.content}"`);
      }
    }
    
  } catch (error) {
    console.error('❌ Error creating test chat data:', error);
  }
}

async function createTestPhotoData() {
  console.log('🔨 Creating test photo data...');
  
  try {
    const testPosts = [
      {
        user_id: '00000000-0000-0000-0000-000000000000',
        username: 'test_photographer_1',
        user_avatar: '',
        image_url: 'https://via.placeholder.com/800x600/4F46E5/FFFFFF?text=Test+Photo+1',
        caption: 'Beautiful sunset captured during golden hour. The colors were absolutely stunning!',
        badges: ['landscape', 'nature']
      },
      {
        user_id: '00000000-0000-0000-0000-000000000000',
        username: 'test_photographer_2',
        user_avatar: '',
        image_url: 'https://via.placeholder.com/800x600/10B981/FFFFFF?text=Test+Photo+2',
        caption: 'Street photography in the city. Love capturing candid moments of urban life.',
        badges: ['street', 'blackwhite']
      }
    ];
    
    for (const post of testPosts) {
      const { error } = await supabase
        .from('lens_of_truth_posts')
        .insert(post);
      
      if (error) {
        console.log(`⚠️ Could not insert test post: ${error.message}`);
      } else {
        console.log(`✅ Inserted test post: "${post.caption}"`);
      }
    }
    
  } catch (error) {
    console.error('❌ Error creating test photo data:', error);
  }
}

async function testChatMessageInsertion() {
  console.log('🧪 Testing chat message insertion...');
  
  try {
    const testMessage = {
      user_id: '00000000-0000-0000-0000-000000000000',
      username: 'debug_user',
      user_avatar: '',
      content: 'This is a debug test message to verify the system is working.',
      message_type: 'text'
    };
    
    const { data, error } = await supabase
      .from('lens_of_truth_chat_messages')
      .insert(testMessage)
      .select();
    
    if (error) {
      console.log(`❌ Error inserting test message: ${error.message}`);
      
      // Check if it's an RLS issue
      if (error.message.includes('policy') || error.message.includes('RLS')) {
        console.log('🔒 This appears to be an RLS (Row Level Security) issue');
        console.log('💡 You may need to check your RLS policies in Supabase');
      }
    } else {
      console.log('✅ Successfully inserted test message');
      console.log('🆔 Message ID:', data?.[0]?.id);
      
      // Clean up
      if (data?.[0]?.id) {
        const { error: deleteError } = await supabase
          .from('lens_of_truth_chat_messages')
          .delete()
          .eq('id', data[0].id);
        
        if (deleteError) {
          console.log(`⚠️ Could not clean up test message: ${deleteError.message}`);
        } else {
          console.log('🧹 Test message cleaned up');
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Error testing chat message insertion:', error);
  }
}

// Run the debug
debugLensChat();
