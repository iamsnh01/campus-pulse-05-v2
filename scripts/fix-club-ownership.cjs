#!/usr/bin/env node

/**
 * Script to debug and fix club ownership issues
 * This script helps verify that club owners are properly set up in the club_members table
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Initialize Supabase client
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkClubOwnership() {
  console.log('🔍 Checking club ownership...\n');

  try {
    // Fetch all clubs
    const { data: clubs, error: clubsError } = await supabaseAdmin
      .from('clubs')
      .select('*')
      .order('created_at', { ascending: false });

    if (clubsError) {
      console.error('❌ Error fetching clubs:', clubsError);
      return;
    }

    console.log(`📊 Found ${clubs.length} clubs\n`);

    for (const club of clubs) {
      console.log(`🏛️  Club: ${club.name}`);
      console.log(`   ID: ${club.id}`);
      console.log(`   Owner ID: ${club.owner_id}`);
      console.log(`   Status: ${club.status}`);
      console.log(`   Created: ${new Date(club.created_at).toLocaleDateString()}`);

      // Check if owner exists in club_members table
      const { data: membership, error: membershipError } = await supabaseAdmin
        .from('club_members')
        .select('*')
        .eq('club_id', club.id)
        .eq('user_id', club.owner_id)
        .single();

      if (membershipError) {
        console.log(`   ❌ Owner NOT in club_members table`);
        
        // Check if owner profile exists
        const { data: profile, error: profileError } = await supabaseAdmin
          .from('profiles')
          .select('id, full_name, email')
          .eq('id', club.owner_id)
          .single();

        if (profileError) {
          console.log(`   ❌ Owner profile NOT found (ID: ${club.owner_id})`);
        } else {
          console.log(`   ✅ Owner profile found: ${profile.full_name} (${profile.email})`);
          
          // Fix: Add owner to club_members table
          console.log(`   🔧 Fixing: Adding owner to club_members table...`);
          const { error: insertError } = await supabaseAdmin
            .from('club_members')
            .insert({
              club_id: club.id,
              user_id: club.owner_id,
              role: 'owner'
            });

          if (insertError) {
            console.log(`   ❌ Failed to add owner: ${insertError.message}`);
          } else {
            console.log(`   ✅ Owner successfully added to club_members table`);
          }
        }
      } else {
        console.log(`   ✅ Owner in club_members table with role: ${membership.role}`);
      }

      console.log('');
    }

    console.log('✅ Club ownership check completed!');

  } catch (error) {
    console.error('❌ Error in checkClubOwnership:', error);
  }
}

async function main() {
  console.log('🚀 Starting club ownership check...\n');
  
  if (!process.env.VITE_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('❌ Missing environment variables:');
    console.error('   - VITE_SUPABASE_URL');
    console.error('   - SUPABASE_SERVICE_ROLE_KEY');
    console.error('\nPlease check your .env file');
    return;
  }

  await checkClubOwnership();
}

main().catch(console.error);
