-- Fix User Data Format in get_threaded_comments Function
-- This script updates the function to return user data in the correct format

-- Drop the existing function
DROP FUNCTION IF EXISTS get_threaded_comments(UUID);

-- Recreate the function with proper user data format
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
            COALESCE(p.username, 'Anonymous') as user_username, 
            COALESCE(p.full_name, 'Anonymous User') as user_full_name,
            COALESCE(p.avatar_url, '') as user_avatar_url, 
            COALESCE(p.verified, FALSE) as user_verified
        FROM comments c
        LEFT JOIN profiles p ON c.user_id = p.id
        WHERE c.post_id = post_uuid AND c.parent_id IS NULL
        
        UNION ALL
        
        -- Recursive case: replies
        SELECT 
            c.id, c.content, c.created_at, c.updated_at, c.user_id, c.post_id,
            c.parent_id, c.depth, c.likes_count, c.dislikes_count, c.reactions_count,
            c.replies_count, c.is_edited,
            COALESCE(p.username, 'Anonymous') as user_username, 
            COALESCE(p.full_name, 'Anonymous User') as user_full_name,
            COALESCE(p.avatar_url, '') as user_avatar_url, 
            COALESCE(p.verified, FALSE) as user_verified
        FROM comments c
        LEFT JOIN profiles p ON c.user_id = p.id
        INNER JOIN comment_tree ct ON c.parent_id = ct.id
        WHERE c.depth <= 3  -- Limit nesting depth
    )
    SELECT * FROM comment_tree
    ORDER BY created_at ASC;
END;
$$ LANGUAGE plpgsql;

-- Also update the direct SQL migration file
-- Update the direct SQL migration file
