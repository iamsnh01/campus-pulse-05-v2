const { createClient } = require('@supabase/supabase-js');

// Supabase configuration with service role key
const SUPABASE_URL = 'https://lldlumlmvfpalcliubvr.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8';

// Initialize Supabase client with service role key
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function attemptRawSQL() {
  console.log('🚀 Attempting Raw SQL Execution...\n');

  try {
    // Try to execute raw SQL using rpc
    console.log('🔧 Attempting to execute raw SQL via RPC...');
    
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS public.colleges (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        country TEXT DEFAULT 'India',
        state TEXT,
        city TEXT,
        type TEXT DEFAULT 'University',
        website TEXT,
        is_active BOOLEAN DEFAULT true,
        created_by UUID REFERENCES auth.users(id),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      );
    `;
    
    const { data: rpcData, error: rpcError } = await supabase.rpc('exec_sql', {
      sql: createTableSQL
    });
    
    if (rpcError) {
      console.log('❌ RPC exec_sql failed:', rpcError.message);
      console.log('❌ Error code:', rpcError.code);
      
      if (rpcError.code === '42883') {
        console.log('\n📝 CONCLUSION:');
        console.log('The exec_sql function does not exist in your Supabase instance.');
        console.log('This is a custom function that needs to be created first.');
      } else if (rpcError.code === '42P01') {
        console.log('\n📝 CONCLUSION:');
        console.log('The exec_sql function exists but cannot create tables.');
      }
    } else {
      console.log('🎉 SUCCESS! Table created via RPC!');
      console.log('📊 RPC Response:', rpcData);
      return;
    }
    
    // Try alternative approach - using a different RPC function
    console.log('\n🔧 Trying alternative RPC approach...');
    
    const { data: altData, error: altError } = await supabase.rpc('sql', {
      query: createTableSQL
    });
    
    if (altError) {
      console.log('❌ Alternative RPC failed:', altError.message);
    } else {
      console.log('🎉 SUCCESS! Table created via alternative RPC!');
      console.log('📊 Alternative Response:', altData);
      return;
    }
    
    // Try using the database schema directly
    console.log('\n🔧 Trying direct schema manipulation...');
    
    try {
      // This will definitely fail, but let's see the exact error
      const { data: schemaData, error: schemaError } = await supabase
        .from('information_schema.tables')
        .select('*')
        .eq('table_name', 'colleges');
      
      if (schemaError) {
        console.log('❌ Schema query failed:', schemaError.message);
      } else {
        console.log('📊 Schema query result:', schemaData);
      }
    } catch (schemaErr) {
      console.log('❌ Schema manipulation failed:', schemaErr.message);
    }
    
  } catch (error) {
    console.error('\n❌ Raw SQL attempt failed:', error.message);
  }
  
  console.log('\n🎯 FINAL CONCLUSION:');
  console.log('All automated methods have failed.');
  console.log('The colleges table MUST be created manually in Supabase Dashboard.');
  console.log('\n📋 Here\'s what you need to do:');
  console.log('1. Go to: https://supabase.com/dashboard/project/lldlumlmvfpalcliubvr');
  console.log('2. Click "SQL Editor" in the left sidebar');
  console.log('3. Click "New query"');
  console.log('4. Copy and paste the SQL from the previous script');
  console.log('5. Click "Run"');
  console.log('\n🔒 This is a Supabase security feature, not a bug!');
}

// Run the attempt
attemptRawSQL();
