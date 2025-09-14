#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testRealtimeUsers() {
  console.log('🧪 Testing Real-Time User Updates...\n');

  try {
    // First, get current user count
    console.log('📊 Current user count...');
    const { count: currentCount, error: countError } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true });

    if (countError) {
      console.error('❌ Error counting profiles:', countError.message);
      return;
    }

    console.log(`✅ Current total profiles: ${currentCount}`);

    // Set up real-time subscription
    console.log('\n🔌 Setting up real-time subscription...');
    
    const subscription = supabase
      .channel('test_profiles_realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'profiles'
        },
        (payload) => {
          const newProfile = payload.new;
          console.log('🆕 REAL-TIME: New user joined!');
          console.log('   • ID:', newProfile.id);
          console.log('   • Username:', newProfile.username || 'no username');
          console.log('   • Full Name:', newProfile.full_name || 'no name');
          console.log('   • Created at:', new Date(newProfile.created_at).toLocaleString());
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'profiles'
        },
        (payload) => {
          const deletedProfile = payload.old;
          console.log('🗑️ REAL-TIME: User deleted!');
          console.log('   • ID:', deletedProfile.id);
          console.log('   • Username:', deletedProfile.username || 'no username');
          console.log('   • Full Name:', deletedProfile.full_name || 'no name');
        }
      )
      .subscribe((status) => {
        console.log('📡 Subscription status:', status);
      });

    console.log('✅ Real-time subscription active!');
    console.log('\n💡 Now when you:');
    console.log('   • Add a new user to the database');
    console.log('   • Delete a user from the database');
    console.log('   • The subscription will show real-time updates');
    
    console.log('\n⏰ Subscription will stay active for 30 seconds...');
    
    // Keep subscription active for 30 seconds
    setTimeout(async () => {
      console.log('\n🔄 Checking final user count...');
      const { count: finalCount, error: finalCountError } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      if (!finalCountError) {
        console.log(`✅ Final total profiles: ${finalCount}`);
        if (finalCount !== currentCount) {
          console.log(`📈 Change detected: ${finalCount - currentCount} users`);
        } else {
          console.log('📊 No change in user count');
        }
      }

      console.log('\n🔌 Unsubscribing...');
      subscription.unsubscribe();
      console.log('✅ Test complete!');
      process.exit(0);
    }, 30000);

  } catch (error) {
    console.error('❌ Error during test:', error);
  }
}

// Run the test
testRealtimeUsers();
