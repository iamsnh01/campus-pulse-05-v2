#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testUserDataFix() {
  console.log('🧪 Testing User Data Fix...\n');

  try {
    // First, get a sample post ID
    console.log('📋 Getting sample post...');
    const { data: posts, error: postsError } = await supabase
      .from('posts')
      .select('id')
      .limit(1);

    if (postsError || !posts || posts.length === 0) {
      console.log('❌ No posts found to test with');
      return;
    }

    const postId = posts[0].id;
    console.log(`✅ Found post: ${postId}`);

    // Test the get_threaded_comments function
    console.log('\n🔍 Testing get_threaded_comments function...');
    const { data: threadedData, error: threadedError } = await supabase
      .rpc('get_threaded_comments', { post_uuid: postId });

    if (threadedError) {
      console.error('❌ Function error:', threadedError.message);
      return;
    }

    if (!threadedData || threadedData.length === 0) {
      console.log('⚠️  No comments found for this post');
      return;
    }

    console.log(`✅ Function working, found ${threadedData.length} comments`);
    
    // Show the structure of returned data
    console.log('\n📊 Sample comment data structure:');
    const sampleComment = threadedData[0];
    Object.keys(sampleComment).forEach(key => {
      console.log(`   • ${key}: ${sampleComment[key]} (${typeof sampleComment[key]})`);
    });

    // Check user data specifically
    console.log('\n👤 User Data Check:');
    console.log(`   • user_username: ${sampleComment.user_username || 'NULL'}`);
    console.log(`   • user_full_name: ${sampleComment.user_full_name || 'NULL'}`);
    console.log(`   • user_avatar_url: ${sampleComment.user_avatar_url || 'NULL'}`);
    console.log(`   • user_verified: ${sampleComment.user_verified || 'NULL'}`);

    // Check if we have any comments with user data
    const commentsWithUserData = threadedData.filter(comment => 
      comment.user_username && comment.user_username !== 'Anonymous'
    );

    console.log(`\n📈 Comments with real user data: ${commentsWithUserData.length}/${threadedData.length}`);

    if (commentsWithUserData.length > 0) {
      console.log('✅ User data fix appears to be working!');
      console.log('Sample real user data:');
      const realUserComment = commentsWithUserData[0];
      console.log(`   • Username: ${realUserComment.user_username}`);
      console.log(`   • Full Name: ${realUserComment.user_full_name}`);
    } else {
      console.log('⚠️  All comments still showing Anonymous - may need to check profiles table');
      
      // Check if profiles table has data
      console.log('\n🔍 Checking profiles table...');
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, username, full_name')
        .limit(3);

      if (profilesError) {
        console.error('❌ Error checking profiles:', profilesError.message);
      } else if (profiles && profiles.length > 0) {
        console.log('✅ Profiles table has data:');
        profiles.forEach(profile => {
          console.log(`   • ${profile.id}: ${profile.username || 'no username'} - ${profile.full_name || 'no name'}`);
        });
      } else {
        console.log('❌ Profiles table is empty or has no data');
      }
    }

    console.log('\n💡 Next Steps:');
    console.log('   1. Refresh your browser');
    console.log('   2. Try posting a comment');
    console.log('   3. Check if real usernames appear instead of "Anonymous"');

  } catch (error) {
    console.error('❌ Error during test:', error);
  }
}

// Run the test
testUserDataFix();
