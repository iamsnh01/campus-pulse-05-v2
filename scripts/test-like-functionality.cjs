const { createClient } = require('@supabase/supabase-js');

// Using the same Supabase configuration as the client
const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function testLikeFunctionality() {
  console.log('🧪 Testing Like Functionality in Lens of Truth...\n');

  try {
    // 1. Check current state
    console.log('1. Current Database State:');
    
    const { data: posts, error: postsError } = await supabase
      .from('lens_of_truth_posts')
      .select('*');
    
    if (postsError) {
      console.error('❌ Error fetching posts:', postsError);
      return;
    }
    
    console.log(`   📸 Posts: ${posts?.length || 0}`);
    if (posts && posts.length > 0) {
      posts.forEach((post, i) => {
        console.log(`      ${i + 1}. ID: ${post.id}, Likes: ${post.likes_count}, User: ${post.username}`);
      });
    }
    
    const { data: likes, error: likesError } = await supabase
      .from('lens_of_truth_likes')
      .select('*');
    
    if (likesError) {
      console.error('❌ Error fetching likes:', likesError);
      return;
    }
    
    console.log(`   ❤️  Likes: ${likes?.length || 0}`);
    if (likes && likes.length > 0) {
      likes.forEach((like, i) => {
        console.log(`      ${i + 1}. Post: ${like.post_id}, User: ${like.user_id}`);
      });
    }

    // 2. Test like insertion
    console.log('\n2. Testing Like Insertion:');
    
    if (posts && posts.length > 0) {
      const testPostId = posts[0].id;
      const testUserId = '00000000-0000-0000-0000-000000000000'; // Dummy UUID
      
      console.log(`   Testing like for post: ${testPostId}`);
      
      const { data: insertLike, error: insertError } = await supabase
        .from('lens_of_truth_likes')
        .insert({
          post_id: testPostId,
          user_id: testUserId
        })
        .select()
        .single();
      
      if (insertError) {
        console.log(`   ❌ Insert failed: ${insertError.message}`);
        console.log(`   Code: ${insertError.code}, Details: ${insertError.details}`);
      } else {
        console.log('   ✅ Like inserted successfully');
        
        // Clean up
        await supabase
          .from('lens_of_truth_likes')
          .delete()
          .eq('id', insertLike.id);
        console.log('   🧹 Test like cleaned up');
      }
    }

    // 3. Test like deletion
    console.log('\n3. Testing Like Deletion:');
    
    if (likes && likes.length > 0) {
      const testLike = likes[0];
      console.log(`   Testing deletion of like: ${testLike.id}`);
      
      const { error: deleteError } = await supabase
        .from('lens_of_truth_likes')
        .delete()
        .eq('id', testLike.id);
      
      if (deleteError) {
        console.log(`   ❌ Delete failed: ${deleteError.message}`);
      } else {
        console.log('   ✅ Like deleted successfully');
        
        // Re-insert to restore state
        await supabase
          .from('lens_of_truth_likes')
          .insert({
            post_id: testLike.post_id,
            user_id: testLike.user_id
          });
        console.log('   🔄 Like restored to maintain database state');
      }
    }

    // 4. Check RLS policies
    console.log('\n4. RLS Policy Check:');
    try {
      const { data: rlsCheck, error: rlsError } = await supabase
        .from('lens_of_truth_likes')
        .select('*')
        .limit(1);
      
      if (rlsError) {
        console.log(`   ⚠️  RLS might be blocking: ${rlsError.message}`);
      } else {
        console.log('   ✅ RLS allows service role access');
      }
    } catch (error) {
      console.log(`   ⚠️  RLS check error: ${error.message}`);
    }

    // 5. Check triggers
    console.log('\n5. Trigger Check:');
    try {
      // Check if likes_count was updated by triggers
      const { data: updatedPosts, error: updateError } = await supabase
        .from('lens_of_truth_posts')
        .select('id, likes_count')
        .eq('id', posts?.[0]?.id || '');
      
      if (updateError) {
        console.log(`   ❌ Error checking updated posts: ${updateError.message}`);
      } else if (updatedPosts && updatedPosts.length > 0) {
        const post = updatedPosts[0];
        const expectedLikes = likes?.filter(l => l.post_id === post.id).length || 0;
        console.log(`   📊 Post ${post.id}: likes_count=${post.likes_count}, actual likes=${expectedLikes}`);
        
        if (post.likes_count !== expectedLikes) {
          console.log('   ⚠️  likes_count mismatch! Triggers might not be working properly.');
        } else {
          console.log('   ✅ likes_count matches actual likes');
        }
      }
    } catch (error) {
      console.log(`   ⚠️  Trigger check error: ${error.message}`);
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }

  console.log('\n🎯 Like Functionality Test Complete!');
  console.log('\n📝 Key Findings:');
  console.log('- Check if RLS policies are blocking operations');
  console.log('- Verify triggers are updating likes_count correctly');
  console.log('- Ensure the frontend is using the correct user ID');
  console.log('- Check browser console for JavaScript errors');
  console.log('- Verify authentication state in the frontend');
}

testLikeFunctionality().catch(console.error);
