-- Create branches table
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

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_branches_college_id ON public.branches(college_id);
CREATE INDEX IF NOT EXISTS idx_branches_is_active ON public.branches(is_active);

-- Enable RLS
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY IF NOT EXISTS "Allow read access to all users" ON public.branches
  FOR SELECT USING (is_active = true);
  
CREATE POLICY IF NOT EXISTS "Allow admin to manage branches" ON public.branches
  FOR ALL USING (true);

-- Insert initial branches for existing colleges
INSERT INTO public.branches (college_id, name, short_name, degree_type, duration_years)
SELECT 
  c.id,
  CASE 
    WHEN c.name = 'Methodist College of Engineering and Technology' THEN 'Computer Science and Engineering'
    ELSE 'Computer Science and Engineering'
  END,
  'CSE',
  'bachelor',
  4
FROM public.colleges c
WHERE c.is_active = true
AND NOT EXISTS (
  SELECT 1 FROM public.branches b WHERE b.college_id = c.id
);

-- Add more branches for Methodist College
INSERT INTO public.branches (college_id, name, short_name, degree_type, duration_years)
SELECT 
  c.id,
  'Electronics and Communication Engineering',
  'ECE',
  'bachelor',
  4
FROM public.colleges c
WHERE c.name = 'Methodist College of Engineering and Technology'
AND c.is_active = true
AND NOT EXISTS (
  SELECT 1 FROM public.branches b WHERE b.college_id = c.id AND b.name = 'Electronics and Communication Engineering'
);

INSERT INTO public.branches (college_id, name, short_name, degree_type, duration_years)
SELECT 
  c.id,
  'Mechanical Engineering',
  'ME',
  'bachelor',
  4
FROM public.colleges c
WHERE c.name = 'Methodist College of Engineering and Technology'
AND c.is_active = true
AND NOT EXISTS (
  SELECT 1 FROM public.branches b WHERE b.college_id = c.id AND b.name = 'Mechanical Engineering'
);

INSERT INTO public.branches (college_id, name, short_name, degree_type, duration_years)
SELECT 
  c.id,
  'Civil Engineering',
  'CE',
  'bachelor',
  4
FROM public.colleges c
WHERE c.name = 'Methodist College of Engineering and Technology'
AND c.is_active = true
AND NOT EXISTS (
  SELECT 1 FROM public.branches b WHERE b.college_id = c.id AND b.name = 'Civil Engineering'
);

INSERT INTO public.branches (college_id, name, short_name, degree_type, duration_years)
SELECT 
  c.id,
  'Electrical and Electronics Engineering',
  'EEE',
  'bachelor',
  4
FROM public.colleges c
WHERE c.name = 'Methodist College of Engineering and Technology'
AND c.is_active = true
AND NOT EXISTS (
  SELECT 1 FROM public.branches b WHERE b.college_id = c.id AND b.name = 'Electrical and Electronics Engineering'
);

INSERT INTO public.branches (college_id, name, short_name, degree_type, duration_years)
SELECT 
  c.id,
  'Information Technology',
  'IT',
  'bachelor',
  4
FROM public.colleges c
WHERE c.name = 'Methodist College of Engineering and Technology'
AND c.is_active = true
AND NOT EXISTS (
  SELECT 1 FROM public.branches b WHERE b.college_id = c.id AND b.name = 'Information Technology'
);

INSERT INTO public.branches (college_id, name, short_name, degree_type, duration_years)
SELECT 
  c.id,
  'Aerospace Engineering',
  'AE',
  'bachelor',
  4
FROM public.colleges c
WHERE c.name = 'Methodist College of Engineering and Technology'
AND c.is_active = true
AND NOT EXISTS (
  SELECT 1 FROM public.branches b WHERE b.college_id = c.id AND b.name = 'Aerospace Engineering'
);

INSERT INTO public.branches (college_id, name, short_name, degree_type, duration_years)
SELECT 
  c.id,
  'Biotechnology',
  'BT',
  'bachelor',
  4
FROM public.colleges c
WHERE c.name = 'Methodist College of Engineering and Technology'
AND c.is_active = true
AND NOT EXISTS (
  SELECT 1 FROM public.branches b WHERE b.college_id = c.id AND b.name = 'Biotechnology'
);

-- Add common branches for other colleges
INSERT INTO public.branches (college_id, name, short_name, degree_type, duration_years)
SELECT 
  c.id,
  'Electronics and Communication Engineering',
  'ECE',
  'bachelor',
  4
FROM public.colleges c
WHERE c.name != 'Methodist College of Engineering and Technology'
AND c.is_active = true
AND NOT EXISTS (
  SELECT 1 FROM public.branches b WHERE b.college_id = c.id AND b.name = 'Electronics and Communication Engineering'
);

INSERT INTO public.branches (college_id, name, short_name, degree_type, duration_years)
SELECT 
  c.id,
  'Mechanical Engineering',
  'ME',
  'bachelor',
  4
FROM public.colleges c
WHERE c.name != 'Methodist College of Engineering and Technology'
AND c.is_active = true
AND NOT EXISTS (
  SELECT 1 FROM public.branches b WHERE b.college_id = c.id AND b.name = 'Mechanical Engineering'
);

INSERT INTO public.branches (college_id, name, short_name, degree_type, duration_years)
SELECT 
  c.id,
  'Civil Engineering',
  'CE',
  'bachelor',
  4
FROM public.colleges c
WHERE c.name != 'Methodist College of Engineering and Technology'
AND c.is_active = true
AND NOT EXISTS (
  SELECT 1 FROM public.branches b WHERE b.college_id = c.id AND b.name = 'Civil Engineering'
);

INSERT INTO public.branches (college_id, name, short_name, degree_type, duration_years)
SELECT 
  c.id,
  'Electrical and Electronics Engineering',
  'EEE',
  'bachelor',
  4
FROM public.colleges c
WHERE c.name != 'Methodist College of Engineering and Technology'
AND c.is_active = true
AND NOT EXISTS (
  SELECT 1 FROM public.branches b WHERE b.college_id = c.id AND b.name = 'Electrical and Electronics Engineering'
);

INSERT INTO public.branches (college_id, name, short_name, degree_type, duration_years)
SELECT 
  c.id,
  'Information Technology',
  'IT',
  'bachelor',
  4
FROM public.colleges c
WHERE c.name != 'Methodist College of Engineering and Technology'
AND c.is_active = true
AND NOT EXISTS (
  SELECT 1 FROM public.branches b WHERE b.college_id = c.id AND b.name = 'Information Technology'
);
