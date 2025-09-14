import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function applyChatMediaMigration() {
  console.log('🔧 Applying Chat Media Migration...\n');
  
  try {
    // Check current table structure
    console.log('1. Checking current table structure...');
    const { data: tableInfo, error: tableError } = await supabase
      .from('lens_of_truth_chat_messages')
      .select('*')
      .limit(1);
    
    if (tableError) {
      console.log('❌ Error accessing table:', tableError.message);
      return;
    }
    
    console.log('✅ Table accessible');
    
    // Add media_type column
    console.log('\n2. Adding media_type column...');
    const { error: mediaTypeError } = await supabase.rpc('exec_sql', {
      sql: `
        ALTER TABLE public.lens_of_truth_chat_messages 
        ADD COLUMN IF NOT EXISTS media_type TEXT CHECK (media_type IN ('image', 'video', 'audio', 'document'));
      `
    });
    
    if (mediaTypeError) {
      console.log('⚠️  media_type column might already exist or RPC not available');
      console.log('   Error:', mediaTypeError.message);
    } else {
      console.log('✅ media_type column added');
    }
    
    // Add thumbnail_url column
    console.log('\n3. Adding thumbnail_url column...');
    const { error: thumbnailError } = await supabase.rpc('exec_sql', {
      sql: `
        ALTER TABLE public.lens_of_truth_chat_messages 
        ADD COLUMN IF NOT EXISTS thumbnail_url TEXT;
      `
    });
    
    if (thumbnailError) {
      console.log('⚠️  thumbnail_url column might already exist or RPC not available');
      console.log('   Error:', thumbnailError.message);
    } else {
      console.log('✅ thumbnail_url column added');
    }
    
    // Update existing messages
    console.log('\n4. Updating existing messages...');
    const { error: updateError } = await supabase
      .from('lens_of_truth_chat_messages')
      .update({ media_type: 'text' })
      .is('media_type', null);
    
    if (updateError) {
      console.log('⚠️  Could not update existing messages:', updateError.message);
    } else {
      console.log('✅ Existing messages updated');
    }
    
    // Test the new structure
    console.log('\n5. Testing new structure...');
    const { data: testData, error: testError } = await supabase
      .from('lens_of_truth_chat_messages')
      .select('id, media_type, media_url, thumbnail_url')
      .limit(5);
    
    if (testError) {
      console.log('❌ Test query failed:', testError.message);
    } else {
      console.log('✅ New structure working');
      console.log('   Sample data:', testData);
    }
    
    console.log('\n🎉 Migration completed!');
    console.log('\n📝 Manual steps if RPC failed:');
    console.log('   1. Go to Supabase Dashboard > SQL Editor');
    console.log('   2. Run the SQL commands from the migration file');
    console.log('   3. Or use the Supabase CLI: supabase db reset');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
  }
}

applyChatMediaMigration();
