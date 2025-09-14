-- Drop the existing function
DROP FUNCTION IF EXISTS get_threaded_comments(uuid);

-- Create a new version that returns table format with user data
CREATE OR REPLACE FUNCTION get_threaded_comments(post_uuid UUID)
RETURNS TABLE (
  id UUID,
  post_id UUID,
  user_id UUID,
  content TEXT,
  created_at TIMESTAMP WITH TIME ZONE,
  parent_id UUID,
  depth INTEGER,
  likes_count INTEGER,
  dislikes_count INTEGER,
  reactions_count INTEGER,
  replies_count INTEGER,
  is_edited BOOLEAN,
  edited BOOLEAN,
  user_username TEXT,
  user_full_name TEXT,
  user_avatar_url TEXT,
  user_verified BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  WITH RECURSIVE comment_tree AS (
    -- Get root level comments
    SELECT 
      c.id,
      c.post_id,
      c.user_id,
      c.content,
      c.created_at,
      c.parent_id,
      COALESCE(c.depth, 0) as depth,
      COALESCE(c.likes_count, 0) as likes_count,
      COALESCE(c.dislikes_count, 0) as dislikes_count,
      COALESCE(c.reactions_count, 0) as reactions_count,
      COALESCE(c.replies_count, 0) as replies_count,
      COALESCE(c.is_edited, false) as is_edited
    FROM comments c
    WHERE c.post_id = post_uuid AND c.parent_id IS NULL
    
    UNION ALL
    
    -- Get nested comments
    SELECT 
      c.id,
      c.post_id,
      c.user_id,
      c.content,
      c.created_at,
      c.parent_id,
      COALESCE(c.depth, ct.depth + 1) as depth,
      COALESCE(c.likes_count, 0) as likes_count,
      COALESCE(c.dislikes_count, 0) as dislikes_count,
      COALESCE(c.reactions_count, 0) as reactions_count,
      COALESCE(c.replies_count, 0) as replies_count,
      COALESCE(c.is_edited, false) as is_edited
    FROM comments c
    INNER JOIN comment_tree ct ON c.parent_id = ct.id
    WHERE c.depth < 5  -- Limit depth to prevent infinite recursion
  )
  SELECT 
    ct.id,
    ct.post_id,
    ct.user_id,
    ct.content,
    ct.created_at,
    ct.parent_id,
    ct.depth,
    ct.likes_count,
    ct.dislikes_count,
    ct.reactions_count,
    ct.replies_count,
    ct.is_edited,
    ct.is_edited as edited,
    COALESCE(p.username, 'Anonymous') as user_username,
    COALESCE(p.full_name, 'Anonymous User') as user_full_name,
    COALESCE(p.avatar_url, '') as user_avatar_url,
    COALESCE(p.verified, false) as user_verified
  FROM comment_tree ct
  LEFT JOIN profiles p ON ct.user_id = p.id
  ORDER BY ct.created_at ASC;
END;
$$ LANGUAGE plpgsql;