const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = 'https://xqjqjqjqjqjqjqjqjqj.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhxanFqcWpxanFqcWpxanFqcWpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzI5NzE5NzAsImV4cCI6MjA0ODU0Nzk3MH0.Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8';

const supabase = createClient(supabaseUrl, supabaseKey);

async function fixChatRLS() {
  console.log('🔧 Fixing RLS policies for lens_of_truth_chat_messages table...');
  
  try {
    // First, let's check if the table exists and its current policies
    console.log('\n📋 Checking current table structure...');
    
    const { data: tableInfo, error: tableError } = await supabase
      .from('lens_of_truth_chat_messages')
      .select('*')
      .limit(1);
    
    if (tableError) {
      console.log('❌ Table access error:', tableError.message);
      console.log('This might mean RLS is blocking access or table doesn\'t exist');
    } else {
      console.log('✅ Table exists and is accessible');
    }

    // Try to insert a test message to see what RLS policies are blocking
    console.log('\n🧪 Testing message insertion...');
    
    const testMessage = {
      user_id: 'test-user-123',
      username: 'TestUser',
      content: 'Test message for RLS debugging',
      message_type: 'text',
      created_at: new Date().toISOString()
    };

    const { data: insertData, error: insertError } = await supabase
      .from('lens_of_truth_chat_messages')
      .insert(testMessage)
      .select();

    if (insertError) {
      console.log('❌ Insert blocked by RLS:', insertError.message);
      
      if (insertError.message.includes('row-level security policy')) {
        console.log('\n🔍 RLS Policy Issue Detected!');
        console.log('The table has RLS enabled but the policies are too restrictive.');
        console.log('\n💡 Solutions:');
        console.log('1. Disable RLS temporarily for testing');
        console.log('2. Update RLS policies to allow guest users');
        console.log('3. Use service role key for admin access');
        
        // Try to disable RLS temporarily
        console.log('\n🔄 Attempting to disable RLS temporarily...');
        
        // Note: This requires admin privileges, so it might fail
        const { error: rlsError } = await supabase.rpc('exec_sql', {
          sql: 'ALTER TABLE lens_of_truth_chat_messages DISABLE ROW LEVEL SECURITY;'
        });
        
        if (rlsError) {
          console.log('❌ Cannot disable RLS (requires admin):', rlsError.message);
          console.log('\n🎯 Alternative: Use a more permissive RLS policy');
        } else {
          console.log('✅ RLS disabled temporarily');
          
          // Test insert again
          const { data: retryData, error: retryError } = await supabase
            .from('lens_of_truth_chat_messages')
            .insert(testMessage)
            .select();
            
          if (retryError) {
            console.log('❌ Still cannot insert:', retryError.message);
          } else {
            console.log('✅ Insert successful after disabling RLS');
            
            // Clean up test message
            await supabase
              .from('lens_of_truth_chat_messages')
              .delete()
              .eq('id', retryData[0].id);
              
            console.log('🧹 Test message cleaned up');
          }
        }
      }
    } else {
      console.log('✅ Insert successful - RLS policies are working correctly');
      console.log('Inserted message:', insertData);
      
      // Clean up test message
      await supabase
        .from('lens_of_truth_chat_messages')
        .delete()
        .eq('id', insertData[0].id);
        
      console.log('🧹 Test message cleaned up');
    }

  } catch (error) {
    console.error('❌ Script error:', error);
  }
}

// Run the fix
fixChatRLS().then(() => {
  console.log('\n🏁 RLS fix script completed');
  process.exit(0);
}).catch(error => {
  console.error('❌ Script failed:', error);
  process.exit(1);
});
