const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function checkStoragePolicies() {
  try {
    console.log('Checking storage.objects RLS policies...');
    
    // Query to get all policies on storage.objects
    const { data, error } = await supabase
      .from('information_schema.policies')
      .select('*')
      .eq('table_name', 'objects')
      .eq('table_schema', 'storage');
    
    if (error) {
      console.error('Error querying policies:', error);
      return;
    }
    
    console.log('Current storage policies:');
    data.forEach(policy => {
      console.log(`- ${policy.policy_name}: ${policy.definition}`);
    });
    
    // Also check if there are any policies specifically for club-assets
    console.log('\nChecking for club-assets specific policies...');
    const clubAssetsPolicies = data.filter(policy => 
      policy.definition && policy.definition.includes('club-assets')
    );
    
    if (clubAssetsPolicies.length > 0) {
      console.log('club-assets specific policies found:');
      clubAssetsPolicies.forEach(policy => {
        console.log(`- ${policy.policy_name}: ${policy.definition}`);
      });
    } else {
      console.log('No club-assets specific policies found');
    }
    
  } catch (error) {
    console.error('Unexpected error:', error);
  }
}

checkStoragePolicies();
