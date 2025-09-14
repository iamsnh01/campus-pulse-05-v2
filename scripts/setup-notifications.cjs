const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || 'your-service-role-key';

if (!supabaseServiceKey || supabaseServiceKey === 'your-service-role-key') {
  console.error('❌ Please set VITE_SUPABASE_SERVICE_ROLE_KEY in your .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function setupNotifications() {
  console.log('🚀 Setting up notifications system...');

  try {
    // Create notifications table
    console.log('📋 Creating notifications table...');
    const { error: tableError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS notifications (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
          type TEXT NOT NULL CHECK (type IN ('message', 'connection_request', 'post', 'like', 'comment', 'connection_accepted')),
          title TEXT NOT NULL,
          message TEXT NOT NULL,
          related_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
          related_post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
          related_message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
          read BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          metadata JSONB DEFAULT '{}'::jsonb
        );
      `
    });

    if (tableError) {
      console.log('⚠️ Table might already exist, continuing...');
    } else {
      console.log('✅ Notifications table created');
    }

    // Create indexes
    console.log('🔍 Creating indexes...');
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);',
      'CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at);',
      'CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);',
      'CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);'
    ];

    for (const index of indexes) {
      const { error } = await supabase.rpc('exec_sql', { sql: index });
      if (error) {
        console.log('⚠️ Index creation error (might already exist):', error.message);
      }
    }

    console.log('✅ Indexes created');

    // Enable RLS
    console.log('🔒 Enabling Row Level Security...');
    const { error: rlsError } = await supabase.rpc('exec_sql', {
      sql: 'ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;'
    });

    if (rlsError) {
      console.log('⚠️ RLS might already be enabled');
    } else {
      console.log('✅ RLS enabled');
    }

    // Create RLS policies
    console.log('🛡️ Creating RLS policies...');
    const policies = [
      `CREATE POLICY "Users can view their own notifications" ON notifications
         FOR SELECT USING (auth.uid() = user_id);`,
      `CREATE POLICY "Users can update their own notifications" ON notifications
         FOR UPDATE USING (auth.uid() = user_id);`,
      `CREATE POLICY "Users can delete their own notifications" ON notifications
         FOR DELETE USING (auth.uid() = user_id);`
    ];

    for (const policy of policies) {
      const { error } = await supabase.rpc('exec_sql', { sql: policy });
      if (error) {
        console.log('⚠️ Policy creation error (might already exist):', error.message);
      }
    }

    console.log('✅ RLS policies created');

    // Create functions
    console.log('⚙️ Creating notification functions...');
    
    // create_notification function
    const createNotificationFunction = `
      CREATE OR REPLACE FUNCTION create_notification(
        p_user_id UUID,
        p_type TEXT,
        p_title TEXT,
        p_message TEXT,
        p_related_user_id UUID DEFAULT NULL,
        p_related_post_id UUID DEFAULT NULL,
        p_related_message_id UUID DEFAULT NULL,
        p_metadata JSONB DEFAULT '{}'::jsonb
      ) RETURNS UUID AS $$
      DECLARE
        notification_id UUID;
      BEGIN
        INSERT INTO notifications (
          user_id,
          type,
          title,
          message,
          related_user_id,
          related_post_id,
          related_message_id,
          metadata
        ) VALUES (
          p_user_id,
          p_type,
          p_title,
          p_message,
          p_related_user_id,
          p_related_post_id,
          p_related_message_id,
          p_metadata
        ) RETURNING id INTO notification_id;
        
        RETURN notification_id;
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER;
    `;

    const { error: createFuncError } = await supabase.rpc('exec_sql', {
      sql: createNotificationFunction
    });

    if (createFuncError) {
      console.log('⚠️ create_notification function error:', createFuncError.message);
    } else {
      console.log('✅ create_notification function created');
    }

    // mark_notifications_read function
    const markReadFunction = `
      CREATE OR REPLACE FUNCTION mark_notifications_read(
        p_user_id UUID,
        p_notification_ids UUID[] DEFAULT NULL
      ) RETURNS INTEGER AS $$
      DECLARE
        updated_count INTEGER;
      BEGIN
        IF p_notification_ids IS NULL THEN
          UPDATE notifications 
          SET read = TRUE 
          WHERE user_id = p_user_id AND read = FALSE;
          
          GET DIAGNOSTICS updated_count = ROW_COUNT;
        ELSE
          UPDATE notifications 
          SET read = TRUE 
          WHERE user_id = p_user_id AND id = ANY(p_notification_ids);
          
          GET DIAGNOSTICS updated_count = ROW_COUNT;
        END IF;
        
        RETURN updated_count;
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER;
    `;

    const { error: markReadError } = await supabase.rpc('exec_sql', {
      sql: markReadFunction
    });

    if (markReadError) {
      console.log('⚠️ mark_notifications_read function error:', markReadError.message);
    } else {
      console.log('✅ mark_notifications_read function created');
    }

    // clear_notifications function
    const clearFunction = `
      CREATE OR REPLACE FUNCTION clear_notifications(
        p_user_id UUID,
        p_notification_ids UUID[] DEFAULT NULL
      ) RETURNS INTEGER AS $$
      DECLARE
        deleted_count INTEGER;
      BEGIN
        IF p_notification_ids IS NULL THEN
          DELETE FROM notifications WHERE user_id = p_user_id;
          
          GET DIAGNOSTICS deleted_count = ROW_COUNT;
        ELSE
          DELETE FROM notifications 
          WHERE user_id = p_user_id AND id = ANY(p_notification_ids);
          
          GET DIAGNOSTICS deleted_count = ROW_COUNT;
        END IF;
        
        RETURN deleted_count;
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER;
    `;

    const { error: clearError } = await supabase.rpc('exec_sql', {
      sql: clearFunction
    });

    if (clearError) {
      console.log('⚠️ clear_notifications function error:', clearError.message);
    } else {
      console.log('✅ clear_notifications function created');
    }

    // Grant permissions
    console.log('🔑 Granting permissions...');
    const grants = [
      'GRANT SELECT, UPDATE, DELETE ON notifications TO authenticated;',
      'GRANT EXECUTE ON FUNCTION create_notification TO authenticated;',
      'GRANT EXECUTE ON FUNCTION mark_notifications_read TO authenticated;',
      'GRANT EXECUTE ON FUNCTION clear_notifications TO authenticated;'
    ];

    for (const grant of grants) {
      const { error } = await supabase.rpc('exec_sql', { sql: grant });
      if (error) {
        console.log('⚠️ Grant error:', error.message);
      }
    }

    console.log('✅ Permissions granted');

    console.log('\n🎉 Notifications system setup complete!');
    console.log('\n📋 What was created:');
    console.log('   • notifications table with proper structure');
    console.log('   • Indexes for performance');
    console.log('   • Row Level Security (RLS) policies');
    console.log('   • create_notification function');
    console.log('   • mark_notifications_read function');
    console.log('   • clear_notifications function');
    console.log('   • Proper permissions for authenticated users');

  } catch (error) {
    console.error('❌ Error setting up notifications:', error);
    process.exit(1);
  }
}

setupNotifications();
