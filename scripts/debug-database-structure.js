import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function debugDatabaseStructure() {
  console.log('🔍 Debugging Database Structure...\n');
  
  try {
    // Test 1: Check all tables in public schema
    console.log('1. Checking all tables in public schema...');
    const { data: tables, error: tablesError } = await supabase
      .from('information_schema.tables')
      .select('table_name, table_type')
      .eq('table_schema', 'public')
      .eq('table_type', 'BASE TABLE')
      .order('table_name');
    
    if (tablesError) {
      console.log('❌ Tables check failed:', tablesError.message);
    } else {
      console.log(`✅ Found ${tables?.length || 0} tables in public schema`);
      if (tables && tables.length > 0) {
        console.log('   Tables:');
        tables.forEach(table => {
          console.log(`     - ${table.table_name}`);
        });
      }
    }
    
    // Test 2: Check profiles table specifically
    console.log('\n2. Checking profiles table structure...');
    const { data: profilesColumns, error: columnsError } = await supabase
      .from('information_schema.columns')
      .select('column_name, data_type, is_nullable')
      .eq('table_schema', 'public')
      .eq('table_name', 'profiles')
      .order('ordinal_position');
    
    if (columnsError) {
      console.log('❌ Columns check failed:', columnsError.message);
    } else {
      console.log(`✅ Found ${profilesColumns?.length || 0} columns in profiles table`);
      if (profilesColumns && profilesColumns.length > 0) {
        console.log('   Columns:');
        profilesColumns.forEach(col => {
          console.log(`     - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
        });
      }
    }
    
    // Test 3: Check profiles table data with service role
    console.log('\n3. Checking profiles table data with service role...');
    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .select('*')
      .limit(5);
    
    if (profilesError) {
      console.log('❌ Profiles data check failed:', profilesError.message);
    } else {
      console.log(`✅ Found ${profilesData?.length || 0} profiles with service role`);
      if (profilesData && profilesData.length > 0) {
        console.log('   Sample profiles:');
        profilesData.slice(0, 3).forEach((profile, index) => {
          console.log(`     ${index + 1}. ID: ${profile.id}, Email: ${profile.email}, Name: ${profile.full_name}`);
        });
      }
    }
    
    // Test 4: Check if there are other profile-like tables
    console.log('\n4. Checking for other profile-like tables...');
    const profileLikeTables = ['users', 'user_profiles', 'student_profiles', 'user_data'];
    
    for (const tableName of profileLikeTables) {
      try {
        const { data: tableData, error: tableError } = await supabase
          .from(tableName)
          .select('*')
          .limit(1);
        
        if (!tableError && tableData) {
          console.log(`   ✅ Found table: ${tableName} with ${tableData.length} rows`);
        }
      } catch (err) {
        // Table doesn't exist, which is expected
      }
    }
    
    // Test 5: Check RLS policies
    console.log('\n5. Checking RLS policies for profiles...');
    const { data: policies, error: policiesError } = await supabase
      .from('pg_policies')
      .select('schemaname, tablename, policyname, permissive, roles, cmd, qual')
      .eq('schemaname', 'public')
      .eq('tablename', 'profiles');
    
    if (policiesError) {
      console.log('❌ Policies check failed:', policiesError.message);
    } else {
      console.log(`✅ Found ${policies?.length || 0} RLS policies for profiles`);
      if (policies && policies.length > 0) {
        policies.forEach(policy => {
          console.log(`   - ${policy.policyname}: ${policy.cmd} (${policy.permissive ? 'permissive' : 'restrictive'})`);
        });
      }
    }
    
    console.log('\n📋 Summary:');
    if (profilesData && profilesData.length > 0) {
      console.log('   - Profiles exist and are accessible with service role');
      console.log('   - The issue is likely RLS policies blocking regular client access');
      console.log('   - Admin panel needs proper authentication or service role access');
    } else {
      console.log('   - No profiles found even with service role');
      console.log('   - This suggests the profiles table is empty or has different data');
    }
    
  } catch (error) {
    console.error('❌ Debug failed:', error);
  }
}

debugDatabaseStructure();
