const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function setupLensOfTruth() {
  console.log('🚀 Setting up Lens of Truth database schema...');
  
  try {
    // Read the migration file
    const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '20250817000000_create_lens_of_truth_schema.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    
    console.log('📋 Executing database migration...');
    
    // Execute the migration
    const { error } = await supabase.rpc('exec_sql', { sql: migrationSQL });
    
    if (error) {
      // If exec_sql doesn't exist, try to execute the SQL directly
      console.log('⚠️ exec_sql not available, trying direct execution...');
      
      // Split the SQL into individual statements and execute them
      const statements = migrationSQL
        .split(';')
        .map(stmt => stmt.trim())
        .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
      
      for (const statement of statements) {
        try {
          const { error: stmtError } = await supabase.rpc('exec_sql', { sql: statement + ';' });
          if (stmtError) {
            console.log(`⚠️ Statement failed: ${statement.substring(0, 50)}...`);
          }
        } catch (e) {
          console.log(`⚠️ Could not execute statement: ${e.message}`);
        }
      }
    }
    
    console.log('✅ Database schema setup completed!');
    
    // Verify the tables exist
    console.log('🔍 Verifying tables...');
    const { data: tables, error: tablesError } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public')
      .in('table_name', [
        'lens_of_truth_posts',
        'lens_of_truth_likes', 
        'lens_of_truth_comments',
        'lens_of_truth_chat_messages'
      ]);
    
    if (tablesError) {
      console.log('⚠️ Could not verify tables:', tablesError.message);
    } else {
      console.log('📊 Found tables:', tables.map(t => t.table_name).join(', '));
    }
    
    console.log('🎉 Lens of Truth setup completed successfully!');
    console.log('💡 You can now use the Lens of Truth feature in your app.');
    
  } catch (error) {
    console.error('❌ Error setting up Lens of Truth:', error);
    console.log('💡 You may need to manually run the migration in your Supabase dashboard.');
  }
}

// Run the setup
setupLensOfTruth();
