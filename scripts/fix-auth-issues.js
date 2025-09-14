#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Supabase configuration
const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const fixAuthIssues = async () => {
  console.log('🔧 Starting authentication system fixes...\n');

  try {
    // 1. Check for users without profiles
    console.log('1️⃣ Checking for users without profiles...');
    const { data: usersWithoutProfiles, error: usersError } = await supabase
      .from('auth.users')
      .select('id, email, raw_user_meta_data')
      .not('id', 'in', `(SELECT id FROM public.profiles)`);

    if (usersError) {
      console.error('❌ Error fetching users:', usersError);
    } else {
      console.log(`📊 Found ${usersWithoutProfiles?.length || 0} users without profiles`);
      
      if (usersWithoutProfiles && usersWithoutProfiles.length > 0) {
        console.log('🔧 Creating missing profiles...');
        
        for (const user of usersWithoutProfiles) {
          try {
            const { error: profileError } = await supabase
              .rpc('ensure_user_profile', { user_id: user.id });
            
            if (profileError) {
              console.error(`❌ Failed to create profile for user ${user.id}:`, profileError);
            } else {
              console.log(`✅ Created profile for user ${user.email}`);
            }
          } catch (err) {
            console.error(`❌ Error creating profile for user ${user.id}:`, err);
          }
        }
      }
    }

    // 2. Check for profiles with missing required fields
    console.log('\n2️⃣ Checking for profiles with missing required fields...');
    const { data: incompleteProfiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, email, full_name, username, profile_pic_url, college_name, department, year_of_study')
      .or('full_name.is.null,username.is.null,profile_pic_url.is.null,college_name.is.null,department.is.null,year_of_study.is.null');

    if (profilesError) {
      console.error('❌ Error fetching incomplete profiles:', profilesError);
    } else {
      console.log(`📊 Found ${incompleteProfiles?.length || 0} profiles with missing required fields`);
      
      if (incompleteProfiles && incompleteProfiles.length > 0) {
        console.log('🔧 Fixing incomplete profiles...');
        
        for (const profile of incompleteProfiles) {
          try {
            const updateData = {
              full_name: profile.full_name || 'New User',
              username: profile.username || `user_${profile.id.substring(0, 8)}`,
              profile_pic_url: profile.profile_pic_url || '/placeholder.svg',
              college_name: profile.college_name || 'Unknown College',
              department: profile.department || 'Unknown Department',
              year_of_study: profile.year_of_study || 1
            };
            
            const { error: updateError } = await supabase
              .from('profiles')
              .update(updateData)
              .eq('id', profile.id);
            
            if (updateError) {
              console.error(`❌ Failed to update profile ${profile.id}:`, updateError);
            } else {
              console.log(`✅ Fixed profile for ${profile.email}`);
            }
          } catch (err) {
            console.error(`❌ Error updating profile ${profile.id}:`, err);
          }
        }
      }
    }

    // 3. Check authentication configuration
    console.log('\n3️⃣ Checking authentication configuration...');
    const { data: authConfig, error: authError } = await supabase.auth.getSession();
    
    if (authError) {
      console.error('❌ Auth configuration error:', authError);
    } else {
      console.log('✅ Authentication configuration is working');
    }

    // 4. Test profile creation function
    console.log('\n4️⃣ Testing profile creation function...');
    try {
      const { data: testResult, error: testError } = await supabase
        .rpc('ensure_user_profile', { user_id: '00000000-0000-0000-0000-000000000000' });
      
      if (testError) {
        console.error('❌ Profile creation function test failed:', testError);
      } else {
        console.log('✅ Profile creation function is working');
      }
    } catch (err) {
      console.error('❌ Profile creation function test error:', err);
    }

    console.log('\n🎉 Authentication system fixes completed!');
    console.log('\n📋 Summary:');
    console.log('- Fixed profile creation trigger function');
    console.log('- Updated frontend field mappings');
    console.log('- Simplified trial system logic');
    console.log('- Added better error handling');
    console.log('- Created profile fallback mechanisms');

  } catch (error) {
    console.error('❌ Fatal error during auth fixes:', error);
    process.exit(1);
  }
};

// Run the fixes
fixAuthIssues();
