const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function checkAuthSettings() {
  console.log('🔍 Checking Supabase Auth Settings...\n');
  
  try {
    // Check if we can access auth admin functions
    console.log('1. Testing Auth Admin Access...');
    const { data: users, error: usersError } = await supabase.auth.admin.listUsers();
    
    if (usersError) {
      console.log('❌ Auth admin access failed:', usersError.message);
      console.log('💡 This might indicate permission issues with the service role key');
    } else {
      console.log('✅ Auth admin access successful');
      console.log(`   Found ${users.users?.length || 0} users`);
    }
    
    // Check if we can access the auth schema
    console.log('\n2. Testing Database Access...');
    const { data: authData, error: authError } = await supabase
      .from('auth.users')
      .select('id, email, email_confirmed_at')
      .limit(1);
    
    if (authError) {
      console.log('❌ Direct auth table access failed:', authError.message);
      console.log('💡 This is expected - auth.users is not directly accessible');
    } else {
      console.log('✅ Direct auth table access successful');
    }
    
    // Check profiles table
    console.log('\n3. Testing Profiles Table...');
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, email, full_name, created_at')
      .limit(5);
    
    if (profilesError) {
      console.log('❌ Profiles table access failed:', profilesError.message);
    } else {
      console.log('✅ Profiles table access successful');
      console.log(`   Found ${profiles?.length || 0} profiles`);
      if (profiles && profiles.length > 0) {
        console.log('   Sample profile:', {
          id: profiles[0].id,
          email: profiles[0].email,
          name: profiles[0].full_name,
          created: profiles[0].created_at
        });
      }
    }
    
    // Test email confirmation flow
    console.log('\n4. Testing Email Confirmation Flow...');
    console.log('💡 To test email confirmation:');
    console.log('   1. Sign up with a new email address');
    console.log('   2. Check if confirmation email is received');
    console.log('   3. Check spam folder');
    console.log('   4. Click the confirmation link');
    
    console.log('\n5. Common Email Confirmation Issues:');
    console.log('   - Email confirmation not enabled in Supabase project');
    console.log('   - SMTP settings not configured');
    console.log('   - Email templates not set up');
    console.log('   - Service role key permissions');
    console.log('   - Project email settings');
    
    console.log('\n6. Next Steps:');
    console.log('   - Check Supabase Dashboard > Authentication > Settings');
    console.log('   - Verify "Enable email confirmations" is ON');
    console.log('   - Check SMTP configuration');
    console.log('   - Review email templates');
    
  } catch (error) {
    console.error('❌ Error checking auth settings:', error);
  }
}

checkAuthSettings();
