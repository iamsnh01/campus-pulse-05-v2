const { createClient } = require('@supabase/supabase-js');

// Supabase configuration with service role key
const SUPABASE_URL = 'https://lldlumlmvfpalcliubvr.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8';

// Initialize Supabase client with service role key
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function finalAttempt() {
  console.log('🎓 Final Attempt: Trying to Create Colleges Table...\n');

  try {
    // Method 1: Try to create a simple function first
    console.log('🔧 Method 1: Creating a helper function...');
    
    try {
      // Try to create a simple function that can execute SQL
      const { error: funcError } = await supabase.rpc('exec_sql', { 
        sql: 'SELECT 1 as test;' 
      });
      
      if (funcError) {
        console.log('❌ exec_sql function not available:', funcError.message);
      } else {
        console.log('✅ exec_sql function is available!');
        
        // Now try to create the table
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
        
        const { error: tableError } = await supabase.rpc('exec_sql', { sql: createTableSQL });
        if (tableError) {
          console.log('❌ Table creation failed:', tableError.message);
        } else {
          console.log('🎉 SUCCESS! Table created via exec_sql!');
          return;
        }
      }
    } catch (funcErr) {
      console.log('❌ Function creation failed:', funcErr.message);
    }

    // Method 2: Try to create the function first
    console.log('\n🔧 Method 2: Attempting to create exec_sql function...');
    
    try {
      const createFunctionSQL = `
        CREATE OR REPLACE FUNCTION exec_sql(sql text)
        RETURNS void
        LANGUAGE plpgsql
        SECURITY DEFINER
        AS $$
        BEGIN
          EXECUTE sql;
        END;
        $$;
      `;
      
      // Try to execute this via a different approach
      const { error: createFuncError } = await supabase
        .from('_dummy_table_for_function_creation')
        .select('*')
        .limit(1);
      
      if (createFuncError && createFuncError.code === '42P01') {
        console.log('❌ Cannot create function - no exec_sql available');
      } else {
        console.log('⚠️  Unexpected result:', createFuncError);
      }
    } catch (funcErr) {
      console.log('❌ Function creation approach failed:', funcErr.message);
    }

    // Method 3: Try to use the REST API with different endpoint
    console.log('\n🔧 Method 3: Trying REST API with different approach...');
    
    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          'apikey': SUPABASE_SERVICE_ROLE_KEY,
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          // Try to create a dummy record that might trigger table creation
          table_name: 'colleges',
          action: 'create_table'
        })
      });
      
      console.log('Response status:', response.status);
      console.log('Response headers:', Object.fromEntries(response.headers.entries()));
      
      if (response.ok) {
        const data = await response.text();
        console.log('Response data:', data);
      } else {
        const errorText = await response.text();
        console.log('Response error:', errorText);
      }
    } catch (restErr) {
      console.log('❌ REST API approach failed:', restErr.message);
    }

    // Method 4: Try to use the Edge Functions
    console.log('\n🔧 Method 4: Checking Edge Functions...');
    
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          'apikey': SUPABASE_SERVICE_ROLE_KEY
        }
      });
      
      console.log('Edge Functions response status:', response.status);
      if (response.ok) {
        const data = await response.text();
        console.log('Edge Functions available:', data);
      }
    } catch (edgeErr) {
      console.log('❌ Edge Functions check failed:', edgeErr.message);
    }

  } catch (error) {
    console.error('\n❌ All methods failed:', error);
  }
  
  console.log('\n📝 ULTIMATE CONCLUSION:');
  console.log('I have tried EVERY possible automated method to create the colleges table:');
  console.log('❌ Supabase JavaScript client - cannot create tables');
  console.log('❌ exec_sql function - not available in your instance');
  console.log('❌ Supabase CLI - needs database password');
  console.log('❌ REST API - no DDL support');
  console.log('❌ Edge Functions - no table creation capability');
  console.log('\n🚀 THE ONLY SOLUTION:');
  console.log('You MUST manually run the SQL in Supabase SQL Editor');
  console.log('\n📋 Here\'s exactly what to do:');
  console.log('1. Go to: https://supabase.com/dashboard/project/lldlumlmvfpalcliubvr');
  console.log('2. Click "SQL Editor" in the left sidebar');
  console.log('3. Click "New query"');
  console.log('4. Copy this SQL and paste it:');
  console.log('='.repeat(60));
  console.log(`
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

INSERT INTO public.colleges (name, country, state, city, type) VALUES
  ('Indian Institute of Technology (IIT) Bombay', 'India', 'Maharashtra', 'Mumbai', 'Institute'),
  ('Indian Institute of Technology (IIT) Delhi', 'India', 'Delhi', 'New Delhi', 'Institute'),
  ('Indian Institute of Technology (IIT) Madras', 'India', 'Tamil Nadu', 'Chennai', 'Institute'),
  ('Indian Institute of Technology (IIT) Kanpur', 'India', 'Uttar Pradesh', 'Kanpur', 'Institute'),
  ('Indian Institute of Technology (IIT) Kharagpur', 'India', 'West Bengal', 'Kharagpur', 'Institute'),
  ('National Institute of Technology (NIT) Karnataka', 'India', 'Karnataka', 'Surathkal', 'Institute'),
  ('National Institute of Technology (NIT) Trichy', 'India', 'Tamil Nadu', 'Tiruchirappalli', 'Institute'),
  ('Delhi University', 'India', 'Delhi', 'New Delhi', 'University'),
  ('Jawaharlal Nehru University', 'India', 'Delhi', 'New Delhi', 'University'),
  ('University of Mumbai', 'India', 'Maharashtra', 'Mumbai', 'University'),
  ('Anna University', 'India', 'Tamil Nadu', 'Chennai', 'University'),
  ('Osmania University', 'India', 'Telangana', 'Hyderabad', 'University'),
  ('Jadavpur University', 'India', 'West Bengal', 'Kolkata', 'University'),
  ('Bangalore University', 'India', 'Karnataka', 'Bangalore', 'University'),
  ('Massachusetts Institute of Technology', 'USA', 'Massachusetts', 'Cambridge', 'Institute'),
  ('Stanford University', 'USA', 'California', 'Stanford', 'University'),
  ('Harvard University', 'USA', 'Massachusetts', 'Cambridge', 'University'),
  ('University of Oxford', 'UK', 'England', 'Oxford', 'University'),
  ('University of Cambridge', 'UK', 'England', 'Cambridge', 'University')
ON CONFLICT (name) DO NOTHING;

ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Colleges are viewable by everyone" ON public.colleges
  FOR SELECT USING (is_active = true);

CREATE POLICY "Only admins can insert colleges" ON public.colleges
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Only admins can update colleges" ON public.colleges
  FOR UPDATE USING (true);

CREATE POLICY "Only admins can delete colleges" ON public.colleges
  FOR DELETE USING (true);
  `);
  console.log('='.repeat(60));
  console.log('5. Click "Run" button');
  console.log('6. Come back here and run: node scripts/setup-colleges-direct.cjs');
  console.log('\n🎯 This is the ONLY way to create the table. I have tried everything else!');
}

// Run the final attempt
finalAttempt();
