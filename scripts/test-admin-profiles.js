import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM3NTA1NDcsImV4cCI6MjA2OTMyNjU0N30.NEmf_jPNuac01w-XiR2aPqp5Ue8tSYDP0OVCD9fOZNc";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

async function testAdminProfiles() {
  console.log('🔍 Testing Admin Panel Profile Access...\n');
  
  try {
    // Test the exact query that the admin panel uses
    console.log('1. Testing admin panel profiles query...');
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select(`
        id, 
        email, 
        full_name, 
        username, 
        avatar_url, 
        profile_pic_url,
        college_name, 
        department, 
        year_of_study,
        bio,
        skills_or_interests,
        status,
        theme_skin,
        badges,
        profile_views,
        last_active_at,
        anonymous_nickname,
        relationship_status,
        university,
        major,
        batch,
        graduation_year,
        skills,
        interests,
        clubs,
        instagram_url,
        linkedin_url,
        github_url,
        blog_url,
        is_verified,
        verification_status,
        verified,
        created_at,
        updated_at
      `)
      .order('created_at', { ascending: false });
    
    if (profilesError) {
      console.log('❌ Admin profiles query failed:', profilesError.message);
      console.log('   This explains why the admin panel shows "No users found"');
    } else {
      console.log('✅ Admin profiles query successful');
      console.log(`   Found ${profiles?.length || 0} profiles`);
      
      if (profiles && profiles.length > 0) {
        console.log('   Sample profiles:');
        profiles.slice(0, 3).forEach((profile, index) => {
          console.log(`   ${index + 1}. ${profile.full_name} (${profile.email})`);
          console.log(`      College: ${profile.college_name}, Department: ${profile.department}`);
        });
      }
    }
    
    // Test a simpler query to see what columns actually exist
    console.log('\n2. Testing simple profiles query...');
    const { data: simpleProfiles, error: simpleError } = await supabase
      .from('profiles')
      .select('*')
      .limit(3);
    
    if (simpleError) {
      console.log('❌ Simple profiles query failed:', simpleError.message);
    } else {
      console.log('✅ Simple profiles query successful');
      console.log(`   Found ${simpleProfiles?.length || 0} profiles`);
      
      if (simpleProfiles && simpleProfiles.length > 0) {
        const sampleProfile = simpleProfiles[0];
        console.log('   Sample profile columns:');
        Object.keys(sampleProfile).forEach(key => {
          console.log(`     - ${key}: ${sampleProfile[key]}`);
        });
      }
    }
    
    console.log('\n📋 Analysis:');
    if (profilesError) {
      console.log('   - The admin panel query is failing');
      console.log('   - This is why users are not loading');
      console.log('   - Need to fix the column references or RLS policies');
    } else if (profiles && profiles.length > 0) {
      console.log('   - Admin panel query is working');
      console.log('   - Users should be visible in the admin panel');
      console.log('   - The issue might be elsewhere in the UI');
    } else {
      console.log('   - Query works but no profiles returned');
      console.log('   - This suggests a different issue');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testAdminProfiles();
