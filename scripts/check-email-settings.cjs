const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function checkEmailSettings() {
  console.log('🔍 Checking Email Confirmation Settings...\n');
  
  try {
    // Test signup with email confirmation
    console.log('1. Testing signup flow...');
    const testEmail = `test_${Date.now()}@example.com`;
    
    const { data: signupData, error: signupError } = await supabase.auth.admin.createUser({
      email: testEmail,
      password: 'TestPassword123!',
      email_confirm: false, // Create without confirmation for testing
      user_metadata: {
        full_name: 'Test User',
        college: 'Test College'
      }
    });
    
    if (signupError) {
      console.log('❌ Signup test failed:', signupError.message);
    } else {
      console.log('✅ Test user created:', signupData.user?.email);
      console.log('   Email confirmed:', signupData.user?.email_confirmed_at ? 'Yes' : 'No');
      
      // Try to send confirmation email
      console.log('\n2. Testing email resend...');
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email: testEmail
      });
      
      if (resendError) {
        console.log('❌ Email resend failed:', resendError.message);
        console.log('   This usually means email confirmations are disabled or SMTP is not configured');
      } else {
        console.log('✅ Confirmation email sent successfully');
      }
      
      // Clean up test user
      if (signupData.user?.id) {
        await supabase.auth.admin.deleteUser(signupData.user.id);
        console.log('   Test user cleaned up');
      }
    }
    
    console.log('\n3. Email Configuration Status:');
    console.log('   🔧 Email confirmations need to be enabled in Supabase Dashboard');
    console.log('   📧 SMTP configuration needs to be set up');
    console.log('   🔗 Go to: https://supabase.com/dashboard/project/lldlumlmvfpalcliubvr/auth/providers');
    console.log('   🔗 Email settings: https://supabase.com/dashboard/project/lldlumlmvfpalcliubvr/auth/templates');
    
    console.log('\n4. Quick Fix Options:');
    console.log('   Option A: Disable email confirmations (for testing)');
    console.log('   - Go to Authentication > Settings');
    console.log('   - Turn OFF "Enable email confirmations"');
    console.log('   ');
    console.log('   Option B: Configure SMTP (for production)');
    console.log('   - Go to Project Settings > Auth');
    console.log('   - Enable Custom SMTP');
    console.log('   - Add your SMTP credentials');
    
  } catch (error) {
    console.error('❌ Error checking email settings:', error);
  }
}

checkEmailSettings();