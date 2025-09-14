#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Supabase configuration
const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const applyMigration = async () => {
  console.log('🔧 Applying colleges and branches migration...\n');

  try {
    // Read the migration file
    const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '20250101000001_create_colleges_management.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    
    console.log('📄 Migration file loaded successfully');
    
    // Split the migration into individual statements
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`📊 Found ${statements.length} SQL statements to execute`);
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        try {
          console.log(`⏳ Executing statement ${i + 1}/${statements.length}...`);
          
          // Use the REST API to execute SQL
          const { data, error } = await supabase.rpc('exec', {
            sql: statement + ';'
          });
          
          if (error) {
            // Some errors are expected (like table already exists)
            if (error.message.includes('already exists') || 
                error.message.includes('already defined') ||
                error.message.includes('duplicate key')) {
              console.log(`⚠️  Statement ${i + 1}: ${error.message} (expected)`);
            } else {
              console.error(`❌ Statement ${i + 1} failed:`, error.message);
            }
          } else {
            console.log(`✅ Statement ${i + 1} executed successfully`);
          }
        } catch (err) {
          console.error(`❌ Statement ${i + 1} error:`, err.message);
        }
      }
    }
    
    // Test the migration by trying to fetch colleges
    console.log('\n🧪 Testing migration...');
    const { data: colleges, error: collegesError } = await supabase
      .from('colleges')
      .select('*')
      .limit(5);
    
    if (collegesError) {
      console.error('❌ Migration test failed:', collegesError.message);
    } else {
      console.log(`✅ Migration test successful! Found ${colleges?.length || 0} colleges`);
      if (colleges && colleges.length > 0) {
        console.log('📋 Sample colleges:');
        colleges.forEach(college => {
          console.log(`  - ${college.name} (${college.short_name || 'No short name'})`);
        });
      }
    }
    
    console.log('\n🎉 Migration completed!');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
};

// Run the migration
applyMigration();
