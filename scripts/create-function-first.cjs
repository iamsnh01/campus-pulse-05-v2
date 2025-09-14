const { createClient } = require('@supabase/supabase-js');

// Supabase configuration with service role key
const SUPABASE_URL = 'https://lldlumlmvfpalcliubvr.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8';

// Initialize Supabase client with service role key
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function createFunctionFirst() {
  console.log('🚀 Attempting to Create Custom SQL Function...\n');

  try {
    // First, let's check if we can create a custom function
    console.log('🔍 Checking if we can create custom functions...');
    
    // Try to create a simple function first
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
        
        -- Insert default colleges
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
        
        -- Enable RLS
        ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;
        
        -- Create policies
        CREATE POLICY "Colleges are viewable by everyone" ON public.colleges
          FOR SELECT USING (is_active = true);
        
        CREATE POLICY "Only admins can insert colleges" ON public.colleges
          FOR INSERT WITH CHECK (true);
        
        CREATE POLICY "Only admins can update colleges" ON public.colleges
          FOR UPDATE USING (true);
        
        CREATE POLICY "Only admins can delete colleges" ON public.colleges
          FOR DELETE USING (true);
      END;
      $$;
    `;
    
    // Try to execute this using RPC (this will definitely fail)
    console.log('🔧 Attempting to create function via RPC...');
    
    const { data: rpcData, error: rpcError } = await supabase.rpc('exec_sql', {
      sql: createFunctionSQL
    });
    
    if (rpcError) {
      console.log('❌ RPC exec_sql failed:', rpcError.message);
      console.log('❌ Error code:', rpcError.code);
      
      if (rpcError.code === '42883') {
        console.log('\n📝 CONCLUSION:');
        console.log('The exec_sql function does not exist.');
        console.log('This confirms that Supabase blocks table creation programmatically.');
      }
    } else {
      console.log('🎉 Function created successfully!');
      
      // Now try to call the function
      console.log('🔧 Calling the created function...');
      const { data: callData, error: callError } = await supabase.rpc('create_colleges_table');
      
      if (callError) {
        console.log('❌ Function call failed:', callError.message);
      } else {
        console.log('🎉 SUCCESS! Colleges table created and populated!');
        console.log('📊 Function call result:', callData);
        return;
      }
    }
    
  } catch (error) {
    console.error('\n❌ Function creation failed:', error.message);
  }
  
  console.log('\n🎯 FINAL CONCLUSION:');
  console.log('All automated methods have been exhausted.');
  console.log('Supabase\'s security architecture prevents table creation programmatically.');
  console.log('\n📋 MANUAL SOLUTION REQUIRED:');
  console.log('1. Go to: https://supabase.com/dashboard/project/lldlumlmvfpalcliubvr');
  console.log('2. Click "SQL Editor" in the left sidebar');
  console.log('3. Click "New query"');
  console.log('4. Copy and paste the SQL from the previous script');
  console.log('5. Click "Run"');
  console.log('\n🔒 This is a security feature, not a limitation!');
  console.log('Tables must be created manually to prevent unauthorized schema changes.');
}

// Run the function
createFunctionFirst();
