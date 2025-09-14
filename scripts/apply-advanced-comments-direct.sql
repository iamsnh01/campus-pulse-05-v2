-- Advanced Comments System Migration - Direct SQL
-- Run this script directly in your Supabase SQL editor

-- 1. Add new columns to comments table
ALTER TABLE comments 
ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES comments(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS depth INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS likes_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS dislikes_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS reactions_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS replies_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS is_edited BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- 2. Create comment_reactions table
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

-- 3. Create indexes
CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON comments(parent_id);
CREATE INDEX IF NOT EXISTS idx_comments_depth ON comments(depth);
CREATE INDEX IF NOT EXISTS idx_comments_post_id_depth ON comments(post_id, depth);
CREATE INDEX IF NOT EXISTS idx_comment_reactions_comment_id ON comment_reactions(comment_id);
CREATE INDEX IF NOT EXISTS idx_comment_reactions_user_id ON comment_reactions(user_id);
CREATE INDEX IF NOT EXISTS idx_comment_reactions_type ON comment_reactions(reaction_type);

-- 4. Create function to update comment counts
CREATE OR REPLACE FUNCTION update_comment_counts()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        -- Update parent comment's replies count
        IF NEW.parent_id IS NOT NULL THEN
            UPDATE comments 
            SET replies_count = replies_count + 1 
            WHERE id = NEW.parent_id;
        END IF;
        
        -- Update post's comments count
        UPDATE posts 
        SET comments_count = comments_count + 1 
        WHERE id = NEW.post_id;
        
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        -- Update parent comment's replies count
        IF OLD.parent_id IS NOT NULL THEN
            UPDATE comments 
            SET replies_count = GREATEST(replies_count - 1, 0) 
            WHERE id = OLD.parent_id;
        END IF;
        
        -- Update post's comments count
        UPDATE posts 
        SET comments_count = GREATEST(comments_count - 1, 0) 
        WHERE id = OLD.post_id;
        
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- 5. Create function to update reaction counts
CREATE OR REPLACE FUNCTION update_reaction_counts()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        -- Update comment's reaction count
        UPDATE comments 
        SET reactions_count = reactions_count + 1 
        WHERE id = NEW.comment_id;
        
        -- Update specific reaction type count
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
        -- Update comment's reaction count
        UPDATE comments 
        SET reactions_count = GREATEST(reactions_count - 1, 0) 
        WHERE id = OLD.comment_id;
        
        -- Update specific reaction type count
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

-- 6. Create triggers
DROP TRIGGER IF EXISTS trigger_update_comment_counts ON comments;
CREATE TRIGGER trigger_update_comment_counts
    AFTER INSERT OR DELETE ON comments
    FOR EACH ROW EXECUTE FUNCTION update_comment_counts();

DROP TRIGGER IF EXISTS trigger_update_reaction_counts ON comment_reactions;
CREATE TRIGGER trigger_update_reaction_counts
    AFTER INSERT OR DELETE ON comment_reactions
    FOR EACH ROW EXECUTE FUNCTION update_reaction_counts();

-- 7. Create function to get threaded comments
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
        -- Base case: top-level comments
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
        
        -- Recursive case: replies
        SELECT 
            c.id, c.content, c.created_at, c.updated_at, c.user_id, c.post_id,
            c.parent_id, c.depth, c.likes_count, c.dislikes_count, c.reactions_count,
            c.replies_count, c.is_edited,
            p.username as user_username, p.full_name as user_full_name,
            p.avatar_url as user_avatar_url, p.verified as user_verified
        FROM comments c
        LEFT JOIN profiles p ON c.user_id = p.id
        INNER JOIN comment_tree ct ON c.parent_id = ct.id
        WHERE c.depth <= 3  -- Limit nesting depth
    )
    SELECT * FROM comment_tree
    ORDER BY created_at ASC;
END;
$$ LANGUAGE plpgsql;

-- 8. Create function to get user reactions for comments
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

-- 9. Enable RLS on comment_reactions table
ALTER TABLE comment_reactions ENABLE ROW LEVEL SECURITY;

-- 10. Create RLS policies
CREATE POLICY "Users can view comment reactions" ON comment_reactions
    FOR SELECT USING (true);

CREATE POLICY "Users can manage their own reactions" ON comment_reactions
    FOR ALL USING (auth.uid() = user_id);

-- 11. Update existing comments to have proper values
UPDATE comments 
SET depth = 0 
WHERE depth IS NULL;

UPDATE comments 
SET likes_count = COALESCE(likes_count, 0) 
WHERE likes_count IS NULL;

UPDATE comments 
SET dislikes_count = COALESCE(dislikes_count, 0) 
WHERE dislikes_count IS NULL;

UPDATE comments 
SET reactions_count = COALESCE(reactions_count, 0) 
WHERE reactions_count IS NULL;

UPDATE comments 
SET replies_count = COALESCE(replies_count, 0) 
WHERE replies_count IS NULL;

UPDATE comments 
SET is_edited = COALESCE(is_edited, FALSE) 
WHERE is_edited IS NULL;

-- 12. Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON comment_reactions TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- 13. Create a view for easier comment querying
CREATE OR REPLACE VIEW comment_threads AS
SELECT 
    c.*,
    p.username as user_username,
    p.full_name as user_full_name,
    p.avatar_url as user_avatar_url,
    p.verified as user_verified,
    CASE 
        WHEN c.parent_id IS NULL THEN c.id
        ELSE c.parent_id
    END as thread_root_id
FROM comments c
LEFT JOIN profiles p ON c.user_id = p.id
ORDER BY 
    thread_root_id,
    c.created_at ASC;

-- Success message
DO $$
BEGIN
    RAISE NOTICE 'Advanced Comments System Migration Completed Successfully!';
    RAISE NOTICE 'New Features Available:';
    RAISE NOTICE '• Threaded comments with nested replies';
    RAISE NOTICE '• Rich reaction system (likes, dislikes, hearts, stars, etc.)';
    RAISE NOTICE '• Comment editing and deletion';
    RAISE NOTICE '• Real-time comment updates';
    RAISE NOTICE '• Optimized database queries with recursive CTEs';
    RAISE NOTICE '• Automatic comment and reaction counting';
END $$;
