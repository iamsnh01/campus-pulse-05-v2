import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM3NTA1NDcsImV4cCI6MjA2OTMyNjU0N30.NEmf_jPNuac01w-XiR2aPqp5Ue8tSYDP0OVCD9fOZNc";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

async function testAdminAccess() {
  console.log('🔍 Testing Admin Access to Profiles Table...\n');
  
  try {
    // Test 1: Check if we can access profiles table
    console.log('1. Testing profiles table access...');
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, email, full_name, username')
      .limit(5);
    
    if (profilesError) {
      console.log('❌ Profiles access failed:', profilesError.message);
      console.log('   This suggests RLS policies are blocking access');
    } else {
      console.log('✅ Profiles access successful');
      console.log(`   Found ${profiles?.length || 0} profiles`);
      if (profiles && profiles.length > 0) {
        console.log('   Sample profile:', {
          id: profiles[0].id,
          email: profiles[0].email,
          name: profiles[0].full_name
        });
      }
    }
    
    // Test 2: Check student verifications table
    console.log('\n2. Testing student_verifications table access...');
    const { data: verifications, error: verificationsError } = await supabase
      .from('student_verifications')
      .select('id, user_id, status')
      .limit(5);
    
    if (verificationsError) {
      console.log('❌ Verifications access failed:', verificationsError.message);
    } else {
      console.log('✅ Verifications access successful');
      console.log(`   Found ${verifications?.length || 0} verifications`);
    }
    
    // Test 3: Check clubs table
    console.log('\n3. Testing clubs table access...');
    const { data: clubs, error: clubsError } = await supabase
      .from('clubs')
      .select('id, name, owner_id')
      .limit(5);
    
    if (clubsError) {
      console.log('❌ Clubs access failed:', clubsError.message);
    } else {
      console.log('✅ Clubs access successful');
      console.log(`   Found ${clubs?.length || 0} clubs`);
    }
    
    // Test 4: Check current user
    console.log('\n4. Testing current user...');
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError) {
      console.log('❌ User fetch failed:', userError.message);
    } else if (user) {
      console.log('✅ User fetch successful');
      console.log('   User ID:', user.id);
      console.log('   Email:', user.email);
      console.log('   Created:', user.created_at);
    } else {
      console.log('⚠️  No user found (not authenticated)');
    }
    
    console.log('\n📋 Summary:');
    if (profilesError) {
      console.log('   - Profiles table access is blocked by RLS policies');
      console.log('   - Need to check RLS policies in Supabase Dashboard');
      console.log('   - Or authenticate as a user with proper permissions');
    } else {
      console.log('   - All tables accessible');
      console.log('   - Admin panel should work');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testAdminAccess();
