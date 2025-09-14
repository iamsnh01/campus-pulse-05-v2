const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function checkTableSchema() {
  console.log('🔍 Checking Table Schema...\n');

  try {
    // Check lens_of_truth_chat_messages table
    console.log('1. Checking lens_of_truth_chat_messages table...');
    
    const { data: chatMessages, error: chatError } = await supabase
      .from('lens_of_truth_chat_messages')
      .select('*')
      .limit(1);
    
    if (chatError) {
      console.log('❌ Error accessing chat messages table:', chatError.message);
    } else {
      console.log('✅ Chat messages table accessible');
      if (chatMessages && chatMessages.length > 0) {
        console.log('   Sample record columns:', Object.keys(chatMessages[0]));
      } else {
        console.log('   Table is empty, checking schema...');
      }
    }

    // Check lens_of_truth_posts table
    console.log('\n2. Checking lens_of_truth_posts table...');
    
    const { data: posts, error: postsError } = await supabase
      .from('lens_of_truth_posts')
      .select('*')
      .limit(1);
    
    if (postsError) {
      console.log('❌ Error accessing posts table:', postsError.message);
    } else {
      console.log('✅ Posts table accessible');
      if (posts && posts.length > 0) {
        console.log('   Sample record columns:', Object.keys(posts[0]));
      } else {
        console.log('   Table is empty, checking schema...');
      }
    }

    // Try to get table information using raw SQL
    console.log('\n3. Checking table structure with raw query...');
    
    const { data: tableInfo, error: tableError } = await supabase
      .rpc('get_table_columns', { table_name: 'lens_of_truth_chat_messages' });
    
    if (tableError) {
      console.log('❌ Cannot get table info via RPC:', tableError.message);
      console.log('   Trying alternative approach...');
      
      // Try a simple insert to see what columns are expected
      const testInsert = {
        user_id: '00000000-0000-0000-0000-000000000000',
        username: 'TestUser',
        user_avatar: 'https://example.com/avatar.jpg',
        content: 'Test message',
        message_type: 'text'
      };
      
      const { error: insertError } = await supabase
        .from('lens_of_truth_chat_messages')
        .insert(testInsert);
      
      if (insertError) {
        console.log('   Insert error details:', insertError.message);
        console.log('   Error details:', insertError.details);
        console.log('   Error hint:', insertError.hint);
      } else {
        console.log('   ✅ Basic insert succeeded');
      }
    } else {
      console.log('✅ Table columns:', tableInfo);
    }

    // Check if we can create a simple message
    console.log('\n4. Testing minimal message insert...');
    
    const minimalMessage = {
      user_id: '00000000-0000-0000-0000-000000000000',
      username: 'TestUser',
      user_avatar: 'https://example.com/avatar.jpg',
      content: 'Test message',
      message_type: 'text'
    };

    const { data: insertData, error: insertError } = await supabase
      .from('lens_of_truth_chat_messages')
      .insert(minimalMessage)
      .select();

    if (insertError) {
      console.log('❌ Minimal insert failed:', insertError.message);
      console.log('   Error details:', insertError.details);
      console.log('   Error hint:', insertError.hint);
    } else {
      console.log('✅ Minimal message inserted successfully');
      console.log('   Message ID:', insertData?.[0]?.id);
      
      // Clean up
      await supabase
        .from('lens_of_truth_chat_messages')
        .delete()
        .eq('id', insertData[0].id);
      console.log('   Test message cleaned up');
    }

  } catch (error) {
    console.error('❌ Schema check failed:', error);
  }
}

// Run the check
checkTableSchema();
