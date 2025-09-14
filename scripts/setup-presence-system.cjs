#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');

// Load Supabase configuration from environment or use placeholder
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://your-project.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'your-anon-key';

console.log('🔧 Setting up Presence System for Lens of Truth...\n');

if (SUPABASE_URL === 'https://your-project.supabase.co') {
  console.log('⚠️  Please set your Supabase credentials:');
  console.log('   export SUPABASE_URL="your-actual-url"');
  console.log('   export SUPABASE_ANON_KEY="your-actual-key"');
  console.log('\n   Or update the script with your credentials.\n');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function setupPresenceSystem() {
  try {
    console.log('1. Checking if profiles table exists...');
    
    // Check if profiles table exists
    const { data: tables, error: tablesError } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public')
      .eq('table_name', 'profiles');

    if (tablesError) {
      console.error('❌ Error checking tables:', tablesError);
      return;
    }

    if (tables.length === 0) {
      console.log('❌ Profiles table does not exist. Creating it...');
      
      // Create profiles table
      const { error: createError } = await supabase.rpc('exec_sql', {
        sql: `
          CREATE TABLE IF NOT EXISTS public.profiles (
            id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
            username TEXT UNIQUE,
            full_name TEXT,
            avatar_url TEXT,
            last_seen TIMESTAMP WITH TIME ZONE DEFAULT now(),
            created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
          );
        `
      });

      if (createError) {
        console.error('❌ Error creating profiles table:', createError);
        console.log('⚠️  Please create the profiles table manually with the last_seen column.');
        return;
      }
      
      console.log('✅ Profiles table created successfully.');
    } else {
      console.log('✅ Profiles table exists.');
    }

    // Check if last_seen column exists
    console.log('\n2. Checking if last_seen column exists...');
    const { data: columns, error: columnsError } = await supabase
      .from('information_schema.columns')
      .select('column_name, data_type')
      .eq('table_name', 'profiles')
      .eq('table_schema', 'public')
      .eq('column_name', 'last_seen');

    if (columnsError) {
      console.error('❌ Error checking columns:', columnsError);
      return;
    }

    if (columns.length === 0) {
      console.log('❌ last_seen column missing. Adding it...');
      
      // Add last_seen column
      const { error: alterError } = await supabase.rpc('exec_sql', {
        sql: 'ALTER TABLE public.profiles ADD COLUMN last_seen TIMESTAMP WITH TIME ZONE DEFAULT now();'
      });

      if (alterError) {
        console.error('❌ Error adding last_seen column:', alterError);
        console.log('⚠️  Please add the last_seen column manually:');
        console.log('   ALTER TABLE profiles ADD COLUMN last_seen TIMESTAMP WITH TIME ZONE DEFAULT now();');
        return;
      }
      
      console.log('✅ last_seen column added successfully.');
    } else {
      console.log('✅ last_seen column exists.');
    }

    // Create index for efficient online user queries
    console.log('\n3. Creating index for presence queries...');
    const { error: indexError } = await supabase.rpc('exec_sql', {
      sql: 'CREATE INDEX IF NOT EXISTS idx_profiles_last_seen ON public.profiles(last_seen);'
    });

    if (indexError) {
      console.log('⚠️  Could not create index automatically. Please create it manually:');
      console.log('   CREATE INDEX idx_profiles_last_seen ON profiles(last_seen);');
    } else {
      console.log('✅ Index created successfully.');
    }

    // Test presence functionality
    console.log('\n4. Testing presence functionality...');
    
    // Get current user count
    const { count: userCount, error: countError } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true });

    if (countError) {
      console.error('❌ Error counting users:', countError);
    } else {
      console.log(`📊 Found ${userCount} users in profiles table.`);
    }

    // Test online users query
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { count: onlineCount, error: onlineError } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .gte('last_seen', fiveMinutesAgo);

    if (onlineError) {
      console.error('❌ Error counting online users:', onlineError);
    } else {
      console.log(`🟢 Online users (last 5 min): ${onlineCount}`);
      console.log(`🔴 Offline users: ${Math.max(0, (userCount || 0) - onlineCount)}`);
    }

    console.log('\n✅ Presence system setup completed!');
    console.log('\n📝 Next steps:');
    console.log('   1. Ensure your app is updating last_seen when users are active');
    console.log('   2. Test real-time subscriptions for profile updates');
    console.log('   3. Verify online/offline counts update in real-time');

  } catch (error) {
    console.error('❌ Setup failed:', error);
  }
}

// Run the setup
setupPresenceSystem();
