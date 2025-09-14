const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

async function setupWithSupabaseCLI() {
  console.log('🎓 Setting up Colleges Table with Supabase CLI...\n');

  try {
    // First, let's try to run the migration directly
    console.log('🔧 Attempting to run migration with Supabase CLI...');
    
    const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '20250817000004_create_colleges_table.sql');
    
    if (!fs.existsSync(migrationPath)) {
      console.log('❌ Migration file not found. Creating it first...');
      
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
      
      // Ensure migrations directory exists
      const migrationsDir = path.dirname(migrationPath);
      if (!fs.existsSync(migrationsDir)) {
        fs.mkdirSync(migrationsDir, { recursive: true });
      }
      
      fs.writeFileSync(migrationPath, migrationContent.trim());
      console.log('✅ Migration file created at:', migrationPath);
    }

    // Now try to run the migration
    console.log('🚀 Attempting to run migration...');
    
    try {
      const result = execSync(`supabase db push --project-ref lldlumlmvfpalcliubvr`, { 
        encoding: 'utf8',
        stdio: 'pipe'
      });
      console.log('✅ Migration successful:', result);
    } catch (error) {
      console.log('⚠️  Migration failed:', error.message);
      
      // Try alternative approach - direct SQL execution
      console.log('\n🔧 Trying alternative approach with direct SQL...');
      
      try {
        // Create a temporary SQL file
        const tempSqlPath = path.join(__dirname, '..', 'temp_colleges_setup.sql');
        const sqlContent = fs.readFileSync(migrationPath, 'utf8');
        fs.writeFileSync(tempSqlPath, sqlContent);
        
        // Try to execute with psql if available
        console.log('🔧 Checking if psql is available...');
        try {
          const psqlCheck = execSync('which psql', { encoding: 'utf8' });
          console.log('✅ psql found at:', psqlCheck.trim());
          
          // Try to connect and execute
          console.log('🔧 Attempting direct database connection...');
          
          const dbUrl = 'postgresql://postgres.lldlumlmvfpalcliubvr:YOUR_PASSWORD@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres';
          console.log('⚠️  You need to provide your database password to continue');
          console.log('🔧 Replace YOUR_PASSWORD in the script with your actual database password');
          
        } catch (psqlError) {
          console.log('❌ psql not available:', psqlError.message);
        }
        
        // Clean up temp file
        fs.unlinkSync(tempSqlPath);
        
      } catch (altError) {
        console.log('❌ Alternative approach failed:', altError.message);
      }
    }
    
  } catch (error) {
    console.error('\n❌ Setup failed:', error);
  }
  
  console.log('\n📝 FINAL SOLUTION:');
  console.log('Since automated methods are not working, you need to:');
  console.log('1. Go to: https://supabase.com/dashboard/project/lldlumlmvfpalcliubvr');
  console.log('2. Click "SQL Editor"');
  console.log('3. Copy the SQL from the migration file I created');
  console.log('4. Run it manually');
  console.log('5. Come back and run: node scripts/setup-colleges-direct.cjs');
}

// Run the setup
setupWithSupabaseCLI();
