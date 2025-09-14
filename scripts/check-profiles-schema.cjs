#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkProfilesSchema() {
  console.log('🔍 Checking Profiles Table Schema...\n');

  try {
    // Get a sample profile to see the structure
    console.log('📋 Getting sample profile structure...');
    const { data: sampleProfile, error: sampleError } = await supabase
      .from('profiles')
      .select('*')
      .limit(1);

    if (sampleError) {
      console.error('❌ Error fetching sample profile:', sampleError.message);
      return;
    }

    if (sampleProfile && sampleProfile.length > 0) {
      const profile = sampleProfile[0];
      console.log('✅ Sample profile structure:');
      Object.keys(profile).forEach(key => {
        const value = profile[key];
        const type = typeof value;
        const isNull = value === null;
        const isUndefined = value === undefined;
        console.log(`   • ${key}: ${type}${isNull ? ' (NULL)' : ''}${isUndefined ? ' (UNDEFINED)' : ''} = ${JSON.stringify(value)}`);
      });
    }

    // Try to get table info
    console.log('\n📋 Checking table constraints...');
    const { data: tableInfo, error: tableError } = await supabase
      .rpc('get_table_info', { table_name: 'profiles' });

    if (tableError) {
      console.log('⚠️ Could not get table info via RPC, trying alternative...');
      
      // Try to insert a minimal profile to see what's required
      console.log('\n🧪 Testing minimal profile insertion...');
      const testProfile = {
        id: '00000000-0000-0000-0000-000000000000',
        email: 'test@example.com',
        username: 'testuser',
        full_name: 'Test User',
        profile_pic_url: '',
        college_name: 'Test College',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { error: testError } = await supabase
        .from('profiles')
        .insert(testProfile);

      if (testError) {
        console.log('❌ Test insertion failed:', testError.message);
        console.log('💡 This shows us what fields are required');
      } else {
        console.log('✅ Test insertion succeeded');
        // Clean up test data
        await supabase
          .from('profiles')
          .delete()
          .eq('id', '00000000-0000-0000-0000-000000000000');
      }
    } else {
      console.log('✅ Table info:', tableInfo);
    }

  } catch (error) {
    console.error('❌ Error during check:', error);
  }
}

// Run the check
checkProfilesSchema();
