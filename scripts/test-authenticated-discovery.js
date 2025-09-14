import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM3NTA1NDcsImV4cCI6MjA2OTMyNjU0N30.NEmf_jPNuac01w-XiR2aPqp5Ue8tSYDP0OVCD9fOZNc";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

async function testAuthenticatedDiscovery() {
  console.log('🔍 Testing Authenticated Discovery Access...\n');
  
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
      console.log('   This explains why profiles are not accessible');
      console.log('   Discovery page requires user authentication');
    }
    
    // Test 2: Try to access profiles with current auth context
    console.log('\n2. Testing profiles access with current auth...');
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, full_name, email, university, major, batch')
      .neq('id', user?.id || '00000000-0000-0000-0000-000000000000')
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (profilesError) {
      console.log('❌ Profiles access failed:', profilesError.message);
    } else {
      console.log(`✅ Profiles access successful`);
      console.log(`   Found ${profiles?.length || 0} profiles`);
      
      if (profiles && profiles.length > 0) {
        console.log('   Sample profiles:');
        profiles.slice(0, 3).forEach((profile, index) => {
          console.log(`     ${index + 1}. ${profile.full_name} (${profile.email})`);
          console.log(`        ${profile.university} - ${profile.major} - Batch ${profile.batch}`);
        });
      }
    }
    
    // Test 3: Check if we can sign in with a test account
    console.log('\n3. Testing sign in to access profiles...');
    console.log('   Attempting to sign in with a test account...');
    
    // Try to sign in with a known account (this is just for testing)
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
    
    // Test 4: Check profiles after auth attempt
    console.log('\n4. Testing profiles access after auth attempt...');
    const { data: profilesAfterAuth, error: profilesAfterAuthError } = await supabase
      .from('profiles')
      .select('id, full_name, email, university, major, batch')
      .neq('id', user?.id || '00000000-0000-0000-0000-000000000000')
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (profilesAfterAuthError) {
      console.log('❌ Profiles access after auth failed:', profilesAfterAuthError.message);
    } else {
      console.log(`✅ Profiles access after auth successful`);
      console.log(`   Found ${profilesAfterAuth?.length || 0} profiles`);
    }
    
    console.log('\n📋 Analysis:');
    if (!user) {
      console.log('   ❌ No user is authenticated');
      console.log('   🔐 Discovery page requires user authentication');
      console.log('   📱 Users must sign in to see profiles');
      console.log('   🎯 This is the root cause of the issue');
    } else if (profiles && profiles.length > 0) {
      console.log('   ✅ Authenticated user can access profiles');
      console.log('   📊 Discovery page should work for this user');
      console.log('   🎯 The issue might be elsewhere');
    } else {
      console.log('   ❌ Even authenticated users cannot access profiles');
      console.log('   🔍 This suggests an RLS policy issue');
      console.log('   🛠️  Need to check database permissions');
    }
    
    console.log('\n💡 Solution:');
    console.log('   - Users must be authenticated to access the Discovery page');
    console.log('   - The Discovery page should redirect to login if not authenticated');
    console.log('   - Once authenticated, users should see all profiles');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testAuthenticatedDiscovery();
