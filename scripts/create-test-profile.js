import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function createTestProfile() {
  console.log('🔧 Creating Test Profile...\n');
  
  try {
    // Create a test profile with correct columns from the profiles table
    const testProfile = {
      id: '550e8400-e29b-41d4-a716-446655440000', // Valid UUID
      full_name: 'Test User',
      username: 'testuser',
      email: 'test@connectx.com',
      profile_pic_url: '/placeholder.svg',
      gender: 'prefer_not_to_say',
      college_name: 'Test University',
      department: 'Computer Science',
      year_of_study: 3,
      verified: false,
      bio: 'This is a test profile for admin panel testing',
      skills_or_interests: ['Programming', 'Photography'],
      status: 'available',
      theme_skin: 'minimal',
      badges: [],
      profile_views: 0,
      last_active_at: new Date().toISOString(),
      anonymous_nickname: 'TestUser',
      relationship_status: 'single',
      university: 'Test University',
      major: 'Computer Science',
      batch: '2023',
      graduation_year: 2026,
      skills: ['JavaScript', 'React', 'Node.js'],
      interests: ['Technology', 'Music'],
      clubs: ['Tech Club'],
      avatar_url: '/placeholder.svg',
      instagram_url: null,
      linkedin_url: null,
      github_url: null,
      blog_url: null,
      is_verified: false,
      verification_status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    console.log('1. Inserting test profile...');
    const { data, error } = await supabase
      .from('profiles')
      .insert([testProfile])
      .select();
    
    if (error) {
      console.error('❌ Error creating test profile:', error.message);
      
      // Check if it's a duplicate key error
      if (error.message.includes('duplicate key')) {
        console.log('   Profile already exists, trying to update...');
        const { data: updateData, error: updateError } = await supabase
          .from('profiles')
          .update(testProfile)
          .eq('id', testProfile.id)
          .select();
        
        if (updateError) {
          console.error('❌ Update also failed:', updateError.message);
        } else {
          console.log('✅ Test profile updated successfully');
          console.log('   Profile:', updateData);
        }
      }
    } else {
      console.log('✅ Test profile created successfully');
      console.log('   Profile:', data);
    }
    
    // Verify the profile was created
    console.log('\n2. Verifying test profile...');
    const { data: verifyData, error: verifyError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', testProfile.id);
    
    if (verifyError) {
      console.error('❌ Verification failed:', verifyError.message);
    } else {
      console.log('✅ Verification successful');
      console.log(`   Found ${verifyData?.length || 0} profiles`);
      if (verifyData && verifyData.length > 0) {
        console.log('   Test profile details:', verifyData[0]);
      }
    }
    
    console.log('\n🎉 Test profile creation completed!');
    console.log('\n📝 Next steps:');
    console.log('   1. Check the admin panel at /admin/dashboard');
    console.log('   2. You should now see 1 user profile');
    console.log('   3. The admin panel should be working');
    
  } catch (error) {
    console.error('❌ Test profile creation failed:', error);
  }
}

createTestProfile();
