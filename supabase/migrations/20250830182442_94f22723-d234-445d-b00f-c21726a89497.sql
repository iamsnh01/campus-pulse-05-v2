-- Drop existing functions if they exist
DROP FUNCTION IF EXISTS get_threaded_comments(uuid);
DROP FUNCTION IF EXISTS get_user_comment_reactions(uuid);

-- Create the get_threaded_comments function
CREATE OR REPLACE FUNCTION get_threaded_comments(p_post_id UUID)
RETURNS JSONB AS $$
BEGIN
  RETURN COALESCE(
    (SELECT jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'post_id', c.post_id,
        'user_id', c.user_id,
        'content', c.content,
        'created_at', c.created_at,
        'parent_id', c.parent_id,
        'depth', COALESCE(c.depth, 0),
        'likes_count', COALESCE(c.likes_count, 0),
        'dislikes_count', COALESCE(c.dislikes_count, 0),
        'reactions_count', COALESCE(c.reactions_count, 0),
        'edited', COALESCE(c.is_edited, false),
        'children', '[]'::jsonb,
        'user', jsonb_build_object(
          'id', p.id,
          'username', p.username,
          'full_name', p.full_name,
          'avatar_url', p.avatar_url
        )
      )
    )
    FROM comments c
    LEFT JOIN profiles p ON c.user_id = p.id
    WHERE c.post_id = p_post_id
    ORDER BY c.created_at DESC),
    '[]'::jsonb
  );
END;
$$ LANGUAGE plpgsql;

-- Create the get_user_comment_reactions function
CREATE OR REPLACE FUNCTION get_user_comment_reactions(p_user_id UUID)
RETURNS JSONB AS $$
BEGIN
  RETURN COALESCE(
    (SELECT jsonb_agg(
      jsonb_build_object(
        'comment_id', cr.comment_id,
        'reaction_type', cr.reaction_type
      )
    )
    FROM comment_reactions cr
    WHERE cr.user_id = p_user_id),
    '[]'::jsonb
  );
END;
$$ LANGUAGE plpgsql;