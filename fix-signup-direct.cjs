const { createClient } = require('@supabase/supabase-js');

// Your Supabase credentials
const SUPABASE_URL = 'https://lldlumlmvfpalciliubvr.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8';

// Create Supabase client with service role
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function fixSignupDatabase() {
  try {
    console.log('🔧 Starting database fix...');
    
    // First, let's check what we can access
    console.log('🔍 Checking database access...');
    
    // Check if we can access the profiles table
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('*')
      .limit(1);
    
    if (profilesError) {
      console.error('❌ Cannot access profiles table:', profilesError);
      return;
    }
    
    console.log('✅ Profiles table accessible');
    
    // Check the current structure
    const { data: columns, error: columnsError } = await supabase
      .rpc('get_table_columns', { table_name: 'profiles' });
    
    if (columnsError) {
      console.log('ℹ️ Cannot get table structure, proceeding with fix...');
    } else {
      console.log('📋 Current table structure:', columns);
    }
    
    // Try to create the handle_new_user function directly
    console.log('⚙️ Creating handle_new_user function...');
    
    const { error: functionError } = await supabase
      .rpc('create_function_handle_new_user');
    
    if (functionError) {
      console.log('ℹ️ Function creation failed, trying alternative approach...');
      
      // Try to create a simple profile manually to test
      console.log('🧪 Testing profile creation...');
      
      const testProfile = {
        id: '00000000-0000-0000-0000-000000000000',
        email: 'test@example.com',
        full_name: 'Test User',
        username: 'testuser',
        profile_pic_url: '/placeholder.svg',
        verified: false
      };
      
      const { data: insertData, error: insertError } = await supabase
        .from('profiles')
        .insert(testProfile)
        .select();
      
      if (insertError) {
        console.error('❌ Profile insert test failed:', insertError);
        console.log('🔍 This shows us what fields are missing or have constraints');
      } else {
        console.log('✅ Profile insert test successful');
        
        // Clean up test data
        await supabase
          .from('profiles')
          .delete()
          .eq('id', '00000000-0000-0000-0000-000000000000');
      }
    } else {
      console.log('✅ Function created successfully');
    }
    
    console.log('🎯 Database check completed. Check the output above for issues.');
    
  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

// Run the fix
fixSignupDatabase();
