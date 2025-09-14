const { createClient } = require('@supabase/supabase-js');

// You'll need to add your Supabase credentials here
const supabaseUrl = 'YOUR_SUPABASE_URL';
const supabaseServiceKey = 'YOUR_SUPABASE_SERVICE_ROLE_KEY';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function quickTest() {
  console.log('🧪 Quick Trial System Test...\n');

  try {
    // 1. Check if trial_expires_at column exists
    console.log('1. Checking trial_expires_at column...');
    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, trial_expires_at, verified')
      .limit(3);

    if (error) {
      console.error('❌ Error:', error.message);
      return;
    }

    console.log(`✅ Found ${profiles.length} profiles`);
    profiles.forEach(p => {
      console.log(`   - ${p.full_name}: trial_expires_at = ${p.trial_expires_at || 'NULL'}`);
    });

    // 2. Test get_trial_status function
    if (profiles.length > 0) {
      console.log('\n2. Testing get_trial_status function...');
      const { data: trialStatus, error: trialError } = await supabase
        .rpc('get_trial_status', { user_id: profiles[0].id });

      if (trialError) {
        console.log(`❌ Function error: ${trialError.message}`);
      } else {
        console.log(`✅ Function working:`, trialStatus);
      }
    }

    // 3. Check for users without trial data
    console.log('\n3. Checking for missing trial data...');
    const { data: missingTrial, error: missingError } = await supabase
      .from('profiles')
      .select('id, email, full_name')
      .is('trial_expires_at', null);

    if (missingError) {
      console.log(`❌ Error: ${missingError.message}`);
    } else {
      console.log(`   Found ${missingTrial.length} users without trial data`);
      if (missingTrial.length > 0) {
        console.log('   Users needing trial data:');
        missingTrial.slice(0, 3).forEach(u => {
          console.log(`     - ${u.full_name} (${u.email})`);
        });
      }
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
quickTest();
