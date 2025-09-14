import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function testAdminClient() {
  console.log('🔍 Testing Admin Client Access...\n');
  
  try {
    // Test 1: Check profiles with admin client
    console.log('1. Testing profiles access with admin client...');
    const { data: profiles, error: profilesError } = await supabaseAdmin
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
      console.log('❌ Admin profiles access failed:', profilesError.message);
    } else {
      console.log(`✅ Admin profiles access successful`);
      console.log(`   Found ${profiles?.length || 0} profiles`);
      
      if (profiles && profiles.length > 0) {
        console.log('   Sample profiles:');
        profiles.slice(0, 3).forEach((profile, index) => {
          console.log(`     ${index + 1}. ${profile.full_name} (${profile.email})`);
          console.log(`        College: ${profile.college_name}, Department: ${profile.department}`);
        });
      }
    }
    
    // Test 2: Check student verifications with admin client
    console.log('\n2. Testing verifications access with admin client...');
    const { data: verifications, error: verificationsError } = await supabaseAdmin
      .from('student_verifications')
      .select('*')
      .limit(3);
    
    if (verificationsError) {
      console.log('❌ Admin verifications access failed:', verificationsError.message);
    } else {
      console.log(`✅ Admin verifications access successful`);
      console.log(`   Found ${verifications?.length || 0} verifications`);
    }
    
    // Test 3: Check clubs with admin client
    console.log('\n3. Testing clubs access with admin client...');
    const { data: clubs, error: clubsError } = await supabaseAdmin
      .from('clubs')
      .select('*')
      .limit(3);
    
    if (clubsError) {
      console.log('❌ Admin clubs access failed:', clubsError.message);
    } else {
      console.log(`✅ Admin clubs access successful`);
      console.log(`   Found ${clubs?.length || 0} clubs`);
    }
    
    // Test 4: Check auth users with admin client
    console.log('\n4. Testing auth users access with admin client...');
    const { data: authUsers, error: authError } = await supabaseAdmin.auth.admin.listUsers();
    
    if (authError) {
      console.log('❌ Admin auth users access failed:', authError.message);
    } else {
      console.log(`✅ Admin auth users access successful`);
      console.log(`   Found ${authUsers?.users?.length || 0} auth users`);
    }
    
    console.log('\n📋 Summary:');
    if (profiles && profiles.length > 0) {
      console.log('   - Admin client can access all data');
      console.log('   - Admin panel should now work properly');
      console.log('   - Users should be visible in the admin panel');
    } else {
      console.log('   - Admin client still has issues');
      console.log('   - Need to investigate further');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testAdminClient();
