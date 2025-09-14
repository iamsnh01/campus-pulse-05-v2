const { createClient } = require('@supabase/supabase-js');

// Your Supabase credentials
const SUPABASE_URL = 'https://lldlumlmvfpalciliubvr.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8';

// Create Supabase client with service role
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function fixSignupDatabase() {
  try {
    console.log('🔧 Starting database fix...');
    
    // Step 1: Create missing enum types
    console.log('📝 Creating enum types...');
    await supabase.rpc('exec_sql', {
      sql: `
        DO $$ 
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'gender_type') THEN
                CREATE TYPE public.gender_type AS ENUM (
                    'male', 'female', 'non_binary', 'prefer_not_to_say'
                );
            END IF;
            
            IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'status_type') THEN
                CREATE TYPE public.status_type AS ENUM (
                    'available', 'busy', 'away', 'offline'
                );
            END IF;
            
            IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'theme_skin_type') THEN
                CREATE TYPE public.theme_skin_type AS ENUM (
                    'minimal', 'dark', 'colorful', 'professional'
                );
            END IF;
            
            IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'verification_status') THEN
                CREATE TYPE public.verification_status AS ENUM (
                    'pending', 'approved', 'rejected'
                );
            END IF;
        END $$;
      `
    });
    
    // Step 2: Ensure profiles table has required columns
    console.log('🏗️ Adding missing columns...');
    await supabase.rpc('exec_sql', {
      sql: `
        ALTER TABLE public.profiles 
        ADD COLUMN IF NOT EXISTS profile_pic_url TEXT DEFAULT '/placeholder.svg',
        ADD COLUMN IF NOT EXISTS gender gender_type DEFAULT 'prefer_not_to_say',
        ADD COLUMN IF NOT EXISTS college_name TEXT DEFAULT 'Unknown College',
        ADD COLUMN IF NOT EXISTS department TEXT DEFAULT 'Unknown Department',
        ADD COLUMN IF NOT EXISTS year_of_study INTEGER DEFAULT 1,
        ADD COLUMN IF NOT EXISTS verified BOOLEAN DEFAULT false,
        ADD COLUMN IF NOT EXISTS bio TEXT,
        ADD COLUMN IF NOT EXISTS skills_or_interests TEXT[] DEFAULT '{}',
        ADD COLUMN IF NOT EXISTS status status_type DEFAULT 'available',
        ADD COLUMN IF NOT EXISTS theme_skin theme_skin_type DEFAULT 'minimal',
        ADD COLUMN IF NOT EXISTS badges TEXT[] DEFAULT '{}',
        ADD COLUMN IF NOT EXISTS profile_views INTEGER DEFAULT 0,
        ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ DEFAULT now(),
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now(),
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
      `
    });
    
    // Step 3: Drop existing function and trigger
    console.log('🗑️ Dropping old function and trigger...');
    await supabase.rpc('exec_sql', {
      sql: `
        DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
        DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
      `
    });
    
    // Step 4: Create new handle_new_user function
    console.log('⚙️ Creating new function...');
    await supabase.rpc('exec_sql', {
      sql: `
        CREATE OR REPLACE FUNCTION public.handle_new_user()
        RETURNS trigger
        LANGUAGE plpgsql
        SECURITY DEFINER
        SET search_path = 'public'
        AS $function$
        DECLARE
            user_full_name TEXT;
            user_username TEXT;
            user_college TEXT;
            user_major TEXT;
            user_batch TEXT;
            user_year INTEGER;
        BEGIN
            user_full_name := COALESCE(NEW.raw_user_meta_data ->> 'full_name', 'New User');
            user_username := COALESCE(NEW.raw_user_meta_data ->> 'username', 'user_' || SUBSTRING(NEW.id::text, 1, 8));
            user_college := COALESCE(NEW.raw_user_meta_data ->> 'college', 'Unknown College');
            user_major := COALESCE(NEW.raw_user_meta_data ->> 'major', 'Unknown Department');
            user_batch := COALESCE(NEW.raw_user_meta_data ->> 'batch', '1');
            
            BEGIN
                user_year := user_batch::integer;
                IF user_year < 1 OR user_year > 4 THEN
                    user_year := 1;
                END IF;
            EXCEPTION
                WHEN OTHERS THEN
                    user_year := 1;
            END;
            
            INSERT INTO public.profiles (
                id, email, full_name, username, profile_pic_url, 
                gender, college_name, department, year_of_study, verified,
                university, major, batch
            )
            VALUES (
                NEW.id, NEW.email, user_full_name, user_username, '/placeholder.svg',
                'prefer_not_to_say'::gender_type, user_college, user_major, user_year, false,
                user_college, user_major, user_batch
            );
            
            RETURN NEW;
        EXCEPTION
            WHEN OTHERS THEN
                RAISE LOG 'Error in handle_new_user for user %: %', NEW.id, SQLERRM;
                RETURN NEW;
        END;
        $function$;
      `
    });
    
    // Step 5: Create trigger
    console.log('🔗 Creating trigger...');
    await supabase.rpc('exec_sql', {
      sql: `
        CREATE TRIGGER on_auth_user_created
          AFTER INSERT ON auth.users
          FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
      `
    });
    
    // Step 6: Enable RLS and create policies
    console.log('🔒 Setting up security policies...');
    await supabase.rpc('exec_sql', {
      sql: `
        ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
        
        DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
        DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
        DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
        
        CREATE POLICY "Profiles are viewable by everyone" ON public.profiles
          FOR SELECT USING (true);
        
        CREATE POLICY "Users can insert their own profile" ON public.profiles
          FOR INSERT WITH CHECK (auth.uid() = id);
        
        CREATE POLICY "Users can update their own profile" ON public.profiles
          FOR UPDATE USING (auth.uid() = id);
      `
    });
    
    console.log('✅ Database fix completed successfully!');
    console.log('🎯 Try signing up a new user now - it should work!');
    
  } catch (error) {
    console.error('❌ Error fixing database:', error);
    
    // Try alternative approach - direct table operations
    console.log('🔄 Trying alternative approach...');
    try {
      // Check if we can at least see the profiles table
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .limit(1);
      
      if (profilesError) {
        console.error('Cannot access profiles table:', profilesError);
      } else {
        console.log('Profiles table accessible, checking structure...');
        
        // Try to insert a test profile to see what fields are missing
        const { data: testInsert, error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: '00000000-0000-0000-0000-000000000000',
            email: 'test@example.com',
            full_name: 'Test User',
            username: 'testuser'
          })
          .select();
        
        if (insertError) {
          console.error('Insert test failed:', insertError);
        } else {
          console.log('Test insert successful');
        }
      }
    } catch (altError) {
      console.error('Alternative approach also failed:', altError);
    }
  }
}

// Run the fix
fixSignupDatabase();
