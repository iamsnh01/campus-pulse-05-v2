const { createClient } = require('@supabase/supabase-js');

// Load environment variables
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function fixLensRLS() {
  console.log('🔧 Fixing Lens of Truth RLS policies...');
  
  try {
    // First, let's check if RLS is enabled and what policies exist
    console.log('\n🔍 Checking current RLS status...');
    
    // Check if RLS is enabled on tables
    const tables = ['lens_of_truth_posts', 'lens_of_truth_likes', 'lens_of_truth_comments', 'lens_of_truth_chat_messages'];
    
    for (const tableName of tables) {
      try {
        const { data, error } = await supabase
          .from(tableName)
          .select('*')
          .limit(1);
        
        if (error) {
          console.log(`❌ Table ${tableName} has RLS issues: ${error.message}`);
        } else {
          console.log(`✅ Table ${tableName} is accessible`);
        }
      } catch (e) {
        console.log(`❌ Error accessing ${tableName}: ${e.message}`);
      }
    }
    
    // Now let's try to create proper RLS policies
    console.log('\n🔒 Creating/updating RLS policies...');
    
    // Policy for posts - allow public read, authenticated insert/update/delete
    try {
      const { error } = await supabase.rpc('exec_sql', { 
        sql: `
          DROP POLICY IF EXISTS "Users can view all posts" ON public.lens_of_truth_posts;
          CREATE POLICY "Users can view all posts" ON public.lens_of_truth_posts
            FOR SELECT USING (true);
          
          DROP POLICY IF EXISTS "Users can insert their own posts" ON public.lens_of_truth_posts;
          CREATE POLICY "Users can insert their own posts" ON public.lens_of_truth_posts
            FOR INSERT WITH CHECK (auth.uid() = user_id);
          
          DROP POLICY IF EXISTS "Users can update their own posts" ON public.lens_of_truth_posts;
          CREATE POLICY "Users can update their own posts" ON public.lens_of_truth_posts
            FOR UPDATE USING (auth.uid() = user_id);
          
          DROP POLICY IF EXISTS "Users can delete their own posts" ON public.lens_of_truth_posts;
          CREATE POLICY "Users can delete their own posts" ON public.lens_of_truth_posts
            FOR DELETE USING (auth.uid() = user_id);
        `
      });
      
      if (error) {
        console.log(`⚠️ Could not update posts policies via RPC: ${error.message}`);
      } else {
        console.log('✅ Posts RLS policies updated');
      }
    } catch (e) {
      console.log(`⚠️ Error updating posts policies: ${e.message}`);
    }
    
    // Policy for chat messages - allow public read, authenticated insert/update/delete
    try {
      const { error } = await supabase.rpc('exec_sql', { 
        sql: `
          DROP POLICY IF EXISTS "Users can view all chat messages" ON public.lens_of_truth_chat_messages;
          CREATE POLICY "Users can view all chat messages" ON public.lens_of_truth_chat_messages
            FOR SELECT USING (true);
          
          DROP POLICY IF EXISTS "Users can insert their own chat messages" ON public.lens_of_truth_chat_messages;
          CREATE POLICY "Users can insert their own chat messages" ON public.lens_of_truth_chat_messages
            FOR INSERT WITH CHECK (auth.uid() = user_id);
          
          DROP POLICY IF EXISTS "Users can update their own chat messages" ON public.lens_of_truth_chat_messages;
          CREATE POLICY "Users can update their own chat messages" ON public.lens_of_truth_chat_messages
            FOR UPDATE USING (auth.uid() = user_id);
          
          DROP POLICY IF EXISTS "Users can delete their own chat messages" ON public.lens_of_truth_chat_messages;
          CREATE POLICY "Users can delete their own chat messages" ON public.lens_of_truth_chat_messages
            FOR DELETE USING (auth.uid() = user_id);
        `
      });
      
      if (error) {
        console.log(`⚠️ Could not update chat messages policies via RPC: ${error.message}`);
      } else {
        console.log('✅ Chat messages RLS policies updated');
      }
    } catch (e) {
      console.log(`⚠️ Error updating chat messages policies: ${e.message}`);
    }
    
    // Policy for likes - allow public read, authenticated insert/delete
    try {
      const { error } = await supabase.rpc('exec_sql', { 
        sql: `
          DROP POLICY IF EXISTS "Users can view all likes" ON public.lens_of_truth_likes;
          CREATE POLICY "Users can view all likes" ON public.lens_of_truth_likes
            FOR SELECT USING (true);
          
          DROP POLICY IF EXISTS "Users can insert their own likes" ON public.lens_of_truth_likes;
          CREATE POLICY "Users can insert their own likes" ON public.lens_of_truth_likes
            FOR INSERT WITH CHECK (auth.uid() = user_id);
          
          DROP POLICY IF EXISTS "Users can delete their own likes" ON public.lens_of_truth_likes;
          CREATE POLICY "Users can delete their own likes" ON public.lens_of_truth_likes
            FOR DELETE USING (auth.uid() = user_id);
        `
      });
      
      if (error) {
        console.log(`⚠️ Could not update likes policies via RPC: ${error.message}`);
      } else {
        console.log('✅ Likes RLS policies updated');
      }
    } catch (e) {
      console.log(`⚠️ Error updating likes policies: ${e.message}`);
    }
    
    // Policy for comments - allow public read, authenticated insert/update/delete
    try {
      const { error } = await supabase.rpc('exec_sql', { 
        sql: `
          DROP POLICY IF EXISTS "Users can view all comments" ON public.lens_of_truth_comments;
          CREATE POLICY "Users can view all comments" ON public.lens_of_truth_comments
            FOR SELECT USING (true);
          
          DROP POLICY IF EXISTS "Users can insert their own comments" ON public.lens_of_truth_comments;
          CREATE POLICY "Users can insert their own comments" ON public.lens_of_truth_comments
            FOR INSERT WITH CHECK (auth.uid() = user_id);
          
          DROP POLICY IF EXISTS "Users can update their own comments" ON public.lens_of_truth_comments;
          CREATE POLICY "Users can update their own comments" ON public.lens_of_truth_comments
            FOR UPDATE USING (auth.uid() = user_id);
          
          DROP POLICY IF EXISTS "Users can delete their own comments" ON public.lens_of_truth_comments;
          CREATE POLICY "Users can delete their own comments" ON public.lens_of_truth_comments
            FOR DELETE USING (auth.uid() = user_id);
        `
      });
      
      if (error) {
        console.log(`⚠️ Could not update comments policies via RPC: ${error.message}`);
      } else {
        console.log('✅ Comments RLS policies updated');
      }
    } catch (e) {
      console.log(`⚠️ Error updating comments policies: ${e.message}`);
    }
    
    console.log('\n🎉 RLS policy update completed!');
    console.log('💡 If you still have issues, you may need to manually update policies in your Supabase dashboard.');
    
  } catch (error) {
    console.error('❌ Error fixing RLS policies:', error);
  }
}

// Run the fix
fixLensRLS();
