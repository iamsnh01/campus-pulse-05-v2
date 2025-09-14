// Test script to verify enum values
const validEnumValues = ['single', 'taken', 'complicated', 'prefer_not_to_say'];

console.log('✅ Valid enum values:', validEnumValues);

// Test some values
const testValues = [
  'single',
  'taken', 
  'complicated',
  'prefer_not_to_say',
  'married',           // ❌ Invalid
  'in_relationship',   // ❌ Invalid
  'not_specified'      // ❌ Invalid
];

testValues.forEach(value => {
  const isValid = validEnumValues.includes(value);
  console.log(`${isValid ? '✅' : '❌'} "${value}" is ${isValid ? 'valid' : 'invalid'}`);
});

console.log('\n🎯 Frontend should only send these values:', validEnumValues);
