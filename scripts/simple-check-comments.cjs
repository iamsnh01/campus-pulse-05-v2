#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function simpleCheckComments() {
  console.log('🔍 Simple Comments Structure Check...\n');

  try {
    // Try to fetch comments with new columns
    console.log('📋 Testing comments table structure...');
    const { data: comments, error: commentsError } = await supabase
      .from('comments')
      .select('*')
      .limit(1);

    if (commentsError) {
      console.error('❌ Error fetching comments:', commentsError.message);
    } else if (comments && comments.length > 0) {
      const comment = comments[0];
      console.log('✅ Comments table accessible');
      console.log('📊 Available columns:');
      Object.keys(comment).forEach(key => {
        console.log(`   • ${key}: ${comment[key]} (${typeof comment[key]})`);
      });

      // Check for new columns
      const hasParentId = 'parent_id' in comment;
      const hasDepth = 'depth' in comment;
      const hasLikesCount = 'likes_count' in comment;
      const hasReactionsCount = 'reactions_count' in comment;

      console.log('\n🔍 New Column Check:');
      console.log(`   • parent_id: ${hasParentId ? '✅' : '❌'}`);
      console.log(`   • depth: ${hasDepth ? '✅' : '❌'}`);
      console.log(`   • likes_count: ${hasLikesCount ? '✅' : '❌'}`);
      console.log(`   • reactions_count: ${hasReactionsCount ? '✅' : '❌'}`);
    }

    // Check if comment_reactions table exists
    console.log('\n🔍 Testing comment_reactions table...');
    const { data: reactions, error: reactionsError } = await supabase
      .from('comment_reactions')
      .select('*')
      .limit(1);

    if (reactionsError) {
      console.error('❌ comment_reactions table error:', reactionsError.message);
    } else {
      console.log('✅ comment_reactions table accessible');
      if (reactions && reactions.length > 0) {
        console.log('📊 Sample reaction structure:');
        Object.keys(reactions[0]).forEach(key => {
          console.log(`   • ${key}: ${reactions[0][key]} (${typeof reactions[0][key]})`);
        });
      }
    }

    // Test the get_threaded_comments function
    console.log('\n🔍 Testing get_threaded_comments function...');
    try {
      const { data: threadedData, error: threadedError } = await supabase
        .rpc('get_threaded_comments', { post_uuid: '00000000-0000-0000-0000-000000000000' });

      if (threadedError) {
        console.log('⚠️  get_threaded_comments function exists but may have issues:', threadedError.message);
      } else {
        console.log('✅ get_threaded_comments function working');
      }
    } catch (funcError) {
      console.log('❌ get_threaded_comments function not found or not working');
    }

    // Test the get_user_comment_reactions function
    console.log('\n🔍 Testing get_user_comment_reactions function...');
    try {
      const { data: userReactionsData, error: userReactionsError } = await supabase
        .rpc('get_user_comment_reactions', { 
          user_uuid: '00000000-0000-0000-0000-000000000000', 
          post_uuid: '00000000-0000-0000-0000-000000000000' 
        });

      if (userReactionsError) {
        console.log('⚠️  get_user_comment_reactions function exists but may have issues:', userReactionsError.message);
      } else {
        console.log('✅ get_user_comment_reactions function working');
      }
    } catch (funcError) {
      console.log('❌ get_user_comment_reactions function not found or not working');
    }

    // Try to insert a test comment with new fields
    console.log('\n🔍 Testing comment insertion with new fields...');
    try {
      const testComment = {
        content: 'Test comment for structure verification',
        post_id: '00000000-0000-0000-0000-000000000000',
        user_id: '00000000-0000-0000-0000-000000000000',
        parent_id: null,
        depth: 0,
        likes_count: 0,
        dislikes_count: 0,
        reactions_count: 0,
        replies_count: 0,
        is_edited: false
      };

      const { error: insertError } = await supabase
        .from('comments')
        .insert(testComment);

      if (insertError) {
        console.log('⚠️  Comment insertion test:', insertError.message);
      } else {
        console.log('✅ Comment insertion with new fields working');
      }
    } catch (insertError) {
      console.log('❌ Comment insertion test failed:', insertError.message);
    }

    console.log('\n📊 Summary:');
    console.log('   If you see ✅ marks above, the migration was successful!');
    console.log('   If you see ❌ marks, there may be issues with the migration.');
    console.log('\n💡 Next Steps:');
    console.log('   1. Try posting a comment in your app');
    console.log('   2. Try replying to a comment');
    console.log('   3. Try adding reactions to comments');

  } catch (error) {
    console.error('❌ Error during check:', error);
  }
}

// Run the check
simpleCheckComments();
