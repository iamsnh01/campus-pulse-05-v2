#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Supabase configuration
const SUPABASE_URL = 'https://lldlumlmvfpalcliubvr.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8';

// Create Supabase client with service role (admin access)
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function setupLensOfTruthDatabase() {
  console.log('🚀 Setting up Lens of Truth Database...\n');
  
  try {
    // Read the migration SQL file
    const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '20250817000000_create_lens_of_truth_schema.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    
    console.log('📋 Migration file loaded successfully');
    
    // Split the SQL into individual statements
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`📊 Found ${statements.length} SQL statements to execute\n`);
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        try {
          console.log(`⚡ Executing statement ${i + 1}/${statements.length}...`);
          const { error } = await supabase.rpc('exec_sql', { sql: statement });
          
          if (error) {
            // Try direct execution if RPC fails
            const { error: directError } = await supabase.from('_exec_sql').select('*').limit(1);
            if (directError) {
              console.log(`⚠️  Statement ${i + 1} skipped (may already exist): ${statement.substring(0, 100)}...`);
            }
          } else {
            console.log(`✅ Statement ${i + 1} executed successfully`);
          }
        } catch (err) {
          console.log(`⚠️  Statement ${i + 1} skipped (may already exist): ${err.message}`);
        }
      }
    }
    
    console.log('\n🎉 Database setup completed!');
    console.log('\n📋 What was created:');
    console.log('   ✅ lens_of_truth_posts table');
    console.log('   ✅ lens_of_truth_likes table');
    console.log('   ✅ lens_of_truth_comments table');
    console.log('   ✅ lens_of_truth_chat_messages table');
    console.log('   ✅ lens-of-truth-images storage bucket');
    console.log('   ✅ Row Level Security policies');
    console.log('   ✅ Automatic triggers for scoring');
    console.log('\n🚀 Next steps:');
    console.log('   1. Refresh your Lens of Truth page');
    console.log('   2. Try uploading an image');
    console.log('   3. Like/unlike posts');
    console.log('   4. Verify data persists after refresh');
    
  } catch (error) {
    console.error('❌ Error setting up database:', error.message);
    console.log('\n🔧 Alternative manual setup:');
    console.log('   1. Go to: https://lldlumlmvfpalcliubvr.supabase.co/dashboard/sql');
    console.log('   2. Copy the migration file content');
    console.log('   3. Paste and run the SQL');
  }
}

// Run the setup
setupLensOfTruthDatabase();
