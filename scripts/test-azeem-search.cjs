#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testAzeemSearch() {
  console.log('🔍 Testing "azeem" Search Specifically...\n');

  try {
    // Get all users to test search
    console.log('📋 Fetching all users for "azeem" search testing...');
    const { data: allUsers, error: fetchError } = await supabase
      .from('profiles')
      .select('id, full_name, username, bio, university, major, batch')
      .limit(50); // Get more users to find azeem

    if (fetchError) {
      console.error('❌ Error fetching users:', fetchError.message);
      return;
    }

    console.log(`✅ Found ${allUsers.length} users for testing`);

    // Test "azeem" search specifically
    const searchQuery = 'azeem';
    console.log(`\n🎯 Searching for: "${searchQuery}"`);
    
    // Simulate the exact search logic from the frontend
    const filtered = allUsers.filter(user => {
      const fullName = (user.full_name || '').toLowerCase();
      const username = (user.username || '').toLowerCase();
      const bio = (user.bio || '').toLowerCase();
      
      const query = searchQuery.toLowerCase();
      
      return fullName.includes(query) || 
             username.includes(query) || 
             bio.includes(query);
    });

    console.log(`   • Results: ${filtered.length} users`);
    
    if (filtered.length > 0) {
      console.log(`   • Found users with "azeem":`);
      filtered.forEach((user, index) => {
        console.log(`     ${index + 1}. ${user.full_name || 'No name'} (@${user.username || 'No username'})`);
        console.log(`        - Major: ${user.major || 'No major'}`);
        console.log(`        - University: ${user.university || 'No university'}`);
        
        // Show where the match was found
        const fullName = (user.full_name || '').toLowerCase();
        const username = (user.username || '').toLowerCase();
        const bio = (user.bio || '').toLowerCase();
        const query = searchQuery.toLowerCase();
        
        if (fullName.includes(query)) {
          console.log(`        - Match found in: FULL NAME`);
        }
        if (username.includes(query)) {
          console.log(`        - Match found in: USERNAME`);
        }
        if (bio.includes(query)) {
          console.log(`        - Match found in: BIO`);
        }
      });
    } else {
      console.log('   • No users found with "azeem"');
      
      // Let's check if there are any similar names
      console.log('\n🔍 Checking for similar names...');
      const similarNames = allUsers.filter(user => {
        const fullName = (user.full_name || '').toLowerCase();
        const username = (user.username || '').toLowerCase();
        
        return fullName.includes('aze') || 
               fullName.includes('zeem') ||
               username.includes('aze') || 
               username.includes('zeem');
      });
      
      if (similarNames.length > 0) {
        console.log(`   • Found ${similarNames.length} users with similar names:`);
        similarNames.forEach((user, index) => {
          console.log(`     ${index + 1}. ${user.full_name || 'No name'} (@${user.username || 'No username'})`);
        });
      }
    }

    // Test case variations
    console.log('\n🔍 Testing case variations:');
    const caseVariations = ['azeem', 'Azeem', 'AZEEM', 'Azeem', 'azeem'];
    
    caseVariations.forEach(variation => {
      const filtered = allUsers.filter(user => {
        const fullName = (user.full_name || '').toLowerCase();
        const username = (user.username || '').toLowerCase();
        const bio = (user.bio || '').toLowerCase();
        
        const query = variation.toLowerCase();
        
        return fullName.includes(query) || 
               username.includes(query) || 
               bio.includes(query);
      });
      
      console.log(`   • "${variation}": ${filtered.length} results`);
    });

    console.log('\n💡 Possible Issues:');
    console.log('   1. Frontend search query not being passed correctly');
    console.log('   2. Search filter not being applied to the right tab');
    console.log('   3. Browser cache not updated with new code');
    console.log('   4. Search state not being managed properly');

    console.log('\n🚀 Debugging Steps:');
    console.log('   1. Check browser console for errors');
    console.log('   2. Verify search query is being passed to components');
    console.log('   3. Check if search filter is applied to Explore All tab');
    console.log('   4. Hard refresh browser (Ctrl+F5 or Cmd+Shift+R)');

  } catch (error) {
    console.error('❌ Error during test:', error);
  }
}

// Run the test
testAzeemSearch();
