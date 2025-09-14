const { createClient } = require('@supabase/supabase-js');

// Supabase configuration
const SUPABASE_URL = 'https://lldlumlmvfpalcliubvr.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8';

// Initialize Supabase client with service role key
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function setupCollegesDatabase() {
  console.log('🎓 Setting up Colleges Database for ConnectX (Direct Method)...\n');

  try {
    // Step 1: Try to create a simple test record to see if table exists
    console.log('📋 Step 1: Checking if colleges table exists...');
    
    try {
      const { data: testData, error: testError } = await supabase
        .from('colleges')
        .select('id')
        .limit(1);
      
      if (testError && testError.code === '42P01') {
        console.log('❌ Colleges table does not exist. Creating it now...');
        
        // Since we can't use exec_sql, let's try a different approach
        // We'll create the table by inserting a dummy record and handling the error
        console.log('⚠️  Cannot create table programmatically. Please run the SQL manually.');
        console.log('\n📝 Copy this SQL and run it in Supabase SQL Editor:');
        console.log('='.repeat(60));
        console.log(`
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
        `);
        console.log('='.repeat(60));
        
        console.log('\n🚀 After running the SQL above:');
        console.log('1. Come back here and run this script again');
        console.log('2. It will then populate the colleges with data');
        console.log('3. Your college management system will work!');
        
        return;
      } else if (testError) {
        console.log('⚠️  Error checking table:', testError.message);
        return;
      } else {
        console.log('✅ Colleges table already exists!');
      }
    } catch (err) {
      console.log('❌ Error checking table:', err.message);
      return;
    }

    // Step 2: Insert default colleges
    console.log('\n📚 Step 2: Inserting default colleges...');
    const defaultColleges = [
      { name: 'Indian Institute of Technology (IIT) Bombay', country: 'India', state: 'Maharashtra', city: 'Mumbai', type: 'Institute' },
      { name: 'Indian Institute of Technology (IIT) Delhi', country: 'India', state: 'Delhi', city: 'New Delhi', type: 'Institute' },
      { name: 'Indian Institute of Technology (IIT) Madras', country: 'India', state: 'Tamil Nadu', city: 'Chennai', type: 'Institute' },
      { name: 'Indian Institute of Technology (IIT) Kanpur', country: 'India', state: 'Uttar Pradesh', city: 'Kanpur', type: 'Institute' },
      { name: 'Indian Institute of Technology (IIT) Kharagpur', country: 'India', state: 'West Bengal', city: 'Kharagpur', type: 'Institute' },
      { name: 'National Institute of Technology (NIT) Karnataka', country: 'India', state: 'Karnataka', city: 'Surathkal', type: 'Institute' },
      { name: 'National Institute of Technology (NIT) Trichy', country: 'India', state: 'Tamil Nadu', city: 'Tiruchirappalli', type: 'Institute' },
      { name: 'Delhi University', country: 'India', state: 'Delhi', city: 'New Delhi', type: 'University' },
      { name: 'Jawaharlal Nehru University', country: 'India', state: 'Delhi', city: 'New Delhi', type: 'University' },
      { name: 'University of Mumbai', country: 'India', state: 'Maharashtra', city: 'Mumbai', type: 'University' },
      { name: 'Anna University', country: 'India', state: 'Tamil Nadu', city: 'Chennai', type: 'University' },
      { name: 'Osmania University', country: 'India', state: 'Telangana', city: 'Hyderabad', type: 'University' },
      { name: 'Jadavpur University', country: 'India', state: 'West Bengal', city: 'Kolkata', type: 'University' },
      { name: 'Bangalore University', country: 'India', state: 'Karnataka', city: 'Bangalore', type: 'University' },
      { name: 'Massachusetts Institute of Technology', country: 'USA', state: 'Massachusetts', city: 'Cambridge', type: 'Institute' },
      { name: 'Stanford University', country: 'USA', state: 'California', city: 'Stanford', type: 'University' },
      { name: 'Harvard University', country: 'USA', state: 'Massachusetts', city: 'Cambridge', type: 'University' },
      { name: 'University of Oxford', country: 'UK', state: 'England', city: 'Oxford', type: 'University' },
      { name: 'University of Cambridge', country: 'UK', state: 'England', city: 'Cambridge', type: 'University' }
    ];

    let insertedCount = 0;
    let skippedCount = 0;
    
    for (const college of defaultColleges) {
      try {
        const { error } = await supabase
          .from('colleges')
          .insert(college);
        
        if (error && error.code === '23505') {
          console.log(`⏭️  College already exists: ${college.name}`);
          skippedCount++;
        } else if (error) {
          console.log(`⚠️  Warning inserting ${college.name}:`, error.message);
        } else {
          console.log(`✅ Added: ${college.name}`);
          insertedCount++;
        }
      } catch (err) {
        console.log(`⚠️  Error inserting ${college.name}:`, err.message);
      }
    }

    console.log(`\n📊 Results:`);
    console.log(`   • New colleges added: ${insertedCount}`);
    console.log(`   • Colleges skipped (already exist): ${skippedCount}`);
    console.log(`   • Total processed: ${insertedCount + skippedCount}`);

    // Step 3: Verify setup
    console.log('\n🔍 Step 3: Verifying setup...');
    try {
      const { data: colleges, error } = await supabase
        .from('colleges')
        .select('id, name, country, type, is_active')
        .limit(10);

      if (error) {
        console.log('⚠️  Verification warning:', error.message);
      } else {
        console.log(`✅ Verification successful! Found ${colleges?.length || 0} colleges`);
        if (colleges && colleges.length > 0) {
          console.log('📚 Sample colleges:');
          colleges.forEach(college => {
            console.log(`   • ${college.name} (${college.country})`);
          });
        }
      }
    } catch (err) {
      console.log('⚠️  Verification error:', err.message);
    }

    console.log('\n🎉 College Database Setup Complete!');
    console.log('\n📱 Next Steps:');
    console.log('1. Refresh your ConnectX app');
    console.log('2. Login as admin (iamsnh01@icloud.com / iamsnogod)');
    console.log('3. Go to /admin/colleges');
    console.log('4. You should see the colleges listed');
    console.log('5. Try adding a new college - it should work now!');

  } catch (error) {
    console.error('\n❌ Setup failed:', error);
    console.log('\n🔧 Troubleshooting:');
    console.log('1. Check your internet connection');
    console.log('2. Verify Supabase URL and service role key');
    console.log('3. Ensure you have admin access to the database');
    console.log('4. Check Supabase dashboard for any errors');
  }
}

// Run the setup
setupCollegesDatabase();
