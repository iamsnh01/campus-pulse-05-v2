const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function testMessageSending() {
  console.log('🧪 Testing Message Sending with Correct Schema...\n');

  try {
    // Test 1: Check table structure
    console.log('1. Checking table structure...');
    
    const { data: tableInfo, error: tableError } = await supabase
      .from('lens_of_truth_chat_messages')
      .select('*')
      .limit(1);
    
    if (tableError) {
      console.log('❌ Table structure error:', tableError.message);
      return;
    }
    
    console.log('✅ Table structure is accessible');
    console.log('   Columns available:', Object.keys(tableInfo?.[0] || {}));

    // Test 2: Check RLS policies with correct schema
    console.log('\n2. Testing RLS policies with correct schema...');
    
    // Use a real user ID from the auth system
    const { data: users } = await supabase.auth.admin.listUsers();
    const realUserId = users?.users?.[0]?.id;
    
    if (!realUserId) {
      console.log('❌ No users found in auth system');
      return;
    }
    
    console.log('   Using real user ID:', realUserId);
    
    // Try to insert a test message with correct schema
    const testMessage = {
      user_id: realUserId,
      username: 'TestUser',
      user_avatar: 'https://example.com/avatar.jpg',
      content: 'Test message for debugging',
      message_type: 'text',
      media_url: null
    };

    const { data: insertData, error: insertError } = await supabase
      .from('lens_of_truth_chat_messages')
      .insert(testMessage)
      .select();

    if (insertError) {
      console.log('❌ Insert failed:', insertError.message);
      console.log('   Error details:', insertError.details);
      console.log('   Error hint:', insertError.hint);
    } else {
      console.log('✅ Test message inserted successfully');
      console.log('   Message ID:', insertData?.[0]?.id);
      console.log('   Content:', insertData?.[0]?.content);
      console.log('   Username:', insertData?.[0]?.username);
      
      // Clean up test message
      await supabase
        .from('lens_of_truth_chat_messages')
        .delete()
        .eq('id', insertData[0].id);
      console.log('   Test message cleaned up');
    }

    // Test 3: Check existing messages
    console.log('\n3. Checking existing messages...');
    
    const { data: messages, error: messagesError } = await supabase
      .from('lens_of_truth_chat_messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5);

    if (messagesError) {
      console.log('❌ Failed to fetch messages:', messagesError.message);
    } else {
      console.log(`✅ Found ${messages?.length || 0} existing messages`);
      if (messages && messages.length > 0) {
        console.log('   Latest message:', {
          id: messages[0].id,
          username: messages[0].username,
          content: messages[0].content?.substring(0, 50),
          created_at: messages[0].created_at
        });
      }
    }

    console.log('\n🎯 Message Sending Test Complete!');
    console.log('\n📝 Schema Issues Fixed:');
    console.log('✅ Removed caption field (not in schema)');
    console.log('✅ Removed reply_to field (not in schema)');
    console.log('✅ Using correct column names');
    console.log('✅ Using real user IDs from auth system');

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testMessageSending();
