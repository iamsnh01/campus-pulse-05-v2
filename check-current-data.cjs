const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkCurrentData() {
  console.log('🔍 Checking current relationship status data in database...\n');
  
  try {
    // Check all profiles with relationship_status
    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('id, full_name, username, relationship_status, updated_at')
      .not('relationship_status', 'is', null)
      .order('updated_at', { ascending: false });
    
    if (error) {
      console.error('❌ Error fetching profiles:', error);
      return;
    }
    
    console.log(`📊 Found ${profiles.length} profiles with relationship status:`);
    profiles.forEach(profile => {
      console.log(`  - ${profile.full_name} (@${profile.username}): "${profile.relationship_status}" (updated: ${profile.updated_at})`);
    });
    
    // Check for any invalid values
    const validValues = ['single', 'taken', 'complicated', 'prefer_not_to_say'];
    const invalidProfiles = profiles.filter(p => !validValues.includes(p.relationship_status));
    
    if (invalidProfiles.length > 0) {
      console.log('\n❌ INVALID VALUES FOUND:');
      invalidProfiles.forEach(profile => {
        console.log(`  - ${profile.full_name}: "${profile.relationship_status}" (should be one of: ${validValues.join(', ')})`);
      });
    } else {
      console.log('\n✅ All relationship status values are valid!');
    }
    
    // Check enum definition
    console.log('\n🔍 Checking enum definition...');
    try {
      const { data: enumData, error: enumError } = await supabase
        .rpc('get_enum_values', { enum_name: 'relationship_status_type' });
      
      if (enumError) {
        console.log('Could not get enum values via RPC, trying alternative...');
        
        // Try to insert a test value to see what enum values are accepted
        console.log('Testing enum values by attempting inserts...');
        const testValues = ['single', 'taken', 'complicated', 'prefer_not_to_say', 'in_relationship', 'in_a_relationship'];
        
        for (const testValue of testValues) {
          try {
            const { data, error } = await supabase
              .from('profiles')
              .insert({
                id: '00000000-0000-0000-0000-000000000000',
                full_name: 'Test User',
                username: 'test_user_' + Date.now(),
                email: 'test_' + Date.now() + '@test.com',
                profile_pic_url: 'https://example.com/avatar.jpg',
                gender: 'male',
                college_name: 'Test College',
                department: 'Test Department',
                year_of_study: 1,
                relationship_status: testValue
              })
              .select();
            
            if (error) {
              if (error.message.includes('invalid input value for enum')) {
                console.log(`  ❌ "${testValue}": Rejected (not in enum)`);
              } else if (error.message.includes('duplicate key') || error.message.includes('row-level security')) {
                console.log(`  ✅ "${testValue}": Accepted (in enum)`);
              } else {
                console.log(`  ❓ "${testValue}": ${error.message}`);
              }
            } else {
              console.log(`  ✅ "${testValue}": Accepted (in enum)`);
            }
          } catch (err) {
            console.log(`  ❌ "${testValue}": Error - ${err.message}`);
          }
        }
      } else {
        console.log('Enum values:', enumData);
      }
    } catch (err) {
      console.log('Error checking enum:', err.message);
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

checkCurrentData();
