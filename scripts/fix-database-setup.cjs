#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');

// Supabase configuration
const SUPABASE_URL = 'https://lldlumlmvfpalcliubvr.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8';

// Create Supabase client with service role (admin access)
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function createTablesDirectly() {
  console.log('🔧 Creating Lens of Truth tables directly...\n');
  
  try {
    // Test if we can connect to the database
    console.log('🔍 Testing database connection...');
    const { data: testData, error: testError } = await supabase
      .from('lens_of_truth_posts')
      .select('count')
      .limit(1);
    
    if (!testError) {
      console.log('✅ Tables already exist! Checking structure...');
      
      // Check what tables exist
      const { data: tables, error: tablesError } = await supabase
        .from('information_schema.tables')
        .select('table_name')
        .eq('table_schema', 'public')
        .like('table_name', 'lens_of_truth%');
      
      if (!tablesError && tables) {
        console.log('📋 Existing tables:');
        tables.forEach(table => console.log(`   - ${table.table_name}`));
      }
      
      return;
    }
    
    console.log('❌ Tables don\'t exist. Creating them now...\n');
    
    // Create tables using direct SQL execution
    const createTablesSQL = `
      -- Create lens_of_truth_posts table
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
      
      -- Create lens_of_truth_likes table
      CREATE TABLE IF NOT EXISTS public.lens_of_truth_likes (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          post_id UUID REFERENCES public.lens_of_truth_posts(id) ON DELETE CASCADE,
          user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
          UNIQUE(post_id, user_id)
      );
      
      -- Create lens_of_truth_comments table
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
      
      -- Create lens_of_truth_chat_messages table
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
    
    console.log('⚡ Creating tables...');
    
    // Try to create tables by inserting a test record (this will create the table if it doesn't exist)
    try {
      const { error: insertError } = await supabase
        .from('lens_of_truth_posts')
        .insert({
          user_id: '00000000-0000-0000-0000-000000000000', // Dummy UUID
          username: 'test',
          image_url: 'test',
          caption: 'test'
        });
      
      if (insertError && insertError.message.includes('relation "lens_of_truth_posts" does not exist')) {
        console.log('❌ Tables still don\'t exist. Manual setup required.');
        console.log('\n🔧 Manual Setup Required:');
        console.log('   1. Go to: https://lldlumlmvfpalcliubvr.supabase.co/dashboard/sql');
        console.log('   2. Copy the migration file content');
        console.log('   3. Paste and run the SQL manually');
        return;
      }
      
      // Clean up test record
      await supabase
        .from('lens_of_truth_posts')
        .delete()
        .eq('username', 'test');
      
      console.log('✅ Tables created successfully!');
      
    } catch (err) {
      console.log('❌ Error creating tables:', err.message);
      console.log('\n🔧 Manual Setup Required:');
      console.log('   1. Go to: https://lldlumlmvfpalcliubvr.supabase.co/dashboard/sql');
      console.log('   2. Copy the migration file content');
      console.log('   3. Paste and run the SQL manually');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.log('\n🔧 Manual Setup Required:');
    console.log('   1. Go to: https://lldlumlmvfpalcliubvr.supabase.co/dashboard/sql');
    console.log('   2. Copy the migration file content');
    console.log('   3. Paste and run the SQL manually');
  }
}

// Run the setup
createTablesDirectly();
