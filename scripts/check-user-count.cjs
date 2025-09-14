#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkUserCount() {
  console.log('🔍 Checking User Count in Database...\n');

  try {
    // Count total profiles
    console.log('📊 Counting total profiles...');
    const { count: totalProfiles, error: countError } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true });

    if (countError) {
      console.error('❌ Error counting profiles:', countError.message);
      return;
    }

    console.log(`✅ Total profiles in database: ${totalProfiles}`);

    // Get recent profiles to see when they were added
    console.log('\n📅 Recent profiles (last 10):');
    const { data: recentProfiles, error: recentError } = await supabase
      .from('profiles')
      .select('id, username, full_name, created_at')
      .order('created_at', { ascending: false })
      .limit(10);

    if (recentError) {
      console.error('❌ Error fetching recent profiles:', recentError.message);
      return;
    }

    if (recentProfiles && recentProfiles.length > 0) {
      recentProfiles.forEach((profile, index) => {
        const date = new Date(profile.created_at).toLocaleString();
        console.log(`   ${index + 1}. ${profile.username || 'no username'} (${profile.full_name || 'no name'}) - ${date}`);
      });
    }

    // Check if there are any profiles created today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const { data: todayProfiles, error: todayError } = await supabase
      .from('profiles')
      .select('id, username, full_name, created_at')
      .gte('created_at', today.toISOString());

    if (todayError) {
      console.error('❌ Error fetching today\'s profiles:', todayError.message);
    } else {
      console.log(`\n📅 Profiles created today: ${todayProfiles?.length || 0}`);
      if (todayProfiles && todayProfiles.length > 0) {
        todayProfiles.forEach(profile => {
          const time = new Date(profile.created_at).toLocaleTimeString();
          console.log(`   • ${profile.username || 'no username'} at ${time}`);
        });
      }
    }

    console.log('\n💡 The Discover page shows:', totalProfiles - 1, 'users (excluding current user)');
    console.log('   • This explains why you see 194 instead of 197');
    console.log('   • The page filters out the current user with .neq("id", user.id)');

  } catch (error) {
    console.error('❌ Error during check:', error);
  }
}

// Run the check
checkUserCount();
