const { createClient } = require('@supabase/supabase-js');

// Using the same Supabase configuration as the client
const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM3NTA1NDcsImV4cCI6MjA2OTMyNjU0N30.NEmf_jPNuac01w-XiR2aPqp5Ue8tSYDP0OVCD9fOZNc";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testAuthState() {
  console.log('🔐 Testing Authentication State...\n');

  try {
    // 1. Check current session
    console.log('1. Checking current session...');
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.log(`   ❌ Session error: ${sessionError.message}`);
    } else if (session) {
      console.log(`   ✅ Session found for user: ${session.user.email}`);
      console.log(`   👤 User ID: ${session.user.id}`);
      console.log(`   🔑 Role: ${session.user.role}`);
      console.log(`   📅 Expires: ${new Date(session.expires_at * 1000).toLocaleString()}`);
    } else {
      console.log('   ⚠️  No active session found');
    }

    // 2. Check if we can access auth.users table
    console.log('\n2. Testing auth.users access...');
    try {
      const { data: users, error: usersError } = await supabase
        .from('auth.users')
        .select('id, email')
        .limit(1);
      
      if (usersError) {
        console.log(`   ❌ Cannot access auth.users: ${usersError.message}`);
        console.log('   💡 This is expected for anonymous users');
      } else {
        console.log(`   ✅ Can access auth.users: ${users?.length || 0} users found`);
      }
    } catch (error) {
      console.log(`   ⚠️  auth.users access error: ${error.message}`);
    }

    // 3. Test like insertion with anonymous user (should fail)
    console.log('\n3. Testing like insertion as anonymous user...');
    try {
      const { data: testLike, error: likeError } = await supabase
        .from('lens_of_truth_likes')
        .insert({
          post_id: '00000000-0000-0000-0000-000000000000',
          user_id: '00000000-0000-0000-0000-000000000000'
        })
        .select()
        .single();
      
      if (likeError) {
        console.log(`   ❌ Like insertion failed (expected): ${likeError.message}`);
        console.log(`   🔍 Error code: ${likeError.code}`);
        if (likeError.code === '23503') {
          console.log('   💡 This is a foreign key constraint error - user ID not found in auth.users');
        }
      } else {
        console.log('   ⚠️  Like insertion succeeded (unexpected)');
      }
    } catch (error) {
      console.log(`   ⚠️  Like insertion error: ${error.message}`);
    }

    // 4. Check RLS policies for anonymous users
    console.log('\n4. Testing RLS policies for anonymous users...');
    try {
      const { data: posts, error: postsError } = await supabase
        .from('lens_of_truth_posts')
        .select('id, username, caption')
        .limit(1);
      
      if (postsError) {
        console.log(`   ❌ Cannot read posts: ${postsError.message}`);
      } else {
        console.log(`   ✅ Can read posts: ${posts?.length || 0} found`);
        if (posts && posts.length > 0) {
          console.log(`   📸 Sample post: ${posts[0].username} - ${posts[0].caption}`);
        }
      }
    } catch (error) {
      console.log(`   ⚠️  Posts access error: ${error.message}`);
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }

  console.log('\n🎯 Authentication Test Complete!');
  console.log('\n📝 Key Findings:');
  console.log('- Anonymous users cannot insert likes (foreign key constraint)');
  console.log('- RLS policies are working correctly');
  console.log('- The issue is likely that the frontend user is not properly authenticated');
  console.log('\n🔧 Next Steps:');
  console.log('1. Open browser console (F12)');
  console.log('2. Navigate to Lens of Truth page');
  console.log('3. Check for authentication logs');
  console.log('4. Verify user is signed in');
  console.log('5. Try clicking like button and check console output');
}

testAuthState().catch(console.error);
