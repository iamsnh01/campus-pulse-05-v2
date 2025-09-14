#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkCommentsStructure() {
  console.log('🔍 Checking Comments Table Structure...\n');

  try {
    // Check if comments table exists and get its structure
    const { data: tableInfo, error: tableError } = await supabase
      .from('information_schema.columns')
      .select('column_name, data_type, is_nullable, column_default')
      .eq('table_name', 'comments')
      .eq('table_schema', 'public')
      .order('ordinal_position');

    if (tableError) {
      console.error('❌ Error checking table structure:', tableError);
      return;
    }

    console.log('📋 Comments Table Columns:');
    if (tableInfo && tableInfo.length > 0) {
      tableInfo.forEach(col => {
        console.log(`   • ${col.column_name}: ${col.data_type} ${col.is_nullable === 'YES' ? '(nullable)' : '(not null)'} ${col.column_default ? `default: ${col.column_default}` : ''}`);
      });
    } else {
      console.log('   No columns found');
    }

    // Check if comment_reactions table exists
    console.log('\n🔍 Checking Comment Reactions Table...');
    const { data: reactionsTableInfo, error: reactionsError } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_name', 'comment_reactions')
      .eq('table_schema', 'public');

    if (reactionsError) {
      console.error('❌ Error checking reactions table:', reactionsError);
    } else if (reactionsTableInfo && reactionsTableInfo.length > 0) {
      console.log('✅ comment_reactions table exists');
    } else {
      console.log('❌ comment_reactions table does not exist');
    }

    // Check if functions exist
    console.log('\n🔍 Checking Database Functions...');
    const { data: functions, error: functionsError } = await supabase
      .from('information_schema.routines')
      .select('routine_name, routine_type')
      .eq('routine_schema', 'public')
      .in('routine_name', ['get_threaded_comments', 'get_user_comment_reactions', 'update_comment_counts', 'update_reaction_counts']);

    if (functionsError) {
      console.error('❌ Error checking functions:', functionsError);
    } else if (functions && functions.length > 0) {
      console.log('✅ Found functions:');
      functions.forEach(func => {
        console.log(`   • ${func.routine_name} (${func.routine_type})`);
      });
    } else {
      console.log('❌ No required functions found');
    }

    // Check if triggers exist
    console.log('\n🔍 Checking Triggers...');
    const { data: triggers, error: triggersError } = await supabase
      .from('information_schema.triggers')
      .select('trigger_name, event_manipulation, action_timing')
      .eq('trigger_schema', 'public')
      .eq('event_object_table', 'comments');

    if (triggersError) {
      console.error('❌ Error checking triggers:', triggersError);
    } else if (triggers && triggers.length > 0) {
      console.log('✅ Found triggers:');
      triggers.forEach(trigger => {
        console.log(`   • ${trigger.trigger_name}: ${trigger.action_timing} ${trigger.event_manipulation}`);
      });
    } else {
      console.log('❌ No triggers found on comments table');
    }

    // Check sample comment data
    console.log('\n🔍 Checking Sample Comment Data...');
    const { data: sampleComments, error: sampleError } = await supabase
      .from('comments')
      .select('*')
      .limit(3);

    if (sampleError) {
      console.error('❌ Error fetching sample comments:', sampleError);
    } else if (sampleComments && sampleComments.length > 0) {
      console.log('✅ Sample comment structure:');
      const sample = sampleComments[0];
      Object.keys(sample).forEach(key => {
        console.log(`   • ${key}: ${sample[key]} (${typeof sample[key]})`);
      });
    } else {
      console.log('❌ No comments found in table');
    }

    console.log('\n📊 Summary:');
    const hasParentId = tableInfo?.some(col => col.column_name === 'parent_id');
    const hasDepth = tableInfo?.some(col => col.column_name === 'depth');
    const hasReactionsTable = reactionsTableInfo && reactionsTableInfo.length > 0;
    const hasFunctions = functions && functions.length > 0;
    const hasTriggers = triggers && triggers.length > 0;

    console.log(`   • parent_id column: ${hasParentId ? '✅' : '❌'}`);
    console.log(`   • depth column: ${hasDepth ? '✅' : '❌'}`);
    console.log(`   • comment_reactions table: ${hasReactionsTable ? '✅' : '❌'}`);
    console.log(`   • Required functions: ${hasFunctions ? '✅' : '❌'}`);
    console.log(`   • Triggers: ${hasTriggers ? '✅' : '❌'}`);

    if (!hasParentId || !hasDepth || !hasReactionsTable || !hasFunctions || !hasTriggers) {
      console.log('\n⚠️  Database migration is required!');
      console.log('   Run the SQL migration script in your Supabase SQL editor.');
    } else {
      console.log('\n🎉 Database is properly configured for advanced comments!');
    }

  } catch (error) {
    console.error('❌ Error during structure check:', error);
  }
}

// Run the check
checkCommentsStructure();
