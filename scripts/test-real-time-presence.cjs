#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');

// Load Supabase configuration
const SUPABASE_URL = 'https://your-project.supabase.co'; // Replace with your actual URL
const SUPABASE_ANON_KEY = 'your-anon-key'; // Replace with your actual key

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testRealTimePresence() {
  console.log('🔍 Testing Real-Time Presence System...\n');

  try {
    // 1. Check if profiles table has last_seen column
    console.log('1. Checking profiles table structure...');
    const { data: columns, error: columnsError } = await supabase
      .from('information_schema.columns')
      .select('column_name, data_type')
      .eq('table_name', 'profiles')
      .eq('table_schema', 'public');

    if (columnsError) {
      console.error('❌ Error checking table structure:', columnsError);
      return;
    }

    const hasLastSeen = columns.some(col => col.column_name === 'last_seen');
    console.log(hasLastSeen ? '✅ last_seen column exists' : '❌ last_seen column missing');
    
    if (!hasLastSeen) {
      console.log('⚠️  Need to add last_seen column to profiles table');
      console.log('   Run: ALTER TABLE profiles ADD COLUMN last_seen TIMESTAMP WITH TIME ZONE DEFAULT now();');
    }

    // 2. Check current user presence data
    console.log('\n2. Checking current user presence...');
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, username, last_seen')
      .limit(5);

    if (profilesError) {
      console.error('❌ Error fetching profiles:', profilesError);
      return;
    }

    console.log(`📊 Found ${profiles.length} profiles:`);
    profiles.forEach(profile => {
      const lastSeen = profile.last_seen ? new Date(profile.last_seen) : null;
      const isOnline = lastSeen && (Date.now() - lastSeen.getTime()) < 5 * 60 * 1000; // 5 minutes
      console.log(`   ${profile.username || 'Unknown'}: ${isOnline ? '🟢 Online' : '🔴 Offline'} (last seen: ${lastSeen ? lastSeen.toLocaleString() : 'Never'})`);
    });

    // 3. Test real-time subscription
    console.log('\n3. Testing real-time subscription...');
    const channel = supabase
      .channel('presence_test')
      .on('postgres_changes', 
        { event: 'UPDATE', schema: 'public', table: 'profiles' },
        (payload) => {
          console.log('🔄 Real-time update received:', payload);
        }
      )
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'profiles' },
        (payload) => {
          console.log('➕ New profile created:', payload);
        }
      )
      .subscribe((status) => {
        console.log('📡 Subscription status:', status);
      });

    // 4. Simulate user activity
    console.log('\n4. Simulating user activity...');
    if (profiles.length > 0) {
      const testProfile = profiles[0];
      console.log(`   Updating last_seen for user: ${testProfile.username || testProfile.id}`);
      
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ last_seen: new Date().toISOString() })
        .eq('id', testProfile.id);

      if (updateError) {
        console.error('❌ Error updating presence:', updateError);
      } else {
        console.log('✅ Presence updated successfully');
      }
    }

    // 5. Wait for real-time updates
    console.log('\n5. Waiting for real-time updates (10 seconds)...');
    await new Promise(resolve => setTimeout(resolve, 10000));

    // 6. Check updated presence
    console.log('\n6. Checking updated presence...');
    const { data: updatedProfiles, error: updatedError } = await supabase
      .from('profiles')
      .select('id, username, last_seen')
      .limit(5);

    if (updatedError) {
      console.error('❌ Error fetching updated profiles:', updatedError);
    } else {
      console.log('📊 Updated profiles:');
      updatedProfiles.forEach(profile => {
        const lastSeen = profile.last_seen ? new Date(profile.last_seen) : null;
        const isOnline = lastSeen && (Date.now() - lastSeen.getTime()) < 5 * 60 * 1000;
        console.log(`   ${profile.username || 'Unknown'}: ${isOnline ? '🟢 Online' : '🔴 Offline'} (last seen: ${lastSeen ? lastSeen.toLocaleString() : 'Never'})`);
      });
    }

    // 7. Test online users count
    console.log('\n7. Testing online users count...');
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { count: onlineCount, error: countError } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .gte('last_seen', fiveMinutesAgo);

    if (countError) {
      console.error('❌ Error counting online users:', countError);
    } else {
      console.log(`🟢 Online users: ${onlineCount}`);
      console.log(`🔴 Offline users: ${Math.max(0, (profiles.length || 0) - onlineCount)}`);
      console.log(`📊 Total users: ${profiles.length || 0}`);
    }

    // Cleanup
    supabase.removeChannel(channel);
    console.log('\n✅ Real-time presence test completed!');

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testRealTimePresence();
