#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';

// Supabase configuration
const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const setupTables = async () => {
  console.log('🔧 Setting up colleges and branches tables...\n');

  try {
    // First, let's check if tables already exist
    console.log('🔍 Checking if tables exist...');
    
    const { data: existingColleges, error: collegesCheckError } = await supabase
      .from('colleges')
      .select('count')
      .limit(1);
    
    if (!collegesCheckError) {
      console.log('✅ Colleges table already exists');
      
      // Check if we have data
      const { data: colleges, error: fetchError } = await supabase
        .from('colleges')
        .select('*')
        .limit(5);
      
      if (!fetchError && colleges && colleges.length > 0) {
        console.log(`✅ Found ${colleges.length} colleges in database`);
        colleges.forEach(college => {
          console.log(`  - ${college.name}`);
        });
        return;
      }
    }
    
    console.log('📊 Tables need to be created or populated...');
    
    // Insert default colleges
    const defaultColleges = [
      {
        name: 'Methodist College of Engineering and Technology',
        short_name: 'MCET',
        location: 'Hyderabad, Telangana',
        type: 'college'
      },
      {
        name: 'Indian Institute of Technology',
        short_name: 'IIT',
        location: 'Multiple Locations',
        type: 'institute'
      },
      {
        name: 'National Institute of Technology',
        short_name: 'NIT',
        location: 'Multiple Locations',
        type: 'institute'
      },
      {
        name: 'Delhi Technological University',
        short_name: 'DTU',
        location: 'Delhi',
        type: 'university'
      },
      {
        name: 'Vellore Institute of Technology',
        short_name: 'VIT',
        location: 'Vellore, Tamil Nadu',
        type: 'institute'
      }
    ];
    
    console.log('📝 Inserting default colleges...');
    const { data: insertedColleges, error: insertError } = await supabase
      .from('colleges')
      .insert(defaultColleges)
      .select();
    
    if (insertError) {
      console.error('❌ Error inserting colleges:', insertError.message);
      return;
    }
    
    console.log(`✅ Inserted ${insertedColleges?.length || 0} colleges`);
    
    // Insert branches for Methodist College
    const mCetCollege = insertedColleges?.find(c => c.name === 'Methodist College of Engineering and Technology');
    if (mCetCollege) {
      const mCetBranches = [
        { college_id: mCetCollege.id, name: 'Computer Science and Engineering', short_name: 'CSE', degree_type: 'bachelor', duration_years: 4 },
        { college_id: mCetCollege.id, name: 'Electronics and Communication Engineering', short_name: 'ECE', degree_type: 'bachelor', duration_years: 4 },
        { college_id: mCetCollege.id, name: 'Mechanical Engineering', short_name: 'ME', degree_type: 'bachelor', duration_years: 4 },
        { college_id: mCetCollege.id, name: 'Civil Engineering', short_name: 'CE', degree_type: 'bachelor', duration_years: 4 },
        { college_id: mCetCollege.id, name: 'Electrical and Electronics Engineering', short_name: 'EEE', degree_type: 'bachelor', duration_years: 4 },
        { college_id: mCetCollege.id, name: 'Information Technology', short_name: 'IT', degree_type: 'bachelor', duration_years: 4 },
        { college_id: mCetCollege.id, name: 'Aerospace Engineering', short_name: 'AE', degree_type: 'bachelor', duration_years: 4 },
        { college_id: mCetCollege.id, name: 'Biotechnology', short_name: 'BT', degree_type: 'bachelor', duration_years: 4 }
      ];
      
      console.log('📝 Inserting branches for Methodist College...');
      const { data: insertedBranches, error: branchesError } = await supabase
        .from('branches')
        .insert(mCetBranches)
        .select();
      
      if (branchesError) {
        console.error('❌ Error inserting branches:', branchesError.message);
      } else {
        console.log(`✅ Inserted ${insertedBranches?.length || 0} branches for Methodist College`);
      }
    }
    
    // Insert common branches for other colleges
    const otherColleges = insertedColleges?.filter(c => c.name !== 'Methodist College of Engineering and Technology') || [];
    const commonBranches = [
      { name: 'Computer Science and Engineering', short_name: 'CSE', degree_type: 'bachelor', duration_years: 4 },
      { name: 'Electronics and Communication Engineering', short_name: 'ECE', degree_type: 'bachelor', duration_years: 4 },
      { name: 'Mechanical Engineering', short_name: 'ME', degree_type: 'bachelor', duration_years: 4 },
      { name: 'Civil Engineering', short_name: 'CE', degree_type: 'bachelor', duration_years: 4 },
      { name: 'Electrical and Electronics Engineering', short_name: 'EEE', degree_type: 'bachelor', duration_years: 4 },
      { name: 'Information Technology', short_name: 'IT', degree_type: 'bachelor', duration_years: 4 }
    ];
    
    for (const college of otherColleges) {
      const branchesForCollege = commonBranches.map(branch => ({
        ...branch,
        college_id: college.id
      }));
      
      const { error: branchesError } = await supabase
        .from('branches')
        .insert(branchesForCollege);
      
      if (branchesError) {
        console.error(`❌ Error inserting branches for ${college.name}:`, branchesError.message);
      } else {
        console.log(`✅ Inserted branches for ${college.name}`);
      }
    }
    
    console.log('\n🎉 Setup completed successfully!');
    console.log('\n📋 Summary:');
    console.log(`- Created ${insertedColleges?.length || 0} colleges`);
    console.log('- Added branches for all colleges');
    console.log('- Methodist College has 8 specialized branches');
    console.log('- Other colleges have 6 common branches each');
    
  } catch (error) {
    console.error('❌ Setup failed:', error);
    process.exit(1);
  }
};

// Run the setup
setupTables();
