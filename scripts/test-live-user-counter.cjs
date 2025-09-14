const { createClient } = require('@supabase/supabase-js');

// Load environment variables or use direct keys
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://your-project.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'your-service-role-key';

// Create Supabase client with service role for admin access
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function testLiveUserCounter() {
  console.log('🧪 Testing Live User Counter Functionality...\n');

  try {
    // Test 1: Get total registered users
    console.log('📊 Test 1: Total Registered Users');
    const { count: totalUsers, error: totalError } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true });

    if (totalError) {
      console.error('❌ Error fetching total users:', totalError);
    } else {
      console.log(`✅ Total users: ${totalUsers || 0}`);
    }

    // Test 2: Get online users (active in last 5 minutes)
    console.log('\n📊 Test 2: Online Users (Last 5 minutes)');
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { count: onlineUsers, error: onlineError } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .gte('last_seen', fiveMinutesAgo);

    if (onlineError) {
      console.error('❌ Error fetching online users:', onlineError);
    } else {
      console.log(`✅ Online users: ${onlineUsers || 0}`);
    }

    // Test 3: Get users currently registering (created in last 10 minutes)
    console.log('\n📊 Test 3: Users Currently Registering (Last 10 minutes)');
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count: usersRegistering, error: registeringError } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', tenMinutesAgo);

    if (registeringError) {
      console.error('❌ Error fetching registering users:', registeringError);
    } else {
      console.log(`✅ Users registering: ${usersRegistering || 0}`);
    }

    // Test 4: Check if last_seen column exists
    console.log('\n📊 Test 4: Check last_seen column');
    try {
      const { data: sampleProfile, error: sampleError } = await supabase
        .from('profiles')
        .select('last_seen')
        .limit(1);

      if (sampleError) {
        console.log('❌ last_seen column not found or accessible');
        console.log('💡 You may need to add this column to the profiles table');
      } else {
        console.log('✅ last_seen column exists and is accessible');
      }
    } catch (error) {
      console.log('❌ Error checking last_seen column:', error.message);
    }

    // Test 5: Calculate growth rate
    console.log('\n📊 Test 5: Growth Rate Calculation');
    const total = totalUsers || 0;
    const registering = usersRegistering || 0;
    const growthRate = total > 0 ? Math.round((registering / total) * 100) : 0;
    console.log(`✅ Growth rate: +${growthRate}% (${registering} new / ${total} total)`);

    // Test 6: Real-time subscription test
    console.log('\n📊 Test 6: Real-time Subscription Test');
    console.log('Setting up real-time subscription for profiles table...');
    
    const channel = supabase
      .channel('test_live_stats')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'profiles' 
        }, 
        (payload) => {
          console.log('🔄 Real-time update received:', payload.event, payload.table);
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('✅ Real-time subscription active');
        } else {
          console.log('❌ Real-time subscription failed:', status);
        }
      });

    // Wait a bit to see if we get any updates
    setTimeout(async () => {
      console.log('\n🔄 Testing real-time updates...');
      
      // Try to update a profile to trigger real-time event
      try {
        const { error: updateError } = await supabase
          .from('profiles')
          .update({ updated_at: new Date().toISOString() })
          .limit(1);

        if (updateError) {
          console.log('⚠️  Could not trigger test update (this is normal if no profiles exist)');
        } else {
          console.log('✅ Test update sent, check for real-time event above');
        }
      } catch (error) {
        console.log('⚠️  Could not trigger test update:', error.message);
      }

      // Clean up
      supabase.removeChannel(channel);
      console.log('\n🧹 Cleanup complete');
    }, 3000);

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

// Run the test
testLiveUserCounter();

console.log('\n💡 To run this with your actual Supabase credentials:');
console.log('1. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables');
console.log('2. Or modify the script with your actual keys');
console.log('3. Run: node scripts/test-live-user-counter.cjs');
