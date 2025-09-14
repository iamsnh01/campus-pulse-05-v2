const { createClient } = require('@supabase/supabase-js');

// Replace with your Supabase credentials
const supabaseUrl = 'YOUR_SUPABASE_URL';
const supabaseServiceKey = 'YOUR_SUPABASE_SERVICE_ROLE_KEY';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testTrialSystem() {
  console.log('🧪 Testing Trial System...\n');

  try {
    // 1. Check current trial status
    console.log('1. Checking current trial status...');
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, email, full_name, verified, trial_expires_at, created_at')
      .limit(5);

    if (profilesError) {
      console.error('❌ Error fetching profiles:', profilesError);
      return;
    }

    console.log(`✅ Found ${profiles.length} profiles`);
    profiles.forEach(profile => {
      const trialExpires = profile.trial_expires_at ? new Date(profile.trial_expires_at) : null;
      const now = new Date();
      const daysRemaining = trialExpires ? Math.ceil((trialExpires.getTime() - now.getTime()) / (1000 * 3600 * 24)) : 0;
      
      console.log(`   - ${profile.full_name} (${profile.email}):`);
      console.log(`     Verified: ${profile.verified ? 'Yes' : 'No'}`);
      console.log(`     Trial Expires: ${trialExpires ? trialExpires.toLocaleDateString() : 'Not set'}`);
      console.log(`     Days Remaining: ${daysRemaining > 0 ? daysRemaining : 'Expired'}`);
      console.log('');
    });

    // 2. Test trial functions if they exist
    console.log('2. Testing trial functions...');
    
    // Test get_trial_status function
    if (profiles.length > 0) {
      const testUserId = profiles[0].id;
      console.log(`   Testing get_trial_status for user: ${profiles[0].full_name}`);
      
      const { data: trialStatus, error: trialError } = await supabase
        .rpc('get_trial_status', { user_id: testUserId });
      
      if (trialError) {
        console.log(`   ⚠️  get_trial_status function not available: ${trialError.message}`);
      } else {
        console.log(`   ✅ Trial status:`, trialStatus);
      }
    }

    // 3. Check for missing trial data
    console.log('3. Checking for missing trial data...');
    const { data: missingTrial, error: missingError } = await supabase
      .from('profiles')
      .select('id, email, full_name, trial_expires_at')
      .is('trial_expires_at', null);

    if (missingError) {
      console.error('❌ Error checking missing trial data:', missingError);
    } else {
      console.log(`   Found ${missingTrial.length} profiles without trial data`);
      if (missingTrial.length > 0) {
        console.log('   Profiles needing trial data:');
        missingTrial.slice(0, 3).forEach(profile => {
          console.log(`     - ${profile.full_name} (${profile.email})`);
        });
        if (missingTrial.length > 3) {
          console.log(`     ... and ${missingTrial.length - 3} more`);
        }
      }
    }

    // 4. Check verification status
    console.log('4. Checking verification status...');
    const { data: verifications, error: verError } = await supabase
      .from('student_verifications')
      .select('user_id, status, verified')
      .limit(5);

    if (verError) {
      console.log(`   ⚠️  student_verifications table not available: ${verError.message}`);
    } else {
      console.log(`   ✅ Found ${verifications.length} verification records`);
      verifications.forEach(ver => {
        console.log(`     - User ${ver.user_id}: ${ver.status} (${ver.verified ? 'Verified' : 'Not Verified'})`);
      });
    }

    // 5. Summary
    console.log('\n📊 Trial System Summary:');
    console.log(`   - Total profiles checked: ${profiles.length}`);
    console.log(`   - Profiles with trial data: ${profiles.filter(p => p.trial_expires_at).length}`);
    console.log(`   - Profiles without trial data: ${profiles.filter(p => !p.trial_expires_at).length}`);
    console.log(`   - Verified users: ${profiles.filter(p => p.verified).length}`);
    console.log(`   - Active trials: ${profiles.filter(p => {
      if (!p.trial_expires_at || p.verified) return false;
      const trialExpires = new Date(p.trial_expires_at);
      return trialExpires > new Date();
    }).length}`);

  } catch (error) {
    console.error('❌ Error testing trial system:', error);
  }
}

// Run the test
testTrialSystem();
