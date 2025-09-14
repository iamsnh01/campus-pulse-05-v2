const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  console.log('Please check your .env file for VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkRelationshipEnum() {
  console.log('🔍 Checking relationship status enum values...\n');
  
  try {
    // Check the current enum values by looking at the profiles table
    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('id, full_name, relationship_status')
      .not('relationship_status', 'is', null)
      .limit(10);
    
    if (error) {
      console.error('❌ Error fetching profiles:', error);
      return;
    }
    
    console.log('📊 Current relationship status values in profiles table:');
    profiles.forEach(profile => {
      console.log(`  - ${profile.full_name}: "${profile.relationship_status}" (type: ${typeof profile.relationship_status})`);
    });
    
    // Try to get unique values
    const uniqueValues = [...new Set(profiles.map(p => p.relationship_status))];
    console.log('\n🔍 Unique relationship status values:', uniqueValues);
    
    // Check if there are any invalid values
    const validValues = ['single', 'taken', 'complicated', 'prefer_not_to_say'];
    const invalidValues = uniqueValues.filter(val => !validValues.includes(val));
    
    if (invalidValues.length > 0) {
      console.log('\n❌ INVALID VALUES FOUND:', invalidValues);
      console.log('✅ Valid values should be:', validValues);
    } else {
      console.log('\n✅ All relationship status values are valid!');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

checkRelationshipEnum();
