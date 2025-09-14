# Lens of Truth Database Setup Guide 🎯✨

## Overview
The Lens of Truth feature now has its own completely separate database system, completely independent from the main feed. This ensures data isolation and better performance.

## Database Schema

### Tables Created:
1. **`lens_of_truth_posts`** - Stores all photo posts with metadata
2. **`lens_of_truth_likes`** - Tracks who liked what (prevents duplicate likes)
3. **`lens_of_truth_comments`** - Stores comments on posts
4. **`lens_of_truth_chat_messages`** - Stores live chat messages

### Storage Bucket:
- **`lens-of-truth-images`** - Dedicated storage for Lens of Truth images

## Setup Instructions

### Step 1: Apply Database Migration
1. Go to your Supabase Dashboard
2. Navigate to SQL Editor
3. Copy and paste the contents of `supabase/migrations/20250817000000_create_lens_of_truth_schema.sql`
4. Click "Run" to execute the migration

### Step 2: Verify Setup
After running the migration, you should see:
- ✅ 4 new tables in your database
- ✅ 1 new storage bucket
- ✅ Row Level Security (RLS) policies enabled
- ✅ Automatic triggers for post scoring and counting

### Step 3: Test the Feature
1. Navigate to `/lens-of-truth` in your app
2. Try uploading an image
3. Like/unlike posts
4. Check that data persists after page refresh

## Key Features

### 🔒 Security
- **Row Level Security (RLS)** enabled on all tables
- Users can only modify their own content
- Public read access for viewing posts

### 🚀 Performance
- **Automatic indexing** on frequently queried columns
- **Triggers** for real-time score and count updates
- **Separate storage bucket** for optimal image delivery

### 📊 Smart Scoring
- Posts automatically get scores based on likes (×10) and comments (×5)
- Real-time leaderboard updates
- Badge system ready for future implementation

### 💾 Data Persistence
- **No more dummy data** - everything is stored permanently
- **Image storage** in dedicated Supabase bucket
- **Automatic backups** through Supabase

## Troubleshooting

### "Failed to load posts" Error
- Ensure the migration has been applied
- Check Supabase connection in your environment variables
- Verify RLS policies are active

### Image Upload Issues
- Confirm the `lens-of-truth-images` bucket exists
- Check storage policies are properly configured
- Verify user authentication is working

### Like/Unlike Not Working
- Check the `lens_of_truth_likes` table exists
- Verify RLS policies allow authenticated users to insert/delete
- Check browser console for specific error messages

## Benefits of This Setup

1. **Complete Separation** - Lens of Truth data is completely isolated from main feed
2. **Scalability** - Dedicated tables and storage for better performance
3. **Security** - RLS policies ensure data privacy and integrity
4. **Maintainability** - Clean schema design for easy future enhancements
5. **Performance** - Optimized indexes and triggers for real-time updates

## Next Steps

Once the database is set up:
1. Test all features thoroughly
2. Monitor performance in Supabase dashboard
3. Consider implementing additional features like:
   - Comment system
   - Badge system
   - Advanced analytics
   - Push notifications

---

**Note**: This setup creates a production-ready database system that can handle thousands of users and posts while maintaining excellent performance and security standards.
