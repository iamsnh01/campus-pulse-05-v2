const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function checkClubAssetsPolicies() {
  try {
    console.log('Checking club-assets bucket policies...');
    
    // Check if bucket exists and its properties
    const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
    
    if (bucketError) {
      console.error('Error listing buckets:', bucketError);
      return;
    }
    
    const clubAssetsBucket = buckets.find(b => b.name === 'club-assets');
    if (!clubAssetsBucket) {
      console.error('club-assets bucket not found!');
      return;
    }
    
    console.log('club-assets bucket found:', clubAssetsBucket);
    
    // Try to list files in the bucket to test access
    const { data: files, error: listError } = await supabase.storage
      .from('club-assets')
      .list('', { limit: 1 });
    
    if (listError) {
      console.error('Error listing files in club-assets:', listError);
    } else {
      console.log('Successfully listed files in club-assets bucket');
    }
    
    // Try to upload a test file to check permissions
    const testContent = 'test file content';
    const testBlob = new Blob([testContent], { type: 'text/plain' });
    const testFile = new File([testBlob], 'test.txt', { type: 'text/plain' });
    
    console.log('Testing upload to club-assets bucket...');
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('club-assets')
      .upload('test-upload.txt', testFile, {
        contentType: 'text/plain',
        upsert: false
      });
    
    if (uploadError) {
      console.error('Upload test failed:', uploadError);
    } else {
      console.log('Upload test successful:', uploadData);
      
      // Clean up test file
      const { error: deleteError } = await supabase.storage
        .from('club-assets')
        .remove(['test-upload.txt']);
      
      if (deleteError) {
        console.log('Could not delete test file:', deleteError);
      } else {
        console.log('Test file cleaned up');
      }
    }
    
  } catch (error) {
    console.error('Unexpected error:', error);
  }
}

checkClubAssetsPolicies();
