const { createClient } = require('@supabase/supabase-js');

// Supabase configuration with service role key
const SUPABASE_URL = 'https://lldlumlmvfpalcliubvr.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8';

// Initialize Supabase client with service role key
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function createCollegesTable() {
  console.log('🎓 Creating Colleges Table with Service Role Key...\n');

  try {
    // Method 1: Try using raw SQL query
    console.log('🔧 Method 1: Attempting raw SQL query...');
    
    const { data, error } = await supabase
      .from('colleges')
      .select('*')
      .limit(1);
    
    if (error && error.code === '42P01') {
      console.log('❌ Table does not exist. Attempting to create it...');
      
      // Method 2: Try using rpc with a different approach
      console.log('🔧 Method 2: Trying RPC with custom function...');
      
      try {
        // First, let's try to create a simple function that can execute SQL
        const createFunctionSQL = `
          CREATE OR REPLACE FUNCTION create_colleges_table()
          RETURNS void
          LANGUAGE plpgsql
          SECURITY DEFINER
          AS $$
          BEGIN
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
          END;
          $$;
        `;
        
        const { error: funcError } = await supabase.rpc('exec_sql', { sql: createFunctionSQL });
        if (funcError) {
          console.log('⚠️  Cannot create function:', funcError.message);
        } else {
          console.log('✅ Function created, now calling it...');
          
          const { error: callError } = await supabase.rpc('create_colleges_table');
          if (callError) {
            console.log('⚠️  Function call failed:', callError.message);
          } else {
            console.log('✅ Table created successfully!');
          }
        }
      } catch (funcErr) {
        console.log('⚠️  Function approach failed:', funcErr.message);
      }
      
      // Method 3: Try direct table creation via insert (might trigger table creation)
      console.log('🔧 Method 3: Trying direct insert approach...');
      
      try {
        const testCollege = {
          name: 'Test College',
          country: 'India',
          state: 'Test State',
          city: 'Test City',
          type: 'University',
          is_active: true
        };
        
        const { error: insertError } = await supabase
          .from('colleges')
          .insert(testCollege);
        
        if (insertError && insertError.code === '42P01') {
          console.log('❌ Still cannot create table via insert');
        } else if (insertError) {
          console.log('⚠️  Insert error:', insertError.message);
        } else {
          console.log('✅ Test college inserted successfully!');
          
          // Clean up test data
          await supabase
            .from('colleges')
            .delete()
            .eq('name', 'Test College');
          console.log('🧹 Test data cleaned up');
        }
      } catch (insertErr) {
        console.log('⚠️  Insert approach failed:', insertErr.message);
      }
      
      // Method 4: Try using the REST API directly
      console.log('🔧 Method 4: Trying REST API approach...');
      
      try {
        const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
            'apikey': SUPABASE_SERVICE_ROLE_KEY
          },
          body: JSON.stringify({
            sql: `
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
            `
          })
        });
        
        if (response.ok) {
          console.log('✅ Table created via REST API!');
        } else {
          const errorText = await response.text();
          console.log('⚠️  REST API failed:', errorText);
        }
      } catch (restErr) {
        console.log('⚠️  REST API approach failed:', restErr.message);
      }
      
    } else if (error) {
      console.log('⚠️  Error checking table:', error.message);
    } else {
      console.log('✅ Colleges table already exists!');
    }
    
    // Final verification
    console.log('\n🔍 Final verification...');
    try {
      const { data: verifyData, error: verifyError } = await supabase
        .from('colleges')
        .select('id, name')
        .limit(1);
      
      if (verifyError) {
        console.log('❌ Table still not accessible:', verifyError.message);
        console.log('\n📝 Manual SQL Required:');
        console.log('='.repeat(60));
        console.log(`
-- Run this in Supabase SQL Editor:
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
        `);
        console.log('='.repeat(60));
      } else {
        console.log('🎉 SUCCESS! Colleges table is now accessible!');
        console.log('📊 Found data:', verifyData);
      }
    } catch (verifyErr) {
      console.log('❌ Verification failed:', verifyErr.message);
    }
    
  } catch (error) {
    console.error('\n❌ All methods failed:', error);
    console.log('\n🔧 Final Solution:');
    console.log('You need to manually run the SQL in Supabase SQL Editor');
    console.log('The service role key cannot create tables programmatically');
  }
}

// Run the table creation
createCollegesTable();
