#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');

// Load environment variables
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  console.log('VITE_SUPABASE_URL:', supabaseUrl ? '✅ Set' : '❌ Missing');
  console.log('VITE_SUPABASE_PUBLISHABLE_KEY:', supabaseKey ? '✅ Set' : '❌ Missing');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testLensChatDatabase() {
  console.log('🔍 Testing Lens of Truth Chat Database...\n');

  try {
    // Test 1: Check if lens_of_truth_chat_messages table exists
    console.log('1️⃣ Checking if lens_of_truth_chat_messages table exists...');
    const { data: tableCheck, error: tableError } = await supabase
      .from('lens_of_truth_chat_messages')
      .select('count')
      .limit(1);

    if (tableError) {
      console.log('❌ Table does not exist or access denied');
      console.log('Error:', tableError.message);
      
      // Try to create the table
      console.log('\n🛠️  Attempting to create the table...');
      await createLensChatTable();
      return;
    }

    console.log('✅ Table exists and is accessible');

    // Test 2: Check message count
    console.log('\n2️⃣ Checking message count...');
    const { count, error: countError } = await supabase
      .from('lens_of_truth_chat_messages')
      .select('*', { count: 'exact', head: true });

    if (countError) {
      console.log('❌ Error counting messages:', countError.message);
    } else {
      console.log(`✅ Found ${count} messages in the chat`);
    }

    // Test 3: Check if profiles table exists for real names
    console.log('\n3️⃣ Checking if profiles table exists...');
    const { data: profilesCheck, error: profilesError } = await supabase
      .from('profiles')
      .select('count')
      .limit(1);

    if (profilesError) {
      console.log('❌ Profiles table does not exist or access denied');
      console.log('Error:', profilesError.message);
    } else {
      console.log('✅ Profiles table exists and is accessible');
      
      // Check profile count
      const { count: profileCount, error: profileCountError } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      if (profileCountError) {
        console.log('❌ Error counting profiles:', profileCountError.message);
      } else {
        console.log(`✅ Found ${profileCount} profiles`);
      }
    }

    // Test 4: Try to insert a test message
    console.log('\n4️⃣ Testing message insertion...');
    const testMessage = {
      user_id: 'test-user-123',
      username: 'TestUser',
      content: 'This is a test message from the diagnostic script',
      message_type: 'text'
    };

    const { data: insertData, error: insertError } = await supabase
      .from('lens_of_truth_chat_messages')
      .insert(testMessage)
      .select()
      .single();

    if (insertError) {
      console.log('❌ Error inserting test message:', insertError.message);
    } else {
      console.log('✅ Test message inserted successfully');
      console.log('Message ID:', insertData.id);
      
      // Clean up test message
      const { error: deleteError } = await supabase
        .from('lens_of_truth_chat_messages')
        .delete()
        .eq('id', insertData.id);

      if (deleteError) {
        console.log('⚠️  Warning: Could not delete test message:', deleteError.message);
      } else {
        console.log('✅ Test message cleaned up');
      }
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }
}

async function createLensChatTable() {
  console.log('Creating lens_of_truth_chat_messages table...');
  
  try {
    // This would require admin privileges, so we'll just show the SQL
    console.log('\n📋 SQL to create the table:');
    console.log(`
-- Run this in your Supabase SQL Editor:

CREATE TABLE IF NOT EXISTS public.lens_of_truth_chat_messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT NOT NULL,
    user_avatar TEXT,
    content TEXT NOT NULL,
    message_type TEXT DEFAULT 'text',
    media_url TEXT,
    reactions JSONB DEFAULT '{}',
    reply_to_message_id UUID REFERENCES public.lens_of_truth_chat_messages(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.lens_of_truth_chat_messages ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view all chat messages" ON public.lens_of_truth_chat_messages
    FOR SELECT USING (true);

CREATE POLICY "Users can insert their own chat messages" ON public.lens_of_truth_chat_messages
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own chat messages" ON public.lens_of_truth_chat_messages
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own chat messages" ON public.lens_of_truth_chat_messages
    FOR DELETE USING (auth.uid() = user_id);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_lens_of_truth_chat_messages_created_at 
ON public.lens_of_truth_chat_messages(created_at DESC);
    `);
    
  } catch (error) {
    console.error('❌ Error creating table:', error.message);
  }
}

// Run the test
testLensChatDatabase().then(() => {
  console.log('\n🏁 Database test completed');
  process.exit(0);
}).catch(error => {
  console.error('❌ Test failed:', error);
  process.exit(1);
});
