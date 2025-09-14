-- Add user_code field to profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS user_code VARCHAR(10) UNIQUE;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_profiles_user_code ON profiles(user_code);

-- Add comment to explain the field
COMMENT ON COLUMN profiles.user_code IS 'Unique user code visible only to the user, linked to their email';

-- Function to generate user code for existing users
CREATE OR REPLACE FUNCTION generate_user_code_for_existing_users()
RETURNS void AS $$
DECLARE
    user_record RECORD;
    new_code VARCHAR(10);
    code_exists BOOLEAN;
BEGIN
    -- Loop through all users who don't have a user_code
    FOR user_record IN 
        SELECT id, email 
        FROM profiles 
        WHERE user_code IS NULL
    LOOP
        -- Generate a unique code
        LOOP
            -- Generate code using CP + 6 random alphanumeric characters
            new_code := 'CP' || 
                chr(65 + floor(random() * 26)::int) || 
                chr(65 + floor(random() * 26)::int) || 
                lpad(floor(random() * 10000)::text, 4, '0');
            
            -- Check if code already exists
            SELECT EXISTS(SELECT 1 FROM profiles WHERE user_code = new_code) INTO code_exists;
            
            -- If code doesn't exist, use it
            IF NOT code_exists THEN
                EXIT;
            END IF;
        END LOOP;
        
        -- Update the user with the new code
        UPDATE profiles 
        SET user_code = new_code 
        WHERE id = user_record.id;
        
        RAISE NOTICE 'Generated user code % for user %', new_code, user_record.email;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Run the function to generate codes for existing users
SELECT generate_user_code_for_existing_users();

-- Drop the temporary function
DROP FUNCTION generate_user_code_for_existing_users();

-- Add trigger to automatically generate user code for new users
CREATE OR REPLACE FUNCTION generate_user_code()
RETURNS TRIGGER AS $$
DECLARE
    new_code VARCHAR(10);
    code_exists BOOLEAN;
BEGIN
    -- Only generate if user_code is not provided
    IF NEW.user_code IS NULL THEN
        -- Generate a unique code
        LOOP
            -- Generate code using CP + 6 random alphanumeric characters
            new_code := 'CP' || 
                chr(65 + floor(random() * 26)::int) || 
                chr(65 + floor(random() * 26)::int) || 
                lpad(floor(random() * 10000)::text, 4, '0');
            
            -- Check if code already exists
            SELECT EXISTS(SELECT 1 FROM profiles WHERE user_code = new_code) INTO code_exists;
            
            -- If code doesn't exist, use it
            IF NOT code_exists THEN
                EXIT;
            END IF;
        END LOOP;
        
        NEW.user_code := new_code;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for new user registrations
DROP TRIGGER IF EXISTS trigger_generate_user_code ON profiles;
CREATE TRIGGER trigger_generate_user_code
    BEFORE INSERT ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION generate_user_code();
