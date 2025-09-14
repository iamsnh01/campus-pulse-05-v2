# Club Media Storage Setup Guide

## Overview
To enable clubs to share photos and videos with the ConnectX community, you need to set up a Supabase storage bucket.

## Step 1: Create Storage Bucket
1. Go to your Supabase project dashboard
2. Navigate to **Storage** → **Buckets**
3. Click **Create a new bucket**
4. Set the following:
   - **Name**: `club-media`
   - **Public bucket**: ✅ Check this (allows public access to media)
   - **File size limit**: `100MB` (or your preferred limit)
   - **Allowed MIME types**: `image/*,video/*`

## Step 2: Configure RLS Policies
1. Go to **Storage** → **Policies**
2. Find the `club-media` bucket
3. Add the following policies:

### Policy 1: Allow Club Managers to Upload
```sql
-- Name: "Allow club managers to upload media"
-- Operation: INSERT
-- Target roles: authenticated
-- Policy definition:
(auth.role() = 'authenticated') AND (
  EXISTS (
    SELECT 1 FROM public.club_members 
    WHERE user_id = auth.uid() 
    AND club_id = (string_to_array(storage.foldername(name), '/')[2])::uuid
    AND role IN ('owner', 'admin', 'moderator')
  )
)
```

### Policy 2: Allow Public Access to Media
```sql
-- Name: "Allow public access to club media"
-- Operation: SELECT
-- Target roles: anon, authenticated
-- Policy definition:
true
```

## Step 3: Test the Setup
1. Create a club post with media
2. Verify the media uploads successfully
3. Check that the media is accessible publicly

## Supported File Types
- **Images**: JPG, PNG, GIF, WebP
- **Videos**: MP4, MOV, AVI, WebM
- **Max file size**: 100MB (configurable)

## Security Notes
- Only club managers (owner, admin, moderator) can upload media
- All media is publicly accessible (for community sharing)
- Media is organized by club ID in folders
- File names are randomized to prevent conflicts

## Troubleshooting
- **Upload fails**: Check RLS policies and bucket permissions
- **Media not displaying**: Verify bucket is public and policies allow SELECT
- **File size errors**: Adjust bucket file size limit
- **MIME type errors**: Check allowed MIME types in bucket settings
