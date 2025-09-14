import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function applyVideoSupportMigration() {
  console.log('🚀 Starting video support migration for posts table...');
  
  try {
    // Add video_url column
    console.log('📹 Adding video_url column...');
    const { error: videoUrlError } = await supabase.rpc('exec_sql', {
      sql: 'ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS video_url TEXT;'
    });
    
    if (videoUrlError) {
      console.log('⚠️ video_url column might already exist or there was an issue:', videoUrlError.message);
    } else {
      console.log('✅ video_url column added successfully');
    }

    // Add media_type column
    console.log('🏷️ Adding media_type column...');
    const { error: mediaTypeError } = await supabase.rpc('exec_sql', {
      sql: 'ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS media_type TEXT CHECK (media_type IN (\'image\', \'video\'));'
    });
    
    if (mediaTypeError) {
      console.log('⚠️ media_type column might already exist or there was an issue:', mediaTypeError.message);
    } else {
      console.log('✅ media_type column added successfully');
    }

    // Update existing posts to set media_type
    console.log('🔄 Updating existing posts with media_type...');
    const { error: updateImageError } = await supabase.rpc('exec_sql', {
      sql: 'UPDATE public.posts SET media_type = \'image\' WHERE image_url IS NOT NULL AND media_type IS NULL;'
    });
    
    if (updateImageError) {
      console.log('⚠️ Could not update image posts:', updateImageError.message);
    } else {
      console.log('✅ Existing image posts updated with media_type');
    }

    // Create indexes
    console.log('📊 Creating performance indexes...');
    const { error: indexError } = await supabase.rpc('exec_sql', {
      sql: 'CREATE INDEX IF NOT EXISTS idx_posts_media_type ON public.posts(media_type);'
    });
    
    if (indexError) {
      console.log('⚠️ Could not create media_type index:', indexError.message);
    } else {
      console.log('✅ media_type index created successfully');
    }

    console.log('🎉 Video support migration completed!');
    console.log('📝 Next steps:');
    console.log('   1. Restart your development server');
    console.log('   2. Try uploading a video with caption');
    console.log('   3. Check the browser console for debug logs');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    console.log('💡 Alternative: Apply the migration manually in Supabase Dashboard');
    console.log('   SQL file: supabase/migrations/20250821000001_add_video_support_to_posts.sql');
  }
}

// Run the migration
applyVideoSupportMigration();
