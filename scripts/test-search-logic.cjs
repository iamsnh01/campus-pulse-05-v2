#!/usr/bin/env node

console.log('🧪 Testing Search Logic Step by Step...\n');

// Simulate the search logic from the frontend
function testSearchLogic() {
  console.log('📋 Simulating the search logic from Discover.tsx\n');
  
  // Mock data - simulate the matches array
  const matches = [
    {
      profile: {
        full_name: 'Shaik Muhammed Muzakir',
        username: 'specofix',
        bio: 'Interests: gaming',
        skills: ['JavaScript', 'React'],
        interests: ['gaming', 'coding']
      }
    },
    {
      profile: {
        full_name: 'Karthik palepu',
        username: 'Karthik',
        bio: 'CSE student',
        skills: ['Python', 'Java'],
        interests: ['sports', 'music']
      }
    },
    {
      profile: {
        full_name: 'Mohd. Furqan Khan',
        username: 'Furqan_1434',
        bio: 'Computer Science student',
        skills: ['C++', 'Data Structures'],
        interests: ['reading', 'travel']
      }
    },
    {
      profile: {
        full_name: 'Syed Azeem sadiq',
        username: 'syedazeemsadiq2006',
        bio: 'Student at MCET',
        skills: ['Web Development'],
        interests: ['technology']
      }
    }
  ];
  
  const searchQuery = 'azeem';
  console.log(`🔍 Testing search for: "${searchQuery}"`);
  console.log(`📊 Starting with ${matches.length} matches\n`);
  
  // Apply the same filtering logic as the frontend
  const filteredMatches = matches.filter(match => {
    if (!match.profile) return false;
    
    const profile = match.profile;
    
    // Text search filter
    if (searchQuery && searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      console.log(`🔍 Searching for "${query}" in profile: ${profile.full_name}`);
      
      const matchesText = 
        profile.full_name?.toLowerCase().includes(query) ||
        profile.username?.toLowerCase().includes(query) ||
        profile.bio?.toLowerCase().includes(query) ||
        profile.skills?.some(skill => skill.toLowerCase().includes(query)) ||
        profile.interests?.some(interest => interest.toLowerCase().includes(query));
      
      if (!matchesText) {
        console.log(`❌ Profile "${profile.full_name}" did not match search query "${query}"`);
        return false;
      } else {
        console.log(`✅ Profile "${profile.full_name}" matched search query "${query}"`);
      }
    }
    
    return true;
  });
  
  console.log(`\n🔍 After filtering: ${filteredMatches.length} matches remain`);
  
  if (filteredMatches.length > 0) {
    console.log('\n✅ Matching profiles:');
    filteredMatches.forEach((match, index) => {
      console.log(`   ${index + 1}. ${match.profile.full_name} (@${match.profile.username})`);
    });
  } else {
    console.log('\n❌ No profiles matched the search query');
  }
  
  // Test the display logic
  console.log('\n🔍 Testing display logic:');
  const hasSearchQuery = searchQuery && searchQuery.trim();
  const displayMatches = hasSearchQuery 
    ? filteredMatches  // Always show filtered results when searching
    : (filteredMatches.length > 0 ? filteredMatches : matches);
  
  console.log(`   • Has search query: ${hasSearchQuery}`);
  console.log(`   • Filtered matches: ${filteredMatches.length}`);
  console.log(`   • Total matches: ${matches.length}`);
  console.log(`   • Final display matches: ${displayMatches.length}`);
  
  return {
    totalMatches: matches.length,
    filteredMatches: filteredMatches.length,
    displayMatches: displayMatches.length,
    hasSearchQuery: hasSearchQuery
  };
}

// Test different search queries
const testQueries = ['azeem', 'shaik', 'karthik', 'nonexistent'];

console.log('🧪 Testing Multiple Search Queries:\n');

testQueries.forEach(query => {
  console.log(`\n${'='.repeat(50)}`);
  console.log(`🔍 Testing: "${query}"`);
  console.log(`${'='.repeat(50)}`);
  
  const result = testSearchLogic();
  
  console.log(`\n📊 Results for "${query}":`);
  console.log(`   • Total: ${result.totalMatches}`);
  console.log(`   • Filtered: ${result.filteredMatches}`);
  console.log(`   • Display: ${result.displayMatches}`);
  console.log(`   • Search active: ${result.hasSearchQuery}`);
});

console.log('\n💡 Expected Behavior:');
console.log('   • "azeem" should find 1 match (Syed Azeem sadiq)');
console.log('   • "shaik" should find 1 match (Shaik Muhammed Muzakir)');
console.log('   • "karthik" should find 1 match (Karthik palepu)');
console.log('   • "nonexistent" should find 0 matches');
console.log('   • When searching, display matches should equal filtered matches');
