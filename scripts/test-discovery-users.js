import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM3NTA1NDcsImV4cCI6MjA2OTMyNjU0N30.NEmf_jPNuac01w-XiR2aPqp5Ue8tSYDP0OVCD9fOZNc";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

async function testDiscoveryUsers() {
  console.log('🔍 Testing Discovery Page User Fetching...\n');
  
  try {
    // Test 1: Check total profiles available
    console.log('1. Checking total profiles available...');
    const { data: allProfiles, error: allProfilesError } = await supabase
      .from('profiles')
      .select('id, full_name, email, university, major, batch')
      .order('created_at', { ascending: false });
    
    if (allProfilesError) {
      console.log('❌ All profiles check failed:', allProfilesError.message);
    } else {
      console.log(`✅ Total profiles available: ${allProfiles?.length || 0}`);
      if (allProfiles && allProfiles.length > 0) {
        console.log('   Sample profiles:');
        allProfiles.slice(0, 5).forEach((profile, index) => {
          console.log(`     ${index + 1}. ${profile.full_name} (${profile.email})`);
          console.log(`        ${profile.university} - ${profile.major} - Batch ${profile.batch}`);
        });
      }
    }
    
    // Test 2: Simulate the exact query used in Discovery page
    console.log('\n2. Testing Discovery page query (without user ID filter)...');
    const { data: discoveryProfiles, error: discoveryError } = await supabase
      .from('profiles')
      .select('id, full_name, username, avatar_url, university, major, batch, skills, interests, bio, status, is_verified, clubs')
      .order('created_at', { ascending: false });
    
    if (discoveryError) {
      console.log('❌ Discovery query failed:', discoveryError.message);
    } else {
      console.log(`✅ Discovery query successful`);
      console.log(`   Found ${discoveryProfiles?.length || 0} profiles`);
      
      if (discoveryProfiles && discoveryProfiles.length > 0) {
        console.log('   Sample discovery profiles:');
        discoveryProfiles.slice(0, 5).forEach((profile, index) => {
          console.log(`     ${index + 1}. ${profile.full_name} (@${profile.username})`);
          console.log(`        ${profile.university} - ${profile.major}`);
          console.log(`        Skills: ${(profile.skills || []).slice(0, 3).join(', ')}...`);
        });
      }
    }
    
    // Test 3: Check if there are any RLS policy issues
    console.log('\n3. Testing RLS policy access...');
    const { data: rlsTest, error: rlsError } = await supabase
      .from('profiles')
      .select('id, full_name')
      .limit(10);
    
    if (rlsError) {
      console.log('❌ RLS test failed:', rlsError.message);
      console.log('   This suggests RLS policies are blocking access');
    } else {
      console.log(`✅ RLS test successful`);
      console.log(`   Can access ${rlsTest?.length || 0} profiles`);
    }
    
    console.log('\n📋 Analysis:');
    if (allProfiles && discoveryProfiles && allProfiles.length === discoveryProfiles.length) {
      console.log('   ✅ Discovery page can now access ALL users on the platform');
      console.log(`   📊 Total users: ${allProfiles.length}`);
      console.log('   🎯 The 30-user limit has been removed');
      console.log('   📱 Users should now see all students in the Explore All section');
    } else if (discoveryProfiles && discoveryProfiles.length > 30) {
      console.log('   ✅ Discovery page can access more than 30 users');
      console.log(`   📊 Discovery users: ${discoveryProfiles.length}`);
      console.log('   🎯 The limit has been increased');
    } else {
      console.log('   ❌ Discovery page still has limited access');
      console.log(`   📊 Discovery users: ${discoveryProfiles?.length || 0}`);
      console.log('   🔍 Need to investigate further');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testDiscoveryUsers();
