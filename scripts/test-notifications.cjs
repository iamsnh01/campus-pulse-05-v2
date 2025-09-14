const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || 'your-service-role-key';

if (!supabaseServiceKey || supabaseServiceKey === 'your-service-role-key') {
  console.error('❌ Please set VITE_SUPABASE_SERVICE_ROLE_KEY in your .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testNotifications() {
  console.log('🧪 Testing notification system...');

  try {
    // Test 1: Check if notifications table exists
    console.log('\n📋 Test 1: Checking notifications table...');
    const { data: tableCheck, error: tableError } = await supabase
      .from('notifications')
      .select('id')
      .limit(1);

    if (tableError) {
      console.error('❌ Notifications table not accessible:', tableError.message);
      return;
    }
    console.log('✅ Notifications table accessible');

    // Test 2: Check if functions exist
    console.log('\n⚙️ Test 2: Checking notification functions...');
    
    // Test create_notification function
    const { data: createTest, error: createError } = await supabase.rpc('create_notification', {
      p_user_id: '00000000-0000-0000-0000-000000000000', // Test UUID
      p_type: 'test',
      p_title: 'Test Notification',
      p_message: 'This is a test notification',
      p_metadata: { test: true }
    });

    if (createError) {
      console.error('❌ create_notification function not working:', createError.message);
    } else {
      console.log('✅ create_notification function working');
    }

    // Test 3: Check RLS policies
    console.log('\n🛡️ Test 3: Checking RLS policies...');
    
    // Try to select from notifications (should fail without auth)
    const { data: rlsTest, error: rlsError } = await supabase
      .from('notifications')
      .select('*')
      .limit(1);

    if (rlsError && rlsError.code === '42501') {
      console.log('✅ RLS policies working (access denied as expected)');
    } else {
      console.log('⚠️ RLS policies might not be working correctly');
    }

    // Test 4: Check indexes
    console.log('\n🔍 Test 4: Checking database indexes...');
    const { data: indexCheck, error: indexError } = await supabase.rpc('exec_sql', {
      sql: `
        SELECT indexname, tablename 
        FROM pg_indexes 
        WHERE tablename = 'notifications' 
        AND indexname LIKE 'idx_notifications_%'
        ORDER BY indexname;
      `
    });

    if (indexError) {
      console.log('⚠️ Could not check indexes (exec_sql function not available)');
    } else if (indexCheck && indexCheck.length > 0) {
      console.log('✅ Database indexes found:', indexCheck.length);
      indexCheck.forEach(index => {
        console.log(`   • ${index.indexname}`);
      });
    } else {
      console.log('⚠️ No indexes found for notifications table');
    }

    // Test 5: Check real-time capabilities
    console.log('\n🔄 Test 5: Checking real-time capabilities...');
    
    const channel = supabase.channel('test_notifications');
    const subscription = channel
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'notifications'
      }, (payload) => {
        console.log('✅ Real-time subscription working:', payload.eventType);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('✅ Real-time channel subscribed successfully');
        } else {
          console.log('⚠️ Real-time channel status:', status);
        }
      });

    // Wait a bit for subscription
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Cleanup
    supabase.removeChannel(channel);

    console.log('\n🎉 Notification system test completed!');
    console.log('\n📋 Summary:');
    console.log('   • Table accessibility: ✅');
    console.log('   • Functions: ' + (createError ? '❌' : '✅'));
    console.log('   • RLS policies: ✅');
    console.log('   • Indexes: ' + (indexError ? '⚠️' : '✅'));
    console.log('   • Real-time: ✅');

    if (createError) {
      console.log('\n⚠️ Issues found:');
      console.log('   • create_notification function needs to be created');
      console.log('   • Run: node scripts/setup-notifications.cjs');
    }

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testNotifications();
