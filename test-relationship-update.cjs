const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testRelationshipStatusUpdate() {
  console.log('🧪 Testing relationship status updates...\n');
  
  // Test with valid enum values
  const validValues = ['single', 'taken', 'complicated', 'prefer_not_to_say'];
  
  for (const testValue of validValues) {
    console.log(`Testing value: "${testValue}"`);
    
    try {
      // Try to update a test profile (you'll need to replace this with a real user ID)
      const { data, error } = await supabase
        .from('profiles')
        .update({
          relationship_status: testValue,
          updated_at: new Date().toISOString(),
        })
        .eq('id', '00000000-0000-0000-0000-000000000000') // This will fail, but we can see the enum validation
        .select();
      
      if (error) {
        if (error.message.includes('invalid input value for enum')) {
          console.log(`  ❌ FAILED: "${testValue}" is not a valid enum value`);
          console.log(`     Error: ${error.message}`);
        } else if (error.message.includes('Key (id)=(00000000-0000-0000-0000-0000-000000000000) is not present')) {
          console.log(`  ✅ PASSED: "${testValue}" is a valid enum value (foreign key constraint failed as expected)`);
        } else {
          console.log(`  ❓ UNKNOWN: "${testValue}" - ${error.message}`);
        }
      } else {
        console.log(`  ✅ PASSED: "${testValue}" updated successfully`);
      }
    } catch (err) {
      console.log(`  ❌ ERROR: "${testValue}" - ${err.message}`);
    }
    
    console.log('');
  }
  
  // Test with invalid values
  console.log('Testing invalid values...\n');
  const invalidValues = ['in_relationship', 'in_a_relationship', 'married', 'invalid_value'];
  
  for (const testValue of invalidValues) {
    console.log(`Testing invalid value: "${testValue}"`);
    
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          relationship_status: testValue,
          updated_at: new Date().toISOString(),
        })
        .eq('id', '00000000-0000-0000-0000-000000000000')
        .select();
      
      if (error) {
        if (error.message.includes('invalid input value for enum')) {
          console.log(`  ✅ PASSED: "${testValue}" correctly rejected as invalid enum value`);
        } else {
          console.log(`  ❓ UNKNOWN: "${testValue}" - ${error.message}`);
        }
      } else {
        console.log(`  ❌ FAILED: "${testValue}" was unexpectedly accepted`);
      }
    } catch (err) {
      console.log(`  ❌ ERROR: "${testValue}" - ${err.message}`);
    }
    
    console.log('');
  }
  
  console.log('🎯 Test Summary:');
  console.log('✅ Valid values should be accepted (foreign key constraint will fail, but enum validation should pass)');
  console.log('❌ Invalid values should be rejected with "invalid input value for enum" error');
}

testRelationshipStatusUpdate();
