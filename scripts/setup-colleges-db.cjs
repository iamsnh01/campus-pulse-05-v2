const { createClient } = require('@supabase/supabase-js');

// Supabase configuration
const SUPABASE_URL = 'https://lldlumlmvfpalcliubvr.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8';

// Initialize Supabase client with service role key
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function setupCollegesDatabase() {
  console.log('🎓 Setting up Colleges Database for ConnectX...\n');

  try {
    // Step 1: Create colleges table
    console.log('📋 Step 1: Creating colleges table...');
    const createTableSQL = `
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
    `;

    const { error: createError } = await supabase.rpc('exec_sql', { sql: createTableSQL });
    if (createError) {
      console.log('⚠️  Table creation warning (might already exist):', createError.message);
    } else {
      console.log('✅ Colleges table created successfully');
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
    for (const college of defaultColleges) {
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

    // Step 3: Enable RLS
    console.log('\n🔒 Step 3: Enabling Row Level Security...');
    try {
      const { error: rlsError } = await supabase.rpc('exec_sql', { 
        sql: 'ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;' 
      });
      if (rlsError) {
        console.log('⚠️  RLS warning:', rlsError.message);
      } else {
        console.log('✅ RLS enabled successfully');
      }
    } catch (err) {
      console.log('⚠️  RLS setup warning:', err.message);
    }

    // Step 4: Create RLS policies
    console.log('\n🛡️  Step 4: Creating security policies...');
    const policies = [
      {
        name: 'Colleges are viewable by everyone',
        sql: `CREATE POLICY "Colleges are viewable by everyone" ON public.colleges FOR SELECT USING (is_active = true);`
      },
      {
        name: 'Only admins can insert colleges',
        sql: `CREATE POLICY "Only admins can insert colleges" ON public.colleges FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND verified = true AND (username = 'admin' OR username LIKE '%admin%')));`
      },
      {
        name: 'Only admins can update colleges',
        sql: `CREATE POLICY "Only admins can update colleges" ON public.colleges FOR UPDATE USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND verified = true AND (username = 'admin' OR username LIKE '%admin%')));`
      },
      {
        name: 'Only admins can delete colleges',
        sql: `CREATE POLICY "Only admins can delete colleges" ON public.colleges FOR DELETE USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND verified = true AND (username = 'admin' OR username LIKE '%admin%')));`
      }
    ];

    for (const policy of policies) {
      try {
        const { error } = await supabase.rpc('exec_sql', { sql: policy.sql });
        if (error && error.code === '42710') {
          console.log(`⏭️  Policy already exists: ${policy.name}`);
        } else if (error) {
          console.log(`⚠️  Policy warning for ${policy.name}:`, error.message);
        } else {
          console.log(`✅ Created policy: ${policy.name}`);
        }
      } catch (err) {
        console.log(`⚠️  Policy error for ${policy.name}:`, err.message);
      }
    }

    // Step 5: Create indexes
    console.log('\n⚡ Step 5: Creating performance indexes...');
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_colleges_name ON public.colleges(name);',
      'CREATE INDEX IF NOT EXISTS idx_colleges_country_state ON public.colleges(country, state);',
      'CREATE INDEX IF NOT EXISTS idx_colleges_is_active ON public.colleges(is_active);'
    ];

    for (const indexSQL of indexes) {
      try {
        const { error } = await supabase.rpc('exec_sql', { sql: indexSQL });
        if (error) {
          console.log('⚠️  Index warning:', error.message);
        } else {
          console.log('✅ Index created successfully');
        }
      } catch (err) {
        console.log('⚠️  Index error:', err.message);
      }
    }

    // Step 6: Create trigger function
    console.log('\n🔄 Step 6: Creating timestamp trigger...');
    try {
      const triggerFunctionSQL = `
        CREATE OR REPLACE FUNCTION update_colleges_updated_at()
        RETURNS TRIGGER AS $$
        BEGIN
          NEW.updated_at = now();
          RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
      `;
      
      const { error } = await supabase.rpc('exec_sql', { sql: triggerFunctionSQL });
      if (error) {
        console.log('⚠️  Trigger function warning:', error.message);
      } else {
        console.log('✅ Trigger function created successfully');
      }
    } catch (err) {
      console.log('⚠️  Trigger function error:', err.message);
    }

    // Step 7: Create trigger
    try {
      const triggerSQL = `
        DROP TRIGGER IF EXISTS trigger_update_colleges_updated_at ON public.colleges;
        CREATE TRIGGER trigger_update_colleges_updated_at
          BEFORE UPDATE ON public.colleges
          FOR EACH ROW EXECUTE FUNCTION update_colleges_updated_at();
      `;
      
      const { error } = await supabase.rpc('exec_sql', { sql: triggerSQL });
      if (error) {
        console.log('⚠️  Trigger warning:', error.message);
      } else {
        console.log('✅ Trigger created successfully');
      }
    } catch (err) {
      console.log('⚠️  Trigger error:', err.message);
    }

    // Step 8: Verify setup
    console.log('\n🔍 Step 8: Verifying setup...');
    try {
      const { data: colleges, error } = await supabase
        .from('colleges')
        .select('id, name, country, type, is_active')
        .limit(5);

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
    console.log('4. You should see 18 default colleges');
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
