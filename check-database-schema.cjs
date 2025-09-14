const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkDatabaseSchema() {
  console.log('🔍 Checking database schema...\n');
  
  try {
    // Check the profiles table structure
    const { data: tableInfo, error: tableError } = await supabase
      .rpc('get_table_info', { table_name: 'profiles' });
    
    if (tableError) {
      console.log('Could not get table info via RPC, trying alternative approach...\n');
      
      // Try to get column information by looking at the data
      const { data: sampleProfile, error: sampleError } = await supabase
        .from('profiles')
        .select('*')
        .limit(1)
        .single();
      
      if (sampleError) {
        console.error('❌ Error fetching sample profile:', sampleError);
        return;
      }
      
      console.log('📊 Profiles table columns:');
      Object.keys(sampleProfile).forEach(key => {
        const value = sampleProfile[key];
        const type = typeof value;
        console.log(`  - ${key}: ${type} (${value !== null ? value : 'null'})`);
      });
      
      console.log('\n🔍 Checking relationship_status column specifically...');
      
      // Check if relationship_status has any constraints
      const { data: constraints, error: constraintsError } = await supabase
        .from('information_schema.table_constraints')
        .select('*')
        .eq('table_name', 'profiles')
        .eq('table_schema', 'public');
      
      if (constraintsError) {
        console.log('Could not fetch constraints info');
      } else {
        console.log('📋 Table constraints:');
        constraints.forEach(constraint => {
          console.log(`  - ${constraint.constraint_name}: ${constraint.constraint_type}`);
        });
      }
      
    } else {
      console.log('📊 Table info:', tableInfo);
    }
    
    // Check current enum values
    console.log('\n🔍 Checking current enum values...');
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('relationship_status')
      .not('relationship_status', 'is', null)
      .limit(20);
    
    if (profilesError) {
      console.error('❌ Error fetching profiles:', profilesError);
      return;
    }
    
    const uniqueValues = [...new Set(profiles.map(p => p.relationship_status))];
    console.log('📊 Current relationship_status values in database:', uniqueValues);
    
    // Try to insert a test value to see what happens
    console.log('\n🧪 Testing enum enforcement...');
    const testValues = ['single', 'taken', 'complicated', 'prefer_not_to_say', 'in_relationship', 'invalid_test'];
    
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
            console.log(`  ✅ "${testValue}": Correctly rejected (enum constraint working)`);
          } else if (error.message.includes('duplicate key value')) {
            console.log(`  ✅ "${testValue}": Enum constraint passed (duplicate key error expected)`);
          } else {
            console.log(`  ❓ "${testValue}": ${error.message}`);
          }
        } else {
          console.log(`  ❌ "${testValue}": Unexpectedly accepted (enum constraint not working)`);
        }
      } catch (err) {
        console.log(`  ❌ "${testValue}": Error - ${err.message}`);
      }
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

checkDatabaseSchema();
