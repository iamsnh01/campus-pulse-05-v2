#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testDiscoverRealtime() {
  console.log('🧪 Testing Discover Page Real-Time Updates...\n');

  try {
    // Simulate what the Discover page does
    console.log('📋 Simulating Discover page fetchAllUsers...');
    
    // First, get current user count (excluding current user)
    const { data: allUsers, error: fetchError } = await supabase
      .from('profiles')
      .select('id, full_name, username, avatar_url, university, major, batch, skills, interests, bio, status, is_verified, clubs')
      .order('created_at', { ascending: false });

    if (fetchError) {
      console.error('❌ Error fetching users:', fetchError.message);
      return;
    }

    console.log(`✅ Found ${allUsers.length} total users in database`);
    
    // Simulate the .neq('id', user.id) filter
    const currentUserId = 'd6f637ef-c48e-4301-afda-bdca22a96e73'; // Example user ID
    const filteredUsers = allUsers.filter(user => user.id !== currentUserId);
    
    console.log(`📊 After filtering out current user: ${filteredUsers.length} users`);
    console.log(`💡 This should match what the Discover page shows`);

    // Set up real-time subscription like the Discover page
    console.log('\n🔌 Setting up real-time subscription (like Discover page)...');
    
    const subscription = supabase
      .channel('discover_profiles_realtime')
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
          
          // Simulate what the Discover page would do
          if (newProfile.id !== currentUserId) {
            console.log('   ✅ Would be added to Discover page (not current user)');
          } else {
            console.log('   ❌ Would NOT be added (is current user)');
          }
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
    console.log('   • Check if you see the updates in the Discover page');
    console.log('   • Look for the "Live" indicator and real-time count changes');
    
    // Keep subscription active for 30 seconds
    setTimeout(async () => {
      console.log('\n🔄 Checking final user count...');
      const { data: finalUsers, error: finalError } = await supabase
        .from('profiles')
        .select('id, full_name, username, created_at')
        .order('created_at', { ascending: false });

      if (!finalError) {
        const finalFilteredUsers = finalUsers.filter(user => user.id !== currentUserId);
        console.log(`✅ Final count: ${finalFilteredUsers.length} users (excluding current user)`);
        
        if (finalFilteredUsers.length !== filteredUsers.length) {
          console.log(`📈 Change detected: ${finalFilteredUsers.length - filteredUsers.length} users`);
          console.log('   • This should be reflected in the Discover page count');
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
testDiscoverRealtime();
