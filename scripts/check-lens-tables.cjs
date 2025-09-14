const { createClient } = require('@supabase/supabase-js');

// Load environment variables
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkAndCreateTables() {
  console.log('🔍 Checking Lens of Truth tables...');
  
  try {
    // Check if tables exist by trying to select from them
    const tables = [
      'lens_of_truth_posts',
      'lens_of_truth_likes',
      'lens_of_truth_comments',
      'lens_of_truth_chat_messages'
    ];
    
    for (const tableName of tables) {
      try {
        const { data, error } = await supabase
          .from(tableName)
          .select('*')
          .limit(1);
        
        if (error) {
          console.log(`❌ Table ${tableName} does not exist: ${error.message}`);
          await createTable(tableName);
        } else {
          console.log(`✅ Table ${tableName} exists`);
        }
      } catch (e) {
        console.log(`❌ Error checking table ${tableName}: ${e.message}`);
        await createTable(tableName);
      }
    }
    
    console.log('🎉 Table check completed!');
    
  } catch (error) {
    console.error('❌ Error checking tables:', error);
  }
}

async function createTable(tableName) {
  console.log(`🔨 Creating table ${tableName}...`);
  
  try {
    let createSQL = '';
    
    switch (tableName) {
      case 'lens_of_truth_posts':
        createSQL = `
          CREATE TABLE IF NOT EXISTS public.lens_of_truth_posts (
            id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
            user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
            username TEXT NOT NULL,
            user_avatar TEXT,
            image_url TEXT NOT NULL,
            caption TEXT NOT NULL,
            likes_count INTEGER DEFAULT 0,
            comments_count INTEGER DEFAULT 0,
            badges TEXT[] DEFAULT '{}',
            score INTEGER DEFAULT 0,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
          );
        `;
        break;
        
      case 'lens_of_truth_likes':
        createSQL = `
          CREATE TABLE IF NOT EXISTS public.lens_of_truth_likes (
            id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
            post_id UUID REFERENCES public.lens_of_truth_posts(id) ON DELETE CASCADE,
            user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
            UNIQUE(post_id, user_id)
          );
        `;
        break;
        
      case 'lens_of_truth_comments':
        createSQL = `
          CREATE TABLE IF NOT EXISTS public.lens_of_truth_comments (
            id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
            post_id UUID REFERENCES public.lens_of_truth_posts(id) ON DELETE CASCADE,
            user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
            username TEXT NOT NULL,
            user_avatar TEXT,
            content TEXT NOT NULL,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
          );
        `;
        break;
        
      case 'lens_of_truth_chat_messages':
        createSQL = `
          CREATE TABLE IF NOT EXISTS public.lens_of_truth_chat_messages (
            id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
            user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
            username TEXT NOT NULL,
            user_avatar TEXT,
            content TEXT NOT NULL,
            message_type TEXT DEFAULT 'text',
            media_url TEXT,
            reactions JSONB DEFAULT '{}',
            created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
          );
        `;
        break;
    }
    
    if (createSQL) {
      // Try to execute the SQL using a simple approach
      const { error } = await supabase.rpc('exec_sql', { sql: createSQL });
      
      if (error) {
        console.log(`⚠️ Could not create ${tableName} via RPC: ${error.message}`);
        console.log(`💡 You may need to manually create this table in your Supabase dashboard.`);
      } else {
        console.log(`✅ Table ${tableName} created successfully`);
      }
    }
    
  } catch (error) {
    console.error(`❌ Error creating table ${tableName}:`, error);
  }
}

// Run the check
checkAndCreateTables();
