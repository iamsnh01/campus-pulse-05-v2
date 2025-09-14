-- Create the get_threaded_comments function
CREATE OR REPLACE FUNCTION get_threaded_comments(p_post_id UUID)
RETURNS JSON AS $$
BEGIN
  RETURN (
    SELECT COALESCE(json_agg(
      json_build_object(
        'id', c.id,
        'post_id', c.post_id,
        'user_id', c.user_id,
        'content', c.content,
        'created_at', c.created_at,
        'parent_id', c.parent_id,
        'depth', 0,
        'likes_count', 0,
        'dislikes_count', 0,
        'reactions_count', 0,
        'edited', false,
        'children', '[]'::json,
        'user', json_build_object(
          'id', p.id,
          'username', p.username,
          'full_name', p.full_name,
          'avatar_url', p.avatar_url
        )
      )
    ), '[]'::json)
    FROM comments c
    LEFT JOIN profiles p ON c.user_id = p.id
    WHERE c.post_id = p_post_id
    ORDER BY c.created_at DESC
  );
END;
$$ LANGUAGE plpgsql;

-- Create the get_user_comment_reactions function
CREATE OR REPLACE FUNCTION get_user_comment_reactions(p_user_id UUID)
RETURNS JSON AS $$
BEGIN
  RETURN '[]'::json; -- Return empty array for now, as comment reactions table doesn't exist yet
END;
$$ LANGUAGE plpgsql;