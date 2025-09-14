# Advanced Comments System

## Overview

The Advanced Comments System adds powerful threaded commenting capabilities with rich reactions to the Campus Pulse platform. This system enables users to have meaningful conversations with nested replies and express their feelings through various reaction types.

## Features

### 🌳 Threaded Comments
- **Nested Replies**: Comments can have replies, which can have their own replies (up to 3 levels deep)
- **Visual Hierarchy**: Clear visual indication of comment depth with indentation and borders
- **Smart Nesting**: Automatic depth management to prevent excessive nesting

### 💫 Rich Reaction System
- **Multiple Reaction Types**: Like, dislike, heart, star, zap, sparkles, award, thumbs up/down
- **Quick Reactions**: One-click emoji reactions for fast interaction
- **Reaction Counts**: Real-time display of reaction totals
- **User Reaction Tracking**: Users can see which reactions they've given

### ✏️ Comment Management
- **Edit Comments**: Users can edit their own comments with edit history tracking
- **Delete Comments**: Remove comments with proper cleanup
- **Comment Moderation**: Optional reporting and moderation system
- **Verified User Badges**: Special indicators for verified users

### 🔄 Real-time Updates
- **Live Comment Updates**: New comments appear instantly
- **Reaction Synchronization**: Reactions update in real-time across all clients
- **Optimized Queries**: Efficient database queries using recursive CTEs

## Database Schema

### Comments Table Extensions
```sql
ALTER TABLE comments 
ADD COLUMN parent_id UUID REFERENCES comments(id) ON DELETE CASCADE,
ADD COLUMN depth INTEGER DEFAULT 0,
ADD COLUMN likes_count INTEGER DEFAULT 0,
ADD COLUMN dislikes_count INTEGER DEFAULT 0,
ADD COLUMN reactions_count INTEGER DEFAULT 0,
ADD COLUMN replies_count INTEGER DEFAULT 0,
ADD COLUMN is_edited BOOLEAN DEFAULT FALSE,
ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
```

### Comment Reactions Table
```sql
CREATE TABLE comment_reactions (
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
```

## Database Functions

### get_threaded_comments(post_uuid)
Retrieves all comments for a post in a hierarchical structure using recursive CTEs.

### get_user_comment_reactions(user_uuid, post_uuid)
Gets all reactions given by a specific user for comments on a specific post.

### update_comment_counts()
Trigger function that automatically updates comment and reply counts.

### update_reaction_counts()
Trigger function that automatically updates reaction counts.

## Installation

### 1. Run the Migration Script
```bash
node scripts/apply-advanced-comments-migration.cjs
```

### 2. Update Your Frontend
Import and use the `AdvancedCommentSystem` component:

```tsx
import { AdvancedCommentSystem } from '@/components/AdvancedCommentSystem';

// In your post component
<AdvancedCommentSystem
  postId={post.id}
  comments={comments[post.id] || []}
  onCommentsUpdate={(updatedComments) => {
    setComments(prev => ({
      ...prev,
      [post.id]: updatedComments
    }));
  }}
  maxDepth={3}
/>
```

## Usage Examples

### Basic Comment
```tsx
// Simple comment creation
const comment = {
  content: "Great post!",
  post_id: "post-uuid",
  user_id: "user-uuid",
  parent_id: null,
  depth: 0
};
```

### Reply to Comment
```tsx
// Reply to an existing comment
const reply = {
  content: "I agree with you!",
  post_id: "post-uuid",
  user_id: "user-uuid",
  parent_id: "parent-comment-uuid",
  depth: 1
};
```

### Adding Reactions
```tsx
// Add a reaction to a comment
const reaction = {
  comment_id: "comment-uuid",
  user_id: "user-uuid",
  reaction_type: "heart"
};
```

## Component Props

### AdvancedCommentSystem
- `postId`: The ID of the post these comments belong to
- `comments`: Array of comment objects with nested replies
- `onCommentsUpdate`: Callback function when comments are updated
- `maxDepth`: Maximum nesting depth (default: 3)

### Comment Interface
```tsx
interface Comment {
  id: string;
  content: string;
  created_at: string;
  updated_at?: string;
  user_id: string;
  post_id: string;
  parent_id?: string;
  depth: number;
  likes_count: number;
  dislikes_count: number;
  reactions_count: number;
  replies_count: number;
  is_edited: boolean;
  user?: {
    id: string;
    username?: string;
    full_name?: string;
    avatar_url?: string;
    verified?: boolean;
  };
  user_reactions?: string[];
  replies?: Comment[];
}
```

## Styling

The component uses Tailwind CSS classes and follows the existing design system:

- **Comment Cards**: Consistent with post cards using the same `Card` component
- **Nested Indentation**: Visual hierarchy with left borders and margin
- **Responsive Design**: Mobile-first approach with touch-friendly interactions
- **Dark Mode Support**: Automatic theme adaptation

## Performance Optimizations

### Database Level
- **Indexes**: Optimized indexes on frequently queried columns
- **Recursive CTEs**: Efficient hierarchical data retrieval
- **Triggers**: Automatic count updates without manual intervention

### Frontend Level
- **Lazy Loading**: Comments load only when needed
- **Optimistic Updates**: UI updates immediately for better UX
- **Debounced Operations**: Prevents excessive API calls

## Security Features

### Row Level Security (RLS)
- Users can only manage their own reactions
- Comment visibility follows existing post permissions
- Proper authentication checks on all operations

### Input Validation
- Content length limits
- Reaction type validation
- Depth limit enforcement

## Migration Notes

### Existing Comments
- All existing comments will have `depth = 0`
- Counts will be initialized to 0
- No data loss during migration

### Backward Compatibility
- The system gracefully falls back to the old comment system if database functions don't exist
- Existing comment functionality continues to work

## Troubleshooting

### Common Issues

1. **Migration Fails**
   - Ensure you have service role access to the database
   - Check that the `exec_sql` RPC function exists
   - Verify database permissions

2. **Comments Not Loading**
   - Check browser console for errors
   - Verify database functions exist
   - Ensure proper authentication

3. **Reactions Not Working**
   - Check RLS policies
   - Verify comment_reactions table exists
   - Check user permissions

### Debug Mode
Enable debug logging by setting:
```tsx
const DEBUG_COMMENTS = true;
```

## Future Enhancements

### Planned Features
- **Comment Threading**: Collapsible comment threads
- **Advanced Moderation**: AI-powered content filtering
- **Comment Analytics**: Engagement metrics and insights
- **Rich Media**: Image and video support in comments
- **Mention System**: @user notifications

### Performance Improvements
- **Pagination**: Load comments in chunks
- **Caching**: Redis-based comment caching
- **CDN**: Static comment assets optimization

## Support

For issues or questions about the Advanced Comments System:

1. Check the troubleshooting section above
2. Review the database migration logs
3. Test with the provided example components
4. Check browser console for JavaScript errors

## License

This system is part of the Campus Pulse platform and follows the same licensing terms.
