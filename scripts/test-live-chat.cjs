const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://lldlumlmvfpalcliubvr.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM3NTA1NDcsImV4cCI6MjA2OTMyNjU0N30.NEmf_jPNuac01w-XiR2aPqp5Ue8tSYDP0OVCD9fOZNc';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testLiveChat() {
  console.log('🧪 Testing Live Chat Functionality...\n');

  try {
    // Test 1: Check if table exists and has data
    console.log('1️⃣ Checking chat messages table...');
    const { data: messages, error: msgError } = await supabase
      .from('lens_of_truth_chat_messages')
      .select('*')
      .limit(5);

    if (msgError) {
      console.error('❌ Error reading messages:', msgError);
    } else {
      console.log('✅ Found', messages?.length || 0, 'messages');
      if (messages && messages.length > 0) {
        console.log('📝 Sample message:', messages[0]);
      }
    }

    // Test 2: Check if we can insert a test message
    console.log('\n2️⃣ Testing message insertion...');
    const testMessage = {
      user_id: '00000000-0000-0000-0000-000000000000',
      username: 'TestUser',
      user_avatar: '',
      content: '🧪 Test message from script',
      message_type: 'text'
    };

    const { data: insertData, error: insertError } = await supabase
      .from('lens_of_truth_chat_messages')
      .insert([testMessage])
      .select()
      .single();

    if (insertError) {
      console.error('❌ Error inserting test message:', insertError);
    } else {
      console.log('✅ Test message inserted:', insertData.id);
      
      // Clean up test message
      await supabase
        .from('lens_of_truth_chat_messages')
        .delete()
        .eq('id', insertData.id);
      console.log('🧹 Test message cleaned up');
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

testLiveChat();
