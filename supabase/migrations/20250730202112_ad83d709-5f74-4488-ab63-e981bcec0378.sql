-- Remove the existing theme_skin constraint and add a new one with more options
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_theme_skin_check;

-- Add new constraint with all theme options
ALTER TABLE profiles ADD CONSTRAINT profiles_theme_skin_check 
CHECK (theme_skin IN ('minimal', 'dark', 'modern', 'classic'));