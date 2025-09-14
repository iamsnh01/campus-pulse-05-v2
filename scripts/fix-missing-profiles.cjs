#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function fixMissingProfiles() {
  console.log('🔍 Fixing Missing Profiles Issue...\n');

  try {
    // Get all auth users
    console.log('📋 Getting all auth users...');
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();
    
    if (authError) {
      console.error('❌ Error fetching auth users:', authError.message);
      return;
    }

    console.log(`✅ Found ${authUsers.users.length} auth users`);

    // Get all profile IDs
    console.log('\n📋 Getting all profile IDs...');
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id');

    if (profilesError) {
      console.error('❌ Error fetching profiles:', profilesError.message);
      return;
    }

    const profileIds = profiles.map(p => p.id);
    console.log(`✅ Found ${profileIds.length} profiles`);

    // Find users without profiles
    const usersWithoutProfiles = authUsers.users.filter(authUser => 
      !profileIds.includes(authUser.id)
    );

    console.log(`\n🔍 Found ${usersWithoutProfiles.length} users without profiles:`);
    
    if (usersWithoutProfiles.length > 0) {
      usersWithoutProfiles.forEach((user, index) => {
        console.log(`   ${index + 1}. ${user.email} (${user.id})`);
        console.log(`      • Created: ${new Date(user.created_at).toLocaleString()}`);
        console.log(`      • Last Sign In: ${user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString() : 'Never'}`);
        console.log(`      • Confirmed: ${user.email_confirmed_at ? 'Yes' : 'No'}`);
      });

      // Ask if we should create missing profiles
      console.log('\n💡 These users exist in auth but have no profile records.');
      console.log('   This explains the count discrepancy:');
      console.log(`   • Auth users: ${authUsers.users.length}`);
      console.log(`   • Profiles: ${profileIds.length}`);
      console.log(`   • Missing: ${usersWithoutProfiles.length}`);
      console.log(`   • Platform shows: ${profileIds.length - 1} (excluding current user)`);

      // Create basic profiles for missing users
      console.log('\n🛠️ Creating basic profiles for missing users...');
      
      for (const authUser of usersWithoutProfiles) {
        try {
          const { error: insertError } = await supabase
            .from('profiles')
            .insert({
              id: authUser.id,
              email: authUser.email,
              username: authUser.email?.split('@')[0] || `user_${authUser.id.slice(0, 8)}`,
              full_name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Unknown User',
              profile_pic_url: '', // Required field
              gender: 'prefer_not_to_say', // Required field
              college_name: 'Unknown College', // Required field
              department: 'Unknown Department', // Required field
              year_of_study: 1, // Required field
              verified: false, // Required field
              status: 'available', // Required field
              theme_skin: 'minimal', // Required field
              badges: [], // Required field
              profile_views: 0, // Required field
              last_active_at: new Date().toISOString(), // Required field
              is_verified: false, // Required field
              verification_status: 'pending', // Required field
              achievements_count: 0, // Required field
              extracurricular: [], // Required field
              project_links: [], // Required field
              certification_urls: [], // Required field
              profile_visibility: 'public', // Required field
              trial_expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days from now
              created_at: authUser.created_at,
              updated_at: new Date().toISOString()
            });

          if (insertError) {
            console.error(`❌ Failed to create profile for ${authUser.email}:`, insertError.message);
          } else {
            console.log(`✅ Created profile for ${authUser.email}`);
          }
        } catch (error) {
          console.error(`❌ Exception creating profile for ${authUser.email}:`, error);
        }
      }

      // Verify the fix
      console.log('\n🔄 Verifying the fix...');
      const { data: finalProfiles, error: finalError } = await supabase
        .from('profiles')
        .select('id');

      if (!finalError) {
        console.log(`✅ Final profile count: ${finalProfiles.length}`);
        console.log(`💡 Platform should now show: ${finalProfiles.length - 1} users (excluding current user)`);
        
        if (finalProfiles.length === authUsers.users.length) {
          console.log('🎉 SUCCESS: All auth users now have profiles!');
          console.log('   • The count discrepancy should be resolved');
          console.log('   • Platform will show the correct user count');
        } else {
          console.log('⚠️ Some profiles may still be missing');
        }
      }

    } else {
      console.log('✅ All auth users have profiles - no fix needed');
    }

  } catch (error) {
    console.error('❌ Error during fix:', error);
  }
}

// Run the fix
fixMissingProfiles();
