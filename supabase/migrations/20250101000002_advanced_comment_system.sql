-- Advanced Comment System Migration
-- This migration adds support for threaded comments and reactions

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Add new columns to existing comments table
ALTER TABLE comments 
ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES comments(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS depth INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS likes_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS dislikes_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS reactions_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS replies_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS is_edited BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Create comment_reactions table for storing user reactions
CREATE TABLE IF NOT EXISTS comment_reactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON comments(parent_id);
CREATE INDEX IF NOT EXISTS idx_comments_depth ON comments(depth);
CREATE INDEX IF NOT EXISTS idx_comments_post_id_depth ON comments(post_id, depth);
CREATE INDEX IF NOT EXISTS idx_comment_reactions_comment_id ON comment_reactions(comment_id);
CREATE INDEX IF NOT EXISTS idx_comment_reactions_user_id ON comment_reactions(user_id);
CREATE INDEX IF NOT EXISTS idx_comment_reactions_type ON comment_reactions(reaction_type);

-- Create function to update comment counts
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

-- Create function to update reaction counts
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

-- Create triggers
DROP TRIGGER IF EXISTS trigger_update_comment_counts ON comments;
CREATE TRIGGER trigger_update_comment_counts
    AFTER INSERT OR DELETE ON comments
    FOR EACH ROW EXECUTE FUNCTION update_comment_counts();

DROP TRIGGER IF EXISTS trigger_update_reaction_counts ON comment_reactions;
CREATE TRIGGER trigger_update_reaction_counts
    AFTER INSERT OR DELETE ON comment_reactions
    FOR EACH ROW EXECUTE FUNCTION update_reaction_counts();

-- Create function to get threaded comments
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

-- Create function to get user reactions for comments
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

-- Add RLS policies for comment_reactions table
ALTER TABLE comment_reactions ENABLE ROW LEVEL SECURITY;

-- Users can view all reactions
CREATE POLICY "Users can view comment reactions" ON comment_reactions
    FOR SELECT USING (true);

-- Users can add/remove their own reactions
CREATE POLICY "Users can manage their own reactions" ON comment_reactions
    FOR ALL USING (auth.uid() = user_id);

-- Update existing comments table RLS if needed
-- (Assuming RLS is already enabled on comments table)
-- Add policy for threaded comments if not exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'comments' 
        AND policyname = 'Users can view threaded comments'
    ) THEN
        CREATE POLICY "Users can view threaded comments" ON comments
            FOR SELECT USING (true);
    END IF;
END $$;

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON comment_reactions TO authenticated;
GRANT USAGE ON SEQUENCE comment_reactions_id_seq TO authenticated;

-- Update existing comments to have proper depth values
UPDATE comments 
SET depth = 0 
WHERE depth IS NULL;

-- Update existing comments to have proper counts
UPDATE comments 
SET likes_count = COALESCE(likes_count, 0),
    dislikes_count = COALESCE(dislikes_count, 0),
    reactions_count = COALESCE(reactions_count, 0),
    replies_count = COALESCE(replies_count, 0),
    is_edited = COALESCE(is_edited, FALSE);

-- Create a view for easier comment querying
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

-- Add comment moderation fields (optional)
ALTER TABLE comments 
ADD COLUMN IF NOT EXISTS is_hidden BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS hidden_reason TEXT,
ADD COLUMN IF NOT EXISTS hidden_by UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS hidden_at TIMESTAMP WITH TIME ZONE;

-- Create index for hidden comments
CREATE INDEX IF NOT EXISTS idx_comments_hidden ON comments(is_hidden) WHERE is_hidden = TRUE;

-- Add comment reporting table (optional)
CREATE TABLE IF NOT EXISTS comment_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    comment_id UUID NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
    reporter_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    reason TEXT NOT NULL,
    details TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by UUID REFERENCES auth.users(id),
    UNIQUE(comment_id, reporter_id)
);

-- Create indexes for comment reports
CREATE INDEX IF NOT EXISTS idx_comment_reports_comment_id ON comment_reports(comment_id);
CREATE INDEX IF NOT EXISTS idx_comment_reports_status ON comment_reports(status);
CREATE INDEX IF NOT EXISTS idx_comment_reports_reporter_id ON comment_reports(reporter_id);

-- Enable RLS on comment_reports
ALTER TABLE comment_reports ENABLE ROW LEVEL SECURITY;

-- Users can view all reports
CREATE POLICY "Users can view comment reports" ON comment_reports
    FOR SELECT USING (true);

-- Users can create reports
CREATE POLICY "Users can create comment reports" ON comment_reports
    FOR INSERT WITH CHECK (auth.uid() = reporter_id);

-- Only admins can update report status
CREATE POLICY "Admins can update comment reports" ON comment_reports
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Grant permissions
GRANT SELECT, INSERT ON comment_reports TO authenticated;
GRANT ALL ON comment_reports TO service_role;

-- Create function to get comment statistics
CREATE OR REPLACE FUNCTION get_comment_stats(post_uuid UUID)
RETURNS TABLE (
    total_comments INTEGER,
    top_level_comments INTEGER,
    total_replies INTEGER,
    avg_depth DECIMAL,
    total_reactions INTEGER,
    most_reacted_comment_id UUID,
    most_reacted_count INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*)::INTEGER as total_comments,
        COUNT(*) FILTER (WHERE parent_id IS NULL)::INTEGER as top_level_comments,
        COUNT(*) FILTER (WHERE parent_id IS NOT NULL)::INTEGER as total_replies,
        ROUND(AVG(depth)::DECIMAL, 2) as avg_depth,
        SUM(reactions_count)::INTEGER as total_reactions,
        (SELECT id FROM comments WHERE post_id = post_uuid ORDER BY reactions_count DESC LIMIT 1) as most_reacted_comment_id,
        (SELECT reactions_count FROM comments WHERE post_id = post_uuid ORDER BY reactions_count DESC LIMIT 1) as most_reacted_count
    FROM comments 
    WHERE post_id = post_uuid;
END;
$$ LANGUAGE plpgsql;
