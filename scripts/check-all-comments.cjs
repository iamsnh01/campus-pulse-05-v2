#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkAllComments() {
  console.log('🔍 Checking All Comments in Database...\n');

  try {
    // Check all comments
    console.log('📋 Fetching all comments...');
    const { data: allComments, error: commentsError } = await supabase
      .from('comments')
      .select('*')
      .limit(10);

    if (commentsError) {
      console.error('❌ Error fetching comments:', commentsError.message);
      return;
    }

    if (!allComments || allComments.length === 0) {
      console.log('⚠️  No comments found in database');
      return;
    }

    console.log(`✅ Found ${allComments.length} comments`);
    
    // Show sample comment structure
    console.log('\n📊 Sample comment structure:');
    const sampleComment = allComments[0];
    Object.keys(sampleComment).forEach(key => {
      console.log(`   • ${key}: ${sampleComment[key]} (${typeof sampleComment[key]})`);
    });

    // Check if comments have user_id
    const commentsWithUserId = allComments.filter(comment => comment.user_id);
    console.log(`\n👤 Comments with user_id: ${commentsWithUserId.length}/${allComments.length}`);

    if (commentsWithUserId.length > 0) {
      // Get unique user IDs
      const userIds = [...new Set(commentsWithUserId.map(c => c.user_id))];
      console.log(`\n🆔 Unique user IDs found: ${userIds.length}`);
      console.log('Sample user IDs:', userIds.slice(0, 3));

      // Check profiles for these users
      console.log('\n🔍 Checking profiles for comment users...');
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .in('id', userIds.slice(0, 5)); // Check first 5 users

      if (profilesError) {
        console.error('❌ Error fetching profiles:', profilesError.message);
      } else if (profiles && profiles.length > 0) {
        console.log(`✅ Found ${profiles.length} profiles:`);
        profiles.forEach(profile => {
          console.log(`   • ${profile.id}: ${profile.username || 'no username'} - ${profile.full_name || 'no name'}`);
        });
      } else {
        console.log('❌ No profiles found for comment users');
      }

      // Test the function with a comment that has user_id
      const commentWithUser = commentsWithUserId[0];
      console.log(`\n🧪 Testing function with comment from post: ${commentWithUser.post_id}`);
      
      const { data: threadedData, error: threadedError } = await supabase
        .rpc('get_threaded_comments', { post_uuid: commentWithUser.post_id });

      if (threadedError) {
        console.error('❌ Function error:', threadedError.message);
      } else if (threadedData && threadedData.length > 0) {
        console.log(`✅ Function working, found ${threadedData.length} comments`);
        
        // Check user data in returned comments
        console.log('\n👤 User data in returned comments:');
        threadedData.forEach((comment, index) => {
          console.log(`   Comment ${index + 1}:`);
          console.log(`     • user_username: ${comment.user_username || 'NULL'}`);
          console.log(`     • user_full_name: ${comment.user_full_name || 'NULL'}`);
          console.log(`     • user_avatar_url: ${comment.user_avatar_url || 'NULL'}`);
        });
      } else {
        console.log('⚠️  Function returned no data for this post');
      }
    }

    console.log('\n💡 Summary:');
    console.log('   • Check if comments exist in database');
    console.log('   • Check if comments have user_id values');
    console.log('   • Check if profiles table has user data');
    console.log('   • Check if the function is working correctly');

  } catch (error) {
    console.error('❌ Error during check:', error);
  }
}

// Run the check
checkAllComments();
