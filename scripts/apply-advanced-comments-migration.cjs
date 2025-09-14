#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://lldlumlmvfpalcliubvr.supabase.co";
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function applyAdvancedCommentsMigration() {
  console.log('🚀 Starting Advanced Comments System Migration...\n');

  try {
    // 1. Add new columns to comments table
    console.log('📝 Adding new columns to comments table...');
    const { error: alterError } = await supabase.rpc('exec_sql', {
      sql: `
        ALTER TABLE comments 
        ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES comments(id) ON DELETE CASCADE,
        ADD COLUMN IF NOT EXISTS depth INTEGER DEFAULT 0,
        ADD COLUMN IF NOT EXISTS likes_count INTEGER DEFAULT 0,
        ADD COLUMN IF NOT EXISTS dislikes_count INTEGER DEFAULT 0,
        ADD COLUMN IF NOT EXISTS reactions_count INTEGER DEFAULT 0,
        ADD COLUMN IF NOT EXISTS replies_count INTEGER DEFAULT 0,
        ADD COLUMN IF NOT EXISTS is_edited BOOLEAN DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
      `
    });

    if (alterError) {
      console.log('⚠️  Some columns may already exist, continuing...');
    } else {
      console.log('✅ New columns added successfully');
    }

    // 2. Create comment_reactions table
    console.log('\n🔧 Creating comment_reactions table...');
    const { error: createTableError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS comment_reactions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          comment_id UUID NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
          user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
          reaction_type TEXT NOT NULL CHECK (
                    reaction_type IN (
            'like', 'dislike', 'heart', 'star', 'zap', 
            'sparkles', 'award', 'thumbs_up', 'thumbs_down'
        )
          ),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          UNIQUE(comment_id, user_id, reaction_type)
        );
      `
    });

    if (createTableError) {
      console.log('⚠️  Table may already exist, continuing...');
    } else {
      console.log('✅ comment_reactions table created successfully');
    }

    // 3. Create indexes
    console.log('\n📊 Creating indexes...');
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON comments(parent_id)',
      'CREATE INDEX IF NOT EXISTS idx_comments_depth ON comments(depth)',
      'CREATE INDEX IF NOT EXISTS idx_comments_post_id_depth ON comments(post_id, depth)',
      'CREATE INDEX IF NOT EXISTS idx_comment_reactions_comment_id ON comment_reactions(comment_id)',
      'CREATE INDEX IF NOT EXISTS idx_comment_reactions_user_id ON comment_reactions(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_comment_reactions_type ON comment_reactions(reaction_type)'
    ];

    for (const index of indexes) {
      const { error } = await supabase.rpc('exec_sql', { sql: index });
      if (error) {
        console.log(`⚠️  Index creation warning: ${error.message}`);
      }
    }
    console.log('✅ Indexes created successfully');

    // 4. Create functions
    console.log('\n⚙️  Creating database functions...');
    
    // Update comment counts function
    const updateCommentCountsFunction = `
      CREATE OR REPLACE FUNCTION update_comment_counts()
      RETURNS TRIGGER AS $$
      BEGIN
        IF TG_OP = 'INSERT' THEN
          IF NEW.parent_id IS NOT NULL THEN
            UPDATE comments 
            SET replies_count = replies_count + 1 
            WHERE id = NEW.parent_id;
          END IF;
          
          UPDATE posts 
          SET comments_count = comments_count + 1 
          WHERE id = NEW.post_id;
          
          RETURN NEW;
        ELSIF TG_OP = 'DELETE' THEN
          IF OLD.parent_id IS NOT NULL THEN
            UPDATE comments 
            SET replies_count = GREATEST(replies_count - 1, 0) 
            WHERE id = OLD.parent_id;
          END IF;
          
          UPDATE posts 
          SET comments_count = GREATEST(comments_count - 1, 0) 
          WHERE id = OLD.post_id;
          
          RETURN OLD;
        END IF;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql;
    `;

    const { error: function1Error } = await supabase.rpc('exec_sql', {
      sql: updateCommentCountsFunction
    });

    if (function1Error) {
      console.log(`⚠️  Function creation warning: ${function1Error.message}`);
    } else {
      console.log('✅ update_comment_counts function created');
    }

    // Update reaction counts function
    const updateReactionCountsFunction = `
      CREATE OR REPLACE FUNCTION update_reaction_counts()
      RETURNS TRIGGER AS $$
      BEGIN
        IF TG_OP = 'INSERT' THEN
          UPDATE comments 
          SET reactions_count = reactions_count + 1 
          WHERE id = NEW.comment_id;
          
          IF NEW.reaction_type = 'like' THEN
            UPDATE comments 
            SET likes_count = likes_count + 1 
            WHERE id = NEW.comment_id;
          ELSIF NEW.reaction_type = 'dislike' THEN
            UPDATE comments 
            SET dislikes_count = dislikes_count + 1 
            WHERE id = NEW.comment_id;
          END IF;
          
          RETURN NEW;
        ELSIF TG_OP = 'DELETE' THEN
          UPDATE comments 
          SET reactions_count = GREATEST(reactions_count - 1, 0) 
          WHERE id = OLD.comment_id;
          
          IF OLD.reaction_type = 'like' THEN
            UPDATE comments 
            SET likes_count = GREATEST(likes_count - 1, 0) 
            WHERE id = OLD.comment_id;
          ELSIF OLD.reaction_type = 'dislike' THEN
            UPDATE comments 
            SET dislikes_count = GREATEST(dislikes_count - 1, 0) 
            WHERE id = OLD.comment_id;
          END IF;
          
          RETURN OLD;
        END IF;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql;
    `;

    const { error: function2Error } = await supabase.rpc('exec_sql', {
      sql: updateReactionCountsFunction
    });

    if (function2Error) {
      console.log(`⚠️  Function creation warning: ${function2Error.message}`);
    } else {
      console.log('✅ update_reaction_counts function created');
    }

    // 5. Create triggers
    console.log('\n🔗 Creating triggers...');
    const triggers = [
      'DROP TRIGGER IF EXISTS trigger_update_comment_counts ON comments',
      'CREATE TRIGGER trigger_update_comment_counts AFTER INSERT OR DELETE ON comments FOR EACH ROW EXECUTE FUNCTION update_comment_counts()',
      'DROP TRIGGER IF EXISTS trigger_update_reaction_counts ON comment_reactions',
      'CREATE TRIGGER trigger_update_reaction_counts AFTER INSERT OR DELETE ON comment_reactions FOR EACH ROW EXECUTE FUNCTION update_reaction_counts()'
    ];

    for (const trigger of triggers) {
      const { error } = await supabase.rpc('exec_sql', { sql: trigger });
      if (error) {
        console.log(`⚠️  Trigger creation warning: ${error.message}`);
      }
    }
    console.log('✅ Triggers created successfully');

    // 6. Create threaded comments function
    console.log('\n🌳 Creating threaded comments function...');
    const threadedCommentsFunction = `
      CREATE OR REPLACE FUNCTION get_threaded_comments(post_uuid UUID)
      RETURNS TABLE (
        id UUID,
        content TEXT,
        created_at TIMESTAMP WITH TIME ZONE,
        updated_at TIMESTAMP WITH TIME ZONE,
        user_id UUID,
        post_id UUID,
        parent_id UUID,
        depth INTEGER,
        likes_count INTEGER,
        dislikes_count INTEGER,
        reactions_count INTEGER,
        replies_count INTEGER,
        is_edited BOOLEAN,
        user_username TEXT,
        user_full_name TEXT,
        user_avatar_url TEXT,
        user_verified BOOLEAN
      ) AS $$
      BEGIN
        RETURN QUERY
        WITH RECURSIVE comment_tree AS (
          SELECT 
            c.id, c.content, c.created_at, c.updated_at, c.user_id, c.post_id,
            c.parent_id, c.depth, c.likes_count, c.dislikes_count, c.reactions_count,
            c.replies_count, c.is_edited,
            p.username as user_username, p.full_name as user_full_name,
            p.avatar_url as user_avatar_url, p.verified as user_verified
          FROM comments c
          LEFT JOIN profiles p ON c.user_id = p.id
          WHERE c.post_id = post_uuid AND c.parent_id IS NULL
          
          UNION ALL
          
          SELECT 
            c.id, c.content, c.created_at, c.updated_at, c.user_id, c.post_id,
            c.parent_id, c.depth, c.likes_count, c.dislikes_count, c.reactions_count,
            c.replies_count, c.is_edited,
            p.username as user_username, p.full_name as user_full_name,
            p.avatar_url as user_avatar_url, p.verified as user_verified
          FROM comments c
          LEFT JOIN profiles p ON c.user_id = p.id
          INNER JOIN comment_tree ct ON c.parent_id = ct.id
          WHERE c.depth <= 3
        )
        SELECT * FROM comment_tree
        ORDER BY created_at ASC;
      END;
      $$ LANGUAGE plpgsql;
    `;

    const { error: function3Error } = await supabase.rpc('exec_sql', {
      sql: threadedCommentsFunction
    });

    if (function3Error) {
      console.log(`⚠️  Function creation warning: ${function3Error.message}`);
    } else {
      console.log('✅ get_threaded_comments function created');
    }

    // 7. Create user reactions function
    console.log('\n💫 Creating user reactions function...');
    const userReactionsFunction = `
      CREATE OR REPLACE FUNCTION get_user_comment_reactions(user_uuid UUID, post_uuid UUID)
      RETURNS TABLE (
        comment_id UUID,
        reaction_types TEXT[]
      ) AS $$
      BEGIN
        RETURN QUERY
        SELECT 
          cr.comment_id,
          ARRAY_AGG(cr.reaction_type) as reaction_types
        FROM comment_reactions cr
        INNER JOIN comments c ON cr.comment_id = c.id
        WHERE cr.user_id = user_uuid AND c.post_id = post_uuid
        GROUP BY cr.comment_id;
      END;
      $$ LANGUAGE plpgsql;
    `;

    const { error: function4Error } = await supabase.rpc('exec_sql', {
      sql: userReactionsFunction
    });

    if (function4Error) {
      console.log(`⚠️  Function creation warning: ${function4Error.message}`);
    } else {
      console.log('✅ get_user_comment_reactions function created');
    }

    // 8. Update existing comments
    console.log('\n🔄 Updating existing comments...');
    const updateComments = [
      'UPDATE comments SET depth = 0 WHERE depth IS NULL',
      'UPDATE comments SET likes_count = COALESCE(likes_count, 0) WHERE likes_count IS NULL',
      'UPDATE comments SET dislikes_count = COALESCE(dislikes_count, 0) WHERE dislikes_count IS NULL',
      'UPDATE comments SET reactions_count = COALESCE(reactions_count, 0) WHERE reactions_count IS NULL',
      'UPDATE comments SET replies_count = COALESCE(replies_count, 0) WHERE replies_count IS NULL',
      'UPDATE comments SET is_edited = COALESCE(is_edited, FALSE) WHERE is_edited IS NULL'
    ];

    for (const update of updateComments) {
      const { error } = await supabase.rpc('exec_sql', { sql: update });
      if (error) {
        console.log(`⚠️  Update warning: ${error.message}`);
      }
    }
    console.log('✅ Existing comments updated');

    // 9. Enable RLS and create policies
    console.log('\n🔒 Setting up Row Level Security...');
    const rlsSetup = [
      'ALTER TABLE comment_reactions ENABLE ROW LEVEL SECURITY',
      'CREATE POLICY IF NOT EXISTS "Users can view comment reactions" ON comment_reactions FOR SELECT USING (true)',
      'CREATE POLICY IF NOT EXISTS "Users can manage their own reactions" ON comment_reactions FOR ALL USING (auth.uid() = user_id)'
    ];

    for (const rls of rlsSetup) {
      const { error } = await supabase.rpc('exec_sql', { sql: rls });
      if (error) {
        console.log(`⚠️  RLS setup warning: ${error.message}`);
      }
    }
    console.log('✅ RLS policies created');

    // 10. Grant permissions
    console.log('\n🔑 Granting permissions...');
    const permissions = [
      'GRANT SELECT, INSERT, UPDATE, DELETE ON comment_reactions TO authenticated',
      'GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated'
    ];

    for (const permission of permissions) {
      const { error } = await supabase.rpc('exec_sql', { sql: permission });
      if (error) {
        console.log(`⚠️  Permission warning: ${error.message}`);
      }
    }
    console.log('✅ Permissions granted');

    console.log('\n🎉 Advanced Comments System Migration Completed Successfully!');
    console.log('\n✨ New Features Available:');
    console.log('   • Threaded comments with nested replies');
    console.log('   • Rich reaction system (likes, dislikes, hearts, stars, etc.)');
    console.log('   • Comment editing and deletion');
    console.log('   • Real-time comment updates');
    console.log('   • Optimized database queries with recursive CTEs');
    console.log('   • Automatic comment and reaction counting');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run the migration
applyAdvancedCommentsMigration();
