const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const supabaseUrl = 'https://lldlumlmvfpalcliubvr.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV19GGybI8';

const supabase = createClient(supabaseUrl, supabaseKey);

async function applyMigration() {
  try {
    console.log('🚀 Applying calls table migration...');
    
    // Read the migration file
    const migrationSQL = fs.readFileSync('./supabase/migrations/20250101000003_create_calls_table.sql', 'utf8');
    
    // Split the SQL into individual statements
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`📝 Found ${statements.length} SQL statements to execute`);
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      console.log(`⚡ Executing statement ${i + 1}/${statements.length}...`);
      
      try {
        const { data, error } = await supabase
          .from('_migrations')
          .select('*')
          .limit(1);
        
        // Try to execute the statement using a different approach
        const { data: result, error: execError } = await supabase
          .rpc('exec', { query: statement });
        
        if (execError) {
          console.log(`⚠️  Statement ${i + 1} failed (might already exist):`, execError.message);
        } else {
          console.log(`✅ Statement ${i + 1} executed successfully`);
        }
      } catch (err) {
        console.log(`⚠️  Statement ${i + 1} error:`, err.message);
      }
    }
    
    console.log('🎉 Migration process completed!');
    
    // Test if the table was created
    const { data: tables, error: tableError } = await supabase
      .from('calls')
      .select('*')
      .limit(1);
    
    if (tableError) {
      console.log('❌ Calls table not found:', tableError.message);
    } else {
      console.log('✅ Calls table exists and is accessible!');
    }
    
  } catch (err) {
    console.error('💥 Error applying migration:', err);
  }
}

applyMigration();
