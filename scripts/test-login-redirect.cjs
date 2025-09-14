const { createClient } = require('@supabase/supabase-js');

// Using the same Supabase configuration as the client
const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM3NTA1NDcsImV4cCI6MjA2OTMyNjU0N30.NEmf_jPNuac01w-XiR2aPqp5Ue8tSYDP0OVCD9fOZNc";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testLoginRedirect() {
  console.log('🔐 Testing Login and Redirect Flow...\n');

  try {
    // Test with a test account
    const testEmail = 'test@example.com';
    const testPassword = 'testpassword123';

    console.log('1. Testing login with test credentials...');
    const { data: { session, user }, error } = await supabase.auth.signInWithPassword({
      email: testEmail,
      password: testPassword
    });

    if (error) {
      console.log(`   ❌ Login failed: ${error.message}`);
      console.log('   💡 This is expected if the test account doesn\'t exist');
      
      // Try to check if any user is already logged in
      console.log('\n2. Checking current session...');
      const { data: { session: currentSession }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.log(`   ❌ Session check error: ${sessionError.message}`);
      } else if (currentSession) {
        console.log(`   ✅ Active session found for: ${currentSession.user.email}`);
        console.log(`   📍 User ID: ${currentSession.user.id}`);
        console.log(`   📍 Email confirmed: ${currentSession.user.email_confirmed_at ? 'Yes' : 'No'}`);
        
        // Check profile
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', currentSession.user.id)
          .single();
          
        if (profile) {
          console.log(`   ✅ Profile exists: ${profile.full_name || profile.username || 'No name'}`);
          console.log(`   📍 College: ${profile.college_name || 'Not set'}`);
        } else {
          console.log(`   ⚠️  No profile found: ${profileError?.message}`);
        }
      } else {
        console.log('   ⚠️  No active session');
      }
    } else {
      console.log(`   ✅ Login successful!`);
      console.log(`   📍 User: ${user.email}`);
      console.log(`   📍 User ID: ${user.id}`);
      console.log(`   📍 Session expires: ${new Date(session.expires_at * 1000).toLocaleString()}`);
      
      // Check profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
        
      if (profile) {
        console.log(`   ✅ Profile found: ${profile.full_name || profile.username}`);
      }
    }

    console.log('\n3. Testing authentication state...');
    
    // Subscribe to auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log(`   📍 Auth event: ${event}`);
      if (session) {
        console.log(`   📍 Session user: ${session.user.email}`);
      }
    });
    
    // Clean up subscription
    setTimeout(() => {
      subscription.unsubscribe();
      console.log('\n✅ Test complete!');
      console.log('\nNext steps:');
      console.log('1. Open the app in browser');
      console.log('2. Check browser console for auth logs');
      console.log('3. Try logging in with valid credentials');
      console.log('4. Verify redirect to /feed happens after login');
      process.exit(0);
    }, 2000);

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

testLoginRedirect().catch(console.error);