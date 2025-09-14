import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function checkExistingUsers() {
  console.log('🔍 Checking Existing Users and Profiles...\n');
  
  try {
    // Check auth.users table
    console.log('1. Checking auth.users table...');
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();
    
    if (authError) {
      console.log('❌ Auth users check failed:', authError.message);
    } else {
      console.log(`✅ Found ${authUsers?.users?.length || 0} auth users`);
      if (authUsers?.users && authUsers.users.length > 0) {
        console.log('   Sample auth users:');
        authUsers.users.slice(0, 3).forEach((user, index) => {
          console.log(`   ${index + 1}. ID: ${user.id}, Email: ${user.email}, Created: ${user.created_at}`);
        });
      }
    }
    
    // Check profiles table
    console.log('\n2. Checking profiles table...');
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, email, full_name, username, created_at')
      .limit(5);
    
    if (profilesError) {
      console.log('❌ Profiles check failed:', profilesError.message);
    } else {
      console.log(`✅ Found ${profiles?.length || 0} profiles`);
      if (profiles && profiles.length > 0) {
        console.log('   Sample profiles:');
        profiles.forEach((profile, index) => {
          console.log(`   ${index + 1}. ID: ${profile.id}, Email: ${profile.email}, Name: ${profile.full_name}`);
        });
      }
    }
    
    // Check if there's a mismatch
    console.log('\n3. Analysis:');
    if (authUsers?.users && profiles) {
      const authUserIds = new Set(authUsers.users.map(u => u.id));
      const profileIds = new Set(profiles.map(p => p.id));
      
      const missingProfiles = authUsers.users.filter(u => !profileIds.has(u.id));
      const orphanedProfiles = profiles.filter(p => !authUserIds.has(p.id));
      
      console.log(`   - Auth users without profiles: ${missingProfiles.length}`);
      console.log(`   - Orphaned profiles: ${orphanedProfiles.length}`);
      
      if (missingProfiles.length > 0) {
        console.log('   - Users needing profiles:');
        missingProfiles.slice(0, 3).forEach(user => {
          console.log(`     * ${user.email} (${user.id})`);
        });
      }
    }
    
    console.log('\n📝 Summary:');
    if (profiles && profiles.length === 0) {
      console.log('   - No profiles exist yet');
      console.log('   - Users need to sign up first to create profiles');
      console.log('   - The handle_new_user trigger should create profiles automatically');
      console.log('   - Admin panel will show "No users found" until profiles exist');
    } else {
      console.log('   - Profiles exist, admin panel should work');
    }
    
  } catch (error) {
    console.error('❌ Check failed:', error);
  }
}

checkExistingUsers();
