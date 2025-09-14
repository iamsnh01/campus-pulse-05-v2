#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkAchievementNotifications() {
  console.log('🔍 Checking Achievement Notifications...\n');

  try {
    // Check if notifications table exists
    console.log('📋 Checking notifications table...');
    const { data: notifications, error: notificationsError } = await supabase
      .from('notifications')
      .select('*')
      .limit(10);

    if (notificationsError) {
      console.error('❌ Error accessing notifications table:', notificationsError.message);
      console.log('💡 This might be why achievement notifications are appearing');
      return;
    }

    console.log(`✅ Found ${notifications?.length || 0} notifications`);
    
    if (notifications && notifications.length > 0) {
      console.log('\n📊 Sample notifications:');
      notifications.forEach((notification, index) => {
        console.log(`   ${index + 1}. ${notification.title}`);
        console.log(`      • Message: ${notification.message}`);
        console.log(`      • Type: ${notification.type}`);
        console.log(`      • Created: ${new Date(notification.created_at).toLocaleString()}`);
        console.log(`      • Read: ${notification.read}`);
        console.log('');
      });
    }

    // Check for achievement-related notifications
    console.log('🔍 Searching for achievement notifications...');
    const { data: achievementNotifications, error: achievementError } = await supabase
      .from('notifications')
      .select('*')
      .or('title.ilike.%achievement%,message.ilike.%achievement%,title.ilike.%First Step%,message.ilike.%First Step%');

    if (achievementError) {
      console.error('❌ Error searching for achievement notifications:', achievementError.message);
    } else if (achievementNotifications && achievementNotifications.length > 0) {
      console.log(`\n🎯 Found ${achievementNotifications.length} achievement-related notifications:`);
      achievementNotifications.forEach((notification, index) => {
        console.log(`   ${index + 1}. ${notification.title}`);
        console.log(`      • Message: ${notification.message}`);
        console.log(`      • Type: ${notification.type}`);
        console.log(`      • Created: ${new Date(notification.created_at).toLocaleString()}`);
      });
    } else {
      console.log('✅ No achievement notifications found in database');
    }

    // Check if there are any database functions or triggers
    console.log('\n🔍 Checking for achievement-related database functions...');
    const { data: functions, error: functionsError } = await supabase
      .rpc('get_achievement_functions');

    if (functionsError) {
      console.log('⚠️ Could not check for achievement functions (function may not exist)');
    } else {
      console.log('✅ Achievement functions found:', functions);
    }

    console.log('\n💡 The unwanted achievement notifications might be coming from:');
    console.log('   1. Database triggers or functions');
    console.log('   2. Frontend code that creates them automatically');
    console.log('   3. Sample notifications in the useRealtimeNotifications hook');
    console.log('   4. Browser storage or cached notifications');

  } catch (error) {
    console.error('❌ Error during check:', error);
  }
}

// Run the check
checkAchievementNotifications();
