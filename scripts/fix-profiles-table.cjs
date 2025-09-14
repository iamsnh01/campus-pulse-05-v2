#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');

// Load environment variables
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkAndFixProfiles() {
  console.log('🔍 Checking and fixing profiles table...\n');

  try {
    // Check current profiles
    console.log('1️⃣ Checking current profiles...');
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('*');

    if (profilesError) {
      console.log('❌ Error fetching profiles:', profilesError.message);
      return;
    }

    console.log(`📊 Found ${profiles?.length || 0} profiles`);

    if (profiles && profiles.length > 0) {
      console.log('\n📋 Current profiles:');
      profiles.forEach(profile => {
        console.log(`  - ${profile.full_name || profile.username || 'Unknown'} (${profile.id})`);
      });
    }

    // Check auth users
    console.log('\n2️⃣ Checking auth users...');
    const { data: { users }, error: authError } = await supabase.auth.admin.listUsers();

    if (authError) {
      console.log('❌ Error fetching auth users:', authError.message);
      console.log('⚠️  This requires admin privileges. Showing manual fix instead.');
      showManualFix();
      return;
    }

    console.log(`👥 Found ${users?.length || 0} auth users`);

    if (users && users.length > 0) {
      console.log('\n📋 Auth users:');
      users.forEach(user => {
        const name = user.user_metadata?.full_name || user.user_metadata?.name || user.email || 'Unknown';
        console.log(`  - ${name} (${user.id})`);
      });

      // Check which users don't have profiles
      const userIds = users.map(u => u.id);
      const existingProfileIds = profiles?.map(p => p.id) || [];
      const missingProfileIds = userIds.filter(id => !existingProfileIds.includes(id));

      if (missingProfileIds.length > 0) {
        console.log(`\n❌ Found ${missingProfileIds.length} users without profiles:`);
        missingProfileIds.forEach(id => {
          const user = users.find(u => u.id === id);
          const name = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email || 'Unknown';
          console.log(`  - ${name} (${id})`);
        });

        console.log('\n🛠️  Attempting to create missing profiles...');
        await createMissingProfiles(users, profiles);
      } else {
        console.log('✅ All auth users have profiles!');
      }
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
    showManualFix();
  }
}

async function createMissingProfiles(authUsers, existingProfiles) {
  try {
    const existingProfileIds = existingProfiles?.map(p => p.id) || [];
    const usersToCreate = authUsers.filter(user => !existingProfileIds.includes(user.id));

    console.log(`\n📝 Creating ${usersToCreate.length} missing profiles...`);

    for (const user of usersToCreate) {
      const profileData = {
        id: user.id,
        full_name: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'User',
        username: user.user_metadata?.username || user.email?.split('@')[0] || `user_${user.id.slice(0, 8)}`,
        email: user.email,
        avatar_url: user.user_metadata?.avatar_url,
        created_at: user.created_at,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('profiles')
        .insert(profileData)
        .select()
        .single();

      if (error) {
        console.log(`❌ Failed to create profile for ${profileData.full_name}:`, error.message);
      } else {
        console.log(`✅ Created profile for ${profileData.full_name}`);
      }
    }

    // Verify the fix
    console.log('\n🔍 Verifying profiles after fix...');
    const { data: updatedProfiles, error: verifyError } = await supabase
      .from('profiles')
      .select('*');

    if (verifyError) {
      console.log('❌ Error verifying profiles:', verifyError.message);
    } else {
      console.log(`✅ Now have ${updatedProfiles?.length || 0} profiles`);
    }

  } catch (error) {
    console.error('❌ Error creating profiles:', error.message);
    showManualFix();
  }
}

function showManualFix() {
  console.log('\n📋 Manual Fix Required:');
  console.log('Run this SQL in your Supabase SQL Editor:');
  console.log(`
-- Fix: Create profiles for existing auth users
INSERT INTO public.profiles (id, full_name, username, email, created_at, updated_at)
SELECT 
  u.id,
  COALESCE(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', split_part(u.email, '@', 1)) as full_name,
  COALESCE(u.raw_user_meta_data->>'username', split_part(u.email, '@', 1)) as username,
  u.email,
  u.created_at,
  u.updated_at
FROM auth.users u
WHERE NOT EXISTS (
  SELECT 1 FROM public.profiles p WHERE p.id = u.id
)
ON CONFLICT (id) DO NOTHING;

-- Verify the fix
SELECT COUNT(*) as total_profiles FROM public.profiles;
SELECT COUNT(*) as total_auth_users FROM auth.users;
  `);
}

// Run the check and fix
checkAndFixProfiles().then(() => {
  console.log('\n🏁 Profile check and fix completed');
  process.exit(0);
}).catch(error => {
  console.error('❌ Process failed:', error);
  process.exit(1);
});
