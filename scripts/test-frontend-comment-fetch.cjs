#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testFrontendCommentFetch() {
  console.log('🧪 Testing Frontend Comment Fetch Logic...\n');

  try {
    // Use the specific post ID that has comments
    const postId = '79638262-303b-4db6-95ba-df658a8bb4dc';
    console.log(`✅ Using post with comments: ${postId}`);

    // Simulate the frontend fetchComments function
    console.log('\n🔍 Simulating frontend fetchComments...');
    
    // First, get the threaded comments using the database function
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
    
    // Show raw data structure
    console.log('\n📊 Raw threaded data sample:');
    const sampleComment = threadedData[0];
    Object.keys(sampleComment).forEach(key => {
      console.log(`   • ${key}: ${sampleComment[key]} (${typeof sampleComment[key]})`);
    });

    // Simulate the frontend transformation logic
    console.log('\n🔄 Simulating frontend data transformation...');
    
    const buildCommentTree = (comments, parentId = null) => {
      return comments
        .filter(comment => comment.parent_id === parentId)
        .map(comment => ({
          ...comment,
          user: {
            id: comment.user_id,
            username: comment.user_username || 'Anonymous',
            full_name: comment.user_full_name || 'Anonymous User',
            avatar_url: comment.user_avatar_url || '',
            verified: comment.user_verified || false
          },
          user_reactions: [], // Simplified for test
          replies: buildCommentTree(comments, comment.id)
        }));
    };

    const nestedComments = buildCommentTree(threadedData);

    console.log('\n📊 Transformed comment structure:');
    if (nestedComments.length > 0) {
      const transformedComment = nestedComments[0];
      console.log('   Comment object keys:', Object.keys(transformedComment));
      console.log('   User object keys:', Object.keys(transformedComment.user));
      console.log('   User data:');
      console.log(`     • id: ${transformedComment.user.id}`);
      console.log(`     • username: ${transformedComment.user.username}`);
      console.log(`     • full_name: ${transformedComment.user.full_name}`);
      console.log(`     • avatar_url: ${transformedComment.user.avatar_url}`);
      console.log(`     • verified: ${transformedComment.user.verified}`);
    }

    // Check if transformation worked correctly
    const commentsWithRealUsers = nestedComments.filter(comment => 
      comment.user.username !== 'Anonymous'
    );

    console.log(`\n📈 Transformation Results:`);
    console.log(`   • Total comments: ${nestedComments.length}`);
    console.log(`   • Comments with real usernames: ${commentsWithRealUsers.length}`);
    console.log(`   • Comments showing Anonymous: ${nestedComments.length - commentsWithRealUsers.length}`);

    if (commentsWithRealUsers.length > 0) {
      console.log('\n✅ Transformation successful! Real usernames found:');
      commentsWithRealUsers.forEach((comment, index) => {
        console.log(`   ${index + 1}. ${comment.user.username} (${comment.user.full_name})`);
      });
    } else {
      console.log('\n❌ All comments still showing Anonymous after transformation');
    }

    console.log('\n💡 Frontend should now display real usernames!');
    console.log('   • Refresh your browser');
    console.log('   • Check browser console for debug logs');
    console.log('   • Look for the 🔍 and 🎯 debug messages');

  } catch (error) {
    console.error('❌ Error during test:', error);
  }
}

// Run the test
testFrontendCommentFetch();
