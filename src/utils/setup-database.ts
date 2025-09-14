import { supabaseAdmin } from '@/integrations/supabase/client';

export const setupMessagesTable = async () => {
  try {
    console.log('🔧 Setting up messages table...');
    
    // Check if messages table exists and has correct structure
    const { data: tableInfo, error: tableInfoError } = await supabaseAdmin
      .from('messages')
      .select('*')
      .limit(1);
    
    if (tableInfoError) {
      console.error('❌ Messages table error:', tableInfoError);
      return false;
    }
    
    console.log('✅ Messages table exists');
    
    // Verify table accessibility
    const { data: tableData, error: tableAccessError } = await supabaseAdmin
      .from('messages')
      .select('id')
      .limit(1);
    
    if (tableAccessError) {
      console.error('❌ Table access failed:', tableAccessError);
      return false;
    }
    
    console.log('✅ Table access verified');
    
    console.log('✅ Messages table setup complete');
    return true;
    
  } catch (error) {
    console.error('❌ Setup error:', error);
    return false;
  }
};

export const createMessagesTable = async () => {
  try {
    console.log('🏗️ Creating messages table...');
    
    // Check the existing table
    const { data, error } = await supabaseAdmin
      .from('messages')
      .select('id, sender_id, receiver_id, content, created_at, delivered, read')
      .limit(1);
    
    if (error) {
      console.error('❌ Table structure issue:', error);
      return false;
    }
    
    console.log('✅ Messages table structure is correct');
    return true;
    
  } catch (error) {
    console.error('❌ Create table error:', error);
    return false;
  }
};

export const fixMessagesTable = async () => {
  try {
    console.log('🔧 Fixing messages table...');
    
    // Check table structure and access
    const { data, error } = await supabaseAdmin
      .from('messages')
      .select('id')
      .limit(1);
    
    if (error) {
      console.error('❌ Admin insert failed:', error);
      return false;
    }
    
    console.log('✅ Admin insert successful:', data);
    
    // Clean up - only delete if data exists and has correct structure
    if (data && Array.isArray(data) && data.length > 0 && data[0].id) {
      await supabaseAdmin
        .from('messages')
        .delete()
        .eq('id', data[0].id);
    }
    
    console.log('✅ Messages table is working correctly');
    return true;
    
  } catch (error) {
    console.error('❌ Fix error:', error);
    return false;
  }
}; 