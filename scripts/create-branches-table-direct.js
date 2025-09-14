#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function createBranchesTable() {
  console.log('🚀 Creating branches table directly...');

  try {
    // First, let's try to create the table using a simple approach
    console.log('📝 Creating branches table...');
    
    // We'll use the REST API directly to create the table
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'apikey': SUPABASE_SERVICE_ROLE_KEY
      },
      body: JSON.stringify({
        sql: `
          CREATE TABLE IF NOT EXISTS public.branches (
            id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
            college_id UUID NOT NULL REFERENCES public.colleges(id) ON DELETE CASCADE,
            name TEXT NOT NULL,
            short_name TEXT,
            degree_type TEXT NOT NULL DEFAULT 'bachelor',
            duration_years INTEGER NOT NULL DEFAULT 4,
            is_active BOOLEAN NOT NULL DEFAULT true,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
          );
        `
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Error creating table:', errorText);
      return;
    }

    console.log('✅ Branches table created successfully');

    // Now let's add some initial branches
    console.log('📚 Adding initial branches...');

    // Get all colleges
    const { data: colleges, error: collegesError } = await supabase
      .from('colleges')
      .select('id, name')
      .eq('is_active', true);

    if (collegesError) {
      console.error('❌ Error fetching colleges:', collegesError);
      return;
    }

    if (!colleges || colleges.length === 0) {
      console.log('⚠️ No colleges found. Please add colleges first.');
      return;
    }

    console.log(`📚 Found ${colleges.length} colleges. Adding branches...`);

    // Add branches for each college
    for (const college of colleges) {
      console.log(`\n🏫 Adding branches for: ${college.name}`);

      // Check if branches already exist for this college
      const { data: existingBranches, error: existingError } = await supabase
        .from('branches')
        .select('id')
        .eq('college_id', college.id);

      if (existingError) {
        console.error(`❌ Error checking existing branches for ${college.name}:`, existingError);
        continue;
      }

      if (existingBranches && existingBranches.length > 0) {
        console.log(`✅ Branches already exist for ${college.name} (${existingBranches.length} branches)`);
        continue;
      }

      // Define branches based on college type
      let branchesToAdd = [];
      
      if (college.name === 'Methodist College of Engineering and Technology') {
        branchesToAdd = [
          { name: 'Computer Science and Engineering', short_name: 'CSE', degree_type: 'bachelor', duration_years: 4 },
          { name: 'Electronics and Communication Engineering', short_name: 'ECE', degree_type: 'bachelor', duration_years: 4 },
          { name: 'Mechanical Engineering', short_name: 'ME', degree_type: 'bachelor', duration_years: 4 },
          { name: 'Civil Engineering', short_name: 'CE', degree_type: 'bachelor', duration_years: 4 },
          { name: 'Electrical and Electronics Engineering', short_name: 'EEE', degree_type: 'bachelor', duration_years: 4 },
          { name: 'Information Technology', short_name: 'IT', degree_type: 'bachelor', duration_years: 4 },
          { name: 'Aerospace Engineering', short_name: 'AE', degree_type: 'bachelor', duration_years: 4 },
          { name: 'Biotechnology', short_name: 'BT', degree_type: 'bachelor', duration_years: 4 }
        ];
      } else {
        branchesToAdd = [
          { name: 'Computer Science and Engineering', short_name: 'CSE', degree_type: 'bachelor', duration_years: 4 },
          { name: 'Electronics and Communication Engineering', short_name: 'ECE', degree_type: 'bachelor', duration_years: 4 },
          { name: 'Mechanical Engineering', short_name: 'ME', degree_type: 'bachelor', duration_years: 4 },
          { name: 'Civil Engineering', short_name: 'CE', degree_type: 'bachelor', duration_years: 4 },
          { name: 'Electrical and Electronics Engineering', short_name: 'EEE', degree_type: 'bachelor', duration_years: 4 },
          { name: 'Information Technology', short_name: 'IT', degree_type: 'bachelor', duration_years: 4 }
        ];
      }

      // Add branches to database
      const branchesWithCollegeId = branchesToAdd.map(branch => ({
        ...branch,
        college_id: college.id
      }));

      const { error: insertError } = await supabase
        .from('branches')
        .insert(branchesWithCollegeId);

      if (insertError) {
        console.error(`❌ Error adding branches for ${college.name}:`, insertError);
        continue;
      }

      console.log(`✅ Added ${branchesToAdd.length} branches for ${college.name}`);
    }

    console.log('\n🎉 Branches table setup completed successfully!');

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

// Run the setup
createBranchesTable();
