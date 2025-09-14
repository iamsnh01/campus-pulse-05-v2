import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM3NTA1NDcsImV4cCI6MjA2OTMyNjU0N30.NEmf_jPNuac01w-XiR2aPqp5Ue8tSYDP0OVCD9fOZNc";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

async function testAuthenticatedAccess() {
  console.log('🔍 Testing Authenticated Access to Profiles...\n');
  
  try {
    // Test 1: Check current auth state
    console.log('1. Checking current auth state...');
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError) {
      console.log('❌ User fetch failed:', userError.message);
    } else if (user) {
      console.log('✅ User authenticated');
      console.log('   User ID:', user.id);
      console.log('   Email:', user.email);
    } else {
      console.log('⚠️  No user authenticated');
    }
    
    // Test 2: Try to access profiles without authentication
    console.log('\n2. Testing profiles access without authentication...');
    const { data: profilesUnauth, error: profilesUnauthError } = await supabase
      .from('profiles')
      .select('id, email, full_name')
      .limit(3);
    
    if (profilesUnauthError) {
      console.log('❌ Unauthenticated profiles access failed:', profilesUnauthError.message);
    } else {
      console.log(`✅ Unauthenticated profiles access successful`);
      console.log(`   Found ${profilesUnauth?.length || 0} profiles`);
    }
    
    // Test 3: Try to sign in with a test account
    console.log('\n3. Testing sign in...');
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: 'test@example.com',
      password: 'testpassword123'
    });
    
    if (signInError) {
      console.log('⚠️  Sign in failed (expected):', signInError.message);
      console.log('   This is normal - we just need to test the auth flow');
    } else {
      console.log('✅ Sign in successful');
    }
    
    // Test 4: Check if we can access profiles after auth attempt
    console.log('\n4. Testing profiles access after auth attempt...');
    const { data: profilesAuth, error: profilesAuthError } = await supabase
      .from('profiles')
      .select('id, email, full_name')
      .limit(3);
    
    if (profilesAuthError) {
      console.log('❌ Profiles access after auth failed:', profilesAuthError.message);
    } else {
      console.log(`✅ Profiles access after auth successful`);
      console.log(`   Found ${profilesAuth?.length || 0} profiles`);
    }
    
    console.log('\n📋 Analysis:');
    if (profilesUnauth && profilesUnauth.length > 0) {
      console.log('   - Profiles are accessible without authentication');
      console.log('   - RLS policy "Profiles are viewable by everyone" is working');
      console.log('   - The issue might be in the admin panel code');
    } else if (profilesAuth && profilesAuth.length > 0) {
      console.log('   - Profiles require authentication to access');
      console.log('   - Admin panel needs to be properly authenticated');
    } else {
      console.log('   - Profiles are not accessible even after authentication');
      console.log('   - This suggests an RLS policy issue');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testAuthenticatedAccess();
