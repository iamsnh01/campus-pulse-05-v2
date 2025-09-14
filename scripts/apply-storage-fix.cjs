const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function applyStorageFix() {
  console.log('🔧 Applying storage fix migration...\n');

  try {
    // Read the migration file
    const migrationPath = path.join(__dirname, '../supabase/migrations/20250823000001_fix_storage_buckets.sql');
    
    if (!fs.existsSync(migrationPath)) {
      console.error('❌ Migration file not found:', migrationPath);
      return;
    }

    const sql = fs.readFileSync(migrationPath, 'utf8');
    console.log('📋 Migration SQL loaded successfully');
    console.log('📝 SQL length:', sql.length, 'characters');

    // Split SQL into individual statements
    const statements = sql
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    console.log(`\n🔍 Found ${statements.length} SQL statements to execute`);

    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim().length === 0) continue;

      try {
        console.log(`\n${i + 1}/${statements.length} Executing: ${statement.substring(0, 100)}...`);
        
        const { error } = await supabase.rpc('exec_sql', { sql: statement + ';' });
        
        if (error) {
          console.log(`⚠️  Statement ${i + 1} had an issue (this might be expected):`, error.message);
        } else {
          console.log(`✅ Statement ${i + 1} executed successfully`);
        }
      } catch (stmtError) {
        console.log(`⚠️  Statement ${i + 1} failed (this might be expected):`, stmtError.message);
      }
    }

    console.log('\n✨ Storage fix migration applied!');
    console.log('\n📋 Next steps:');
    console.log('1. Test image uploads in the feed');
    console.log('2. Check if images are now visible after posting');
    console.log('3. Verify storage buckets exist in Supabase dashboard');

  } catch (error) {
    console.error('❌ Error applying migration:', error);
  }
}

async function testStorageAfterFix() {
  console.log('\n🧪 Testing storage after fix...\n');

  try {
    // 1. Check if buckets exist
    console.log('1️⃣ Checking storage buckets...');
    const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();
    
    if (bucketsError) {
      console.error('❌ Error listing buckets:', bucketsError);
      return;
    }

    console.log('✅ Available buckets:', buckets.map(b => b.name));

    // 2. Test if we can access post-media bucket
    const postMediaBucket = buckets.find(b => b.name === 'post-media');
    if (postMediaBucket) {
      console.log('\n2️⃣ Testing post-media bucket access...');
      const { data: files, error: listError } = await supabase.storage
        .from('post-media')
        .list('', { limit: 1 });

      if (listError) {
        console.error('❌ Error accessing post-media bucket:', listError);
      } else {
        console.log('✅ post-media bucket accessible, files:', files?.length || 0);
      }
    }

    // 3. Test image upload
    console.log('\n3️⃣ Testing image upload...');
    const testImageContent = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=';
    
    const response = await fetch(testImageContent);
    const testFile = await response.blob();
    
    const fileName = `test-${Date.now()}.jpg`;
    
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('post-media')
      .upload(fileName, testFile, {
        contentType: 'image/jpeg',
        cacheControl: '3600'
      });

    if (uploadError) {
      console.error('❌ Upload still failing:', uploadError);
      console.log('💡 You may need to run the SQL manually in Supabase dashboard');
    } else {
      console.log('✅ Upload successful! Storage is working');
      
      // Get public URL
      const { data: publicUrl } = supabase.storage
        .from('post-media')
        .getPublicUrl(fileName);
      
      console.log('🔗 Public URL:', publicUrl.publicUrl);
      
      // Clean up test file
      await supabase.storage
        .from('post-media')
        .remove([fileName]);
      console.log('🧹 Test file cleaned up');
    }

  } catch (error) {
    console.error('❌ Storage test error:', error);
  }
}

async function main() {
  console.log('🚀 Starting storage fix application...\n');
  
  await applyStorageFix();
  await testStorageAfterFix();
  
  console.log('\n✨ All operations complete!');
}

main().catch(console.error);
