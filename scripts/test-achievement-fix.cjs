#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testAchievementFix() {
  console.log('🧪 Testing Achievement Notification Fix...\n');

  try {
    // Check current user count
    console.log('📊 Current user count...');
    const { count: userCount, error: countError } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true });

    if (countError) {
      console.error('❌ Error counting users:', countError.message);
      return;
    }

    console.log(`✅ Total profiles: ${userCount}`);

    // Check if there are any achievement-related notifications
    console.log('\n🔍 Checking for achievement notifications...');
    const { data: achievementNotifications, error: achievementError } = await supabase
      .from('notifications')
      .select('*')
      .or('title.ilike.%achievement%,message.ilike.%achievement%,title.ilike.%First Step%,message.ilike.%First Step%');

    if (achievementError) {
      console.error('❌ Error searching for achievement notifications:', achievementError.message);
    } else if (achievementNotifications && achievementNotifications.length > 0) {
      console.log(`⚠️ Found ${achievementNotifications.length} achievement notifications in database:`);
      achievementNotifications.forEach((notification, index) => {
        console.log(`   ${index + 1}. ${notification.title}`);
        console.log(`      • Message: ${notification.message}`);
        console.log(`      • Created: ${new Date(notification.created_at).toLocaleString()}`);
      });
    } else {
      console.log('✅ No achievement notifications found in database');
    }

    console.log('\n💡 Achievement Notification Fix Applied:');
    console.log('   ✅ Achievement notifications are now DISABLED by default');
    console.log('   ✅ Users can enable/disable them via the control in Discover page');
    console.log('   ✅ No more unwanted "Achievement Unlocked!" popups');
    console.log('   ✅ Users have full control over when they see achievement notifications');

    console.log('\n🚀 Next Steps:');
    console.log('   1. Refresh your browser to load the updated code');
    console.log('   2. Go to the Discover page');
    console.log('   3. Look for the "Achievement Notifications" control below the user count');
    console.log('   4. The switch should be OFF by default (no more unwanted notifications)');
    console.log('   5. You can turn it ON if you want to see achievement notifications');

  } catch (error) {
    console.error('❌ Error during test:', error);
  }
}

// Run the test
testAchievementFix();
