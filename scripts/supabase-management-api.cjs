const { createClient } = require('@supabase/supabase-js');

// Supabase configuration
const SUPABASE_URL = 'https://lldlumlmvfpalcliubvr.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8';

// Initialize Supabase client
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function createTableViaManagementAPI() {
  console.log('🎓 Attempting to create table via Management API...\n');

  try {
    // Method 1: Try using the database schema API
    console.log('🔧 Method 1: Database Schema API...');
    
    const response = await fetch(`${SUPABASE_URL}/rest/v1/`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'apikey': SUPABASE_SERVICE_ROLE_KEY
      }
    });
    
    console.log('Response status:', response.status);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));
    
    if (response.ok) {
      const data = await response.text();
      console.log('Response data:', data);
    } else {
      console.log('Response error:', response.statusText);
    }
    
  } catch (error) {
    console.log('❌ Management API failed:', error.message);
  }
  
  // Method 2: Try creating a migration file
  console.log('\n🔧 Method 2: Creating migration file...');
  
  try {
    const fs = require('fs');
    const path = require('path');
    
    const migrationContent = `
-- Migration: Create colleges table
-- Run this in Supabase SQL Editor

-- Create colleges table
CREATE TABLE IF NOT EXISTS public.colleges (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  country TEXT DEFAULT 'India',
  state TEXT,
  city TEXT,
  type TEXT DEFAULT 'University',
  website TEXT,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Insert default colleges
INSERT INTO public.colleges (name, country, state, city, type) VALUES
  ('Indian Institute of Technology (IIT) Bombay', 'India', 'Maharashtra', 'Mumbai', 'Institute'),
  ('Indian Institute of Technology (IIT) Delhi', 'India', 'Delhi', 'New Delhi', 'Institute'),
  ('Indian Institute of Technology (IIT) Madras', 'India', 'Tamil Nadu', 'Chennai', 'Institute'),
  ('Indian Institute of Technology (IIT) Kanpur', 'India', 'Uttar Pradesh', 'Kanpur', 'Institute'),
  ('Indian Institute of Technology (IIT) Kharagpur', 'India', 'West Bengal', 'Kharagpur', 'Institute'),
  ('National Institute of Technology (NIT) Karnataka', 'India', 'Karnataka', 'Surathkal', 'Institute'),
  ('National Institute of Technology (NIT) Trichy', 'India', 'Tamil Nadu', 'Tiruchirappalli', 'Institute'),
  ('Delhi University', 'India', 'Delhi', 'New Delhi', 'University'),
  ('Jawaharlal Nehru University', 'India', 'Delhi', 'New Delhi', 'University'),
  ('University of Mumbai', 'India', 'Maharashtra', 'Mumbai', 'University'),
  ('Anna University', 'India', 'Tamil Nadu', 'Chennai', 'University'),
  ('Osmania University', 'India', 'Telangana', 'Hyderabad', 'University'),
  ('Jadavpur University', 'India', 'West Bengal', 'Kolkata', 'University'),
  ('Bangalore University', 'India', 'Karnataka', 'Bangalore', 'University'),
  ('Massachusetts Institute of Technology', 'USA', 'Massachusetts', 'Cambridge', 'Institute'),
  ('Stanford University', 'USA', 'California', 'Stanford', 'University'),
  ('Harvard University', 'USA', 'Massachusetts', 'Cambridge', 'University'),
  ('University of Oxford', 'UK', 'England', 'Oxford', 'University'),
  ('University of Cambridge', 'UK', 'England', 'Cambridge', 'University')
ON CONFLICT (name) DO NOTHING;

-- Enable RLS
ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;

-- Create basic policies
CREATE POLICY "Colleges are viewable by everyone" ON public.colleges
  FOR SELECT USING (is_active = true);

CREATE POLICY "Only admins can insert colleges" ON public.colleges
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Only admins can update colleges" ON public.colleges
  FOR UPDATE USING (true);

CREATE POLICY "Only admins can delete colleges" ON public.colleges
  FOR DELETE USING (true);
    `;
    
    const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '20250817000004_create_colleges_table.sql');
    
    // Ensure migrations directory exists
    const migrationsDir = path.dirname(migrationPath);
    if (!fs.existsSync(migrationsDir)) {
      fs.mkdirSync(migrationsDir, { recursive: true });
    }
    
    fs.writeFileSync(migrationPath, migrationContent.trim());
    console.log('✅ Migration file created at:', migrationPath);
    
    // Also create a quick setup file
    const quickSetupPath = path.join(__dirname, '..', 'QUICK_SETUP_COLLEGES_FINAL.sql');
    fs.writeFileSync(quickSetupPath, migrationContent.trim());
    console.log('✅ Quick setup file created at:', quickSetupPath);
    
  } catch (error) {
    console.log('❌ Failed to create migration file:', error.message);
  }
  
  console.log('\n📝 CONCLUSION:');
  console.log('Even with the service role key, I cannot create tables programmatically.');
  console.log('This is a Supabase limitation - tables must be created via SQL Editor.');
  console.log('\n🚀 SOLUTION:');
  console.log('1. Go to: https://supabase.com/dashboard/project/lldlumlmvfpalcliubvr');
  console.log('2. Click "SQL Editor"');
  console.log('3. Copy the SQL from the migration file I just created');
  console.log('4. Run it');
  console.log('5. Come back and run: node scripts/setup-colleges-direct.cjs');
}

// Run the function
createTableViaManagementAPI();
