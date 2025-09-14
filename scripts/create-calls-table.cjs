const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://lldlumlmvfpalcliubvr.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV19GGybI8';

const supabase = createClient(supabaseUrl, supabaseKey);

async function createCallsTable() {
  try {
    console.log('🚀 Creating calls table...');
    
    // Create the calls table
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS public.calls (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        caller_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
        receiver_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
        room_name TEXT NOT NULL,
        call_type TEXT NOT NULL CHECK (call_type IN ('voice', 'video')),
        status TEXT NOT NULL DEFAULT 'initiated' CHECK (status IN ('initiated', 'ringing', 'answered', 'declined', 'ended', 'missed')),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        answered_at TIMESTAMP WITH TIME ZONE,
        ended_at TIMESTAMP WITH TIME ZONE,
        
        CONSTRAINT different_users CHECK (caller_id != receiver_id),
        CONSTRAINT unique_room_name UNIQUE (room_name)
      );
    `;
    
    // Create indexes
    const createIndexesSQL = `
      CREATE INDEX IF NOT EXISTS idx_calls_caller_id ON public.calls(caller_id);
      CREATE INDEX IF NOT EXISTS idx_calls_receiver_id ON public.calls(receiver_id);
      CREATE INDEX IF NOT EXISTS idx_calls_status ON public.calls(status);
      CREATE INDEX IF NOT EXISTS idx_calls_created_at ON public.calls(created_at);
      CREATE INDEX IF NOT EXISTS idx_calls_room_name ON public.calls(room_name);
    `;
    
    // Enable RLS
    const enableRLSSQL = `ALTER TABLE public.calls ENABLE ROW LEVEL SECURITY;`;
    
    // Create RLS policies
    const createPoliciesSQL = `
      CREATE POLICY "Users can view their own calls" ON public.calls
        FOR SELECT USING (
          auth.uid() = caller_id OR auth.uid() = receiver_id
        );
      
      CREATE POLICY "Users can initiate calls" ON public.calls
        FOR INSERT WITH CHECK (
          auth.uid() = caller_id
        );
      
      CREATE POLICY "Users can update their calls" ON public.calls
        FOR UPDATE USING (
          auth.uid() = caller_id OR auth.uid() = receiver_id
        );
      
      CREATE POLICY "Users can delete their calls" ON public.calls
        FOR DELETE USING (
          auth.uid() = caller_id OR auth.uid() = receiver_id
        );
    `;
    
    // Execute SQL statements
    console.log('📝 Creating table...');
    const { error: tableError } = await supabase.rpc('exec', { query: createTableSQL });
    if (tableError) console.log('Table creation:', tableError.message);
    
    console.log('📊 Creating indexes...');
    const { error: indexError } = await supabase.rpc('exec', { query: createIndexesSQL });
    if (indexError) console.log('Index creation:', indexError.message);
    
    console.log('🔒 Enabling RLS...');
    const { error: rlsError } = await supabase.rpc('exec', { query: enableRLSSQL });
    if (rlsError) console.log('RLS enable:', rlsError.message);
    
    console.log('🛡️ Creating policies...');
    const { error: policyError } = await supabase.rpc('exec', { query: createPoliciesSQL });
    if (policyError) console.log('Policy creation:', policyError.message);
    
    // Test the table
    console.log('🧪 Testing table access...');
    const { data, error: testError } = await supabase
      .from('calls')
      .select('*')
      .limit(1);
    
    if (testError) {
      console.log('❌ Table test failed:', testError.message);
    } else {
      console.log('✅ Calls table created and accessible!');
    }
    
  } catch (error) {
    console.error('💥 Error:', error.message);
  }
}

createCallsTable();
