const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function debugMessageSending() {
  console.log('🔍 Debugging Message Sending Issues...\n');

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

    // Test 2: Check RLS policies
    console.log('\n2. Testing RLS policies...');
    
    // Try to insert a test message with service role (should work)
    const testMessage = {
      user_id: '00000000-0000-0000-0000-000000000000', // Test UUID
      username: 'TestUser',
      user_avatar: 'https://example.com/avatar.jpg',
      content: 'Test message for debugging',
      message_type: 'text',
      media_url: null,
      caption: null,
      reply_to: null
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

    // Test 4: Check user authentication table
    console.log('\n4. Checking auth.users table...');
    
    const { data: users, error: usersError } = await supabase.auth.admin.listUsers();
    
    if (usersError) {
      console.log('❌ Cannot access auth.users:', usersError.message);
    } else {
      console.log(`✅ Found ${users?.users?.length || 0} users in auth system`);
      if (users?.users && users.users.length > 0) {
        console.log('   Sample user:', {
          id: users.users[0].id,
          email: users.users[0].email,
          created_at: users.users[0].created_at
        });
      }
    }

    // Test 5: Check storage bucket permissions
    console.log('\n5. Checking storage permissions...');
    
    const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
    
    if (bucketError) {
      console.log('❌ Storage access error:', bucketError.message);
    } else {
      const lensBucket = buckets.find(b => b.id === 'lens-of-truth-images');
      if (lensBucket) {
        console.log('✅ lens-of-truth-images bucket accessible');
        console.log('   Public:', lensBucket.public);
        console.log('   File size limit:', lensBucket.file_size_limit);
      } else {
        console.log('❌ lens-of-truth-images bucket not found');
      }
    }

    console.log('\n🎯 Debug Complete!');
    console.log('\n📝 Common Issues and Solutions:');
    console.log('1. RLS Policy Issues: Check if policies allow INSERT for authenticated users');
    console.log('2. User Authentication: Ensure user is properly authenticated');
    console.log('3. Table Constraints: Check for required fields or unique constraints');
    console.log('4. Storage Permissions: Verify bucket policies allow uploads');

  } catch (error) {
    console.error('❌ Debug failed:', error);
  }
}

// Run the debug
debugMessageSending();
