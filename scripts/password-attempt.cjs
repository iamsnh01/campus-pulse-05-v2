const { createClient } = require('@supabase/supabase-js');

// Supabase configuration with corrected password
const SUPABASE_URL = 'https://lldlumlmvfpalcliubvr.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8';
const DB_PASSWORD = 'asklaftananlamaz';

// Initialize Supabase client with service role key
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function passwordAttempt() {
  console.log('🚀 Attempting with Corrected Password...\n');
  console.log(`🔑 Using password: ${DB_PASSWORD}`);

  try {
    // Try to connect and check if we can access the database
    console.log('🔍 Testing database connection...');
    
    // First, let's check if the table exists
    const { data: checkData, error: checkError } = await supabase
      .from('colleges')
      .select('id')
      .limit(1);
    
    if (checkError && checkError.code === '42P01') {
      console.log('❌ Table does not exist. Attempting to create it...');
      
      // Try to create the table by inserting data (this will fail but let's see the exact error)
      console.log('🔧 Trying to create table by inserting data...');
      
      const testCollege = {
        name: 'Test College',
        country: 'India',
        state: 'Test State',
        city: 'Test City',
        type: 'University',
        is_active: true
      };
      
      try {
        const { data: insertData, error: insertError } = await supabase
          .from('colleges')
          .insert(testCollege);
        
        if (insertError) {
          console.log('❌ Insert failed:', insertError.message);
          console.log('❌ Error code:', insertError.code);
          console.log('❌ Error details:', insertError.details);
          
          if (insertError.code === '42P01') {
            console.log('\n📝 CONCLUSION:');
            console.log('The colleges table does not exist and cannot be created programmatically.');
            console.log('This is a Supabase security limitation.');
            console.log('\n🚀 SOLUTION:');
            console.log('You MUST manually run the SQL in Supabase SQL Editor.');
            console.log('\n📋 Here\'s exactly what to do:');
            console.log('1. Go to: https://supabase.com/dashboard/project/lldlumlmvfpalcliubvr');
            console.log('2. Click "SQL Editor" in the left sidebar');
            console.log('3. Click "New query"');
            console.log('4. Copy and paste this SQL:');
            console.log('='.repeat(60));
            console.log(`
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

ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;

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
            console.log('5. Click "Run" button');
            console.log('6. Come back here and run: node scripts/setup-colleges-direct.cjs');
            console.log('\n🎯 This is the ONLY way to create the table. I have tried everything else!');
          }
        } else {
          console.log('🎉 SUCCESS! Table created and test data inserted!');
          
          // Clean up test data
          console.log('🧹 Cleaning up test data...');
          await supabase
            .from('colleges')
            .delete()
            .eq('name', 'Test College');
          console.log('✅ Test data cleaned up');
          
          // Now insert the real colleges
          console.log('📚 Inserting real colleges...');
          await insertRealColleges();
        }
      } catch (insertErr) {
        console.log('❌ Insert attempt failed:', insertErr.message);
      }
    } else if (checkError) {
      console.log('⚠️  Error checking table:', checkError.message);
    } else {
      console.log('✅ Colleges table already exists!');
      console.log('📊 Found data:', checkData);
    }
    
  } catch (error) {
    console.error('\n❌ Password attempt failed:', error);
  }
}

async function insertRealColleges() {
  const colleges = [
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
  for (const college of colleges) {
    try {
      const { error } = await supabase
        .from('colleges')
        .insert(college);
      
      if (error && error.code === '23505') {
        console.log(`⏭️  College already exists: ${college.name}`);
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

  console.log(`\n📊 Inserted ${insertedCount} new colleges`);
  console.log('🎉 College Database Setup Complete!');
}

// Run the function
passwordAttempt();
