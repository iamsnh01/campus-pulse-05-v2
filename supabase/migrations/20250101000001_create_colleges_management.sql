-- Create colleges and branches management system
-- This allows admins to dynamically manage colleges and their branches

-- Create colleges table
CREATE TABLE IF NOT EXISTS public.colleges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  short_name TEXT,
  location TEXT,
  type TEXT DEFAULT 'university', -- university, college, institute
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- Create branches table
CREATE TABLE IF NOT EXISTS public.branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id UUID NOT NULL REFERENCES public.colleges(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  short_name TEXT,
  degree_type TEXT DEFAULT 'bachelor', -- bachelor, master, phd, diploma
  duration_years INTEGER DEFAULT 4,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  UNIQUE(college_id, name)
);

-- Enable RLS
ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

-- RLS Policies for colleges
CREATE POLICY "Colleges are viewable by everyone" ON public.colleges
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage colleges" ON public.colleges
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND (username = 'admin' OR verified = true)
    )
  );

-- RLS Policies for branches
CREATE POLICY "Branches are viewable by everyone" ON public.branches
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage branches" ON public.branches
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND (username = 'admin' OR verified = true)
    )
  );

-- Create indexes for performance
CREATE INDEX idx_colleges_active ON public.colleges(is_active);
CREATE INDEX idx_colleges_name ON public.colleges(name);
CREATE INDEX idx_branches_college_id ON public.branches(college_id);
CREATE INDEX idx_branches_active ON public.branches(is_active);

-- Create function to get colleges with branch count
CREATE OR REPLACE FUNCTION public.get_colleges_with_branches()
RETURNS TABLE(
  id UUID,
  name TEXT,
  short_name TEXT,
  location TEXT,
  type TEXT,
  branch_count BIGINT,
  branches JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    c.id,
    c.name,
    c.short_name,
    c.location,
    c.type,
    COUNT(b.id) as branch_count,
    COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'id', b.id,
          'name', b.name,
          'short_name', b.short_name,
          'degree_type', b.degree_type,
          'duration_years', b.duration_years
        ) ORDER BY b.name
      ) FILTER (WHERE b.id IS NOT NULL),
      '[]'::jsonb
    ) as branches
  FROM public.colleges c
  LEFT JOIN public.branches b ON c.id = b.college_id AND b.is_active = true
  WHERE c.is_active = true
  GROUP BY c.id, c.name, c.short_name, c.location, c.type
  ORDER BY c.name;
END;
$function$;

-- Create function to get branches by college
CREATE OR REPLACE FUNCTION public.get_branches_by_college(college_id_param UUID)
RETURNS TABLE(
  id UUID,
  name TEXT,
  short_name TEXT,
  degree_type TEXT,
  duration_years INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    b.id,
    b.name,
    b.short_name,
    b.degree_type,
    b.duration_years
  FROM public.branches b
  WHERE b.college_id = college_id_param 
    AND b.is_active = true
  ORDER BY b.name;
END;
$function$;

-- Insert some default colleges and branches
INSERT INTO public.colleges (name, short_name, location, type) VALUES
('Methodist College of Engineering and Technology', 'MCET', 'Hyderabad, Telangana', 'college'),
('Indian Institute of Technology', 'IIT', 'Multiple Locations', 'institute'),
('National Institute of Technology', 'NIT', 'Multiple Locations', 'institute'),
('Delhi Technological University', 'DTU', 'Delhi', 'university'),
('Netaji Subhas University of Technology', 'NSUT', 'Delhi', 'university'),
('Jamia Millia Islamia', 'JMI', 'Delhi', 'university'),
('University of Delhi', 'DU', 'Delhi', 'university'),
('Jawaharlal Nehru University', 'JNU', 'Delhi', 'university'),
('Amity University', 'AU', 'Multiple Locations', 'university'),
('Manipal Institute of Technology', 'MIT', 'Manipal, Karnataka', 'institute'),
('Vellore Institute of Technology', 'VIT', 'Vellore, Tamil Nadu', 'institute'),
('Birla Institute of Technology and Science', 'BITS', 'Multiple Locations', 'institute'),
('Anna University', 'AU', 'Chennai, Tamil Nadu', 'university'),
('SRM Institute of Science and Technology', 'SRM', 'Chennai, Tamil Nadu', 'institute'),
('Thapar Institute of Engineering and Technology', 'TIET', 'Patiala, Punjab', 'institute')
ON CONFLICT (name) DO NOTHING;

-- Insert default branches for Methodist College of Engineering and Technology
INSERT INTO public.branches (college_id, name, short_name, degree_type, duration_years)
SELECT 
  c.id,
  branch_name,
  branch_short,
  'bachelor',
  4
FROM public.colleges c,
(VALUES 
  ('Computer Science and Engineering', 'CSE'),
  ('Electronics and Communication Engineering', 'ECE'),
  ('Mechanical Engineering', 'ME'),
  ('Civil Engineering', 'CE'),
  ('Electrical and Electronics Engineering', 'EEE'),
  ('Information Technology', 'IT'),
  ('Aerospace Engineering', 'AE'),
  ('Biotechnology', 'BT')
) AS branches(branch_name, branch_short)
WHERE c.name = 'Methodist College of Engineering and Technology'
ON CONFLICT (college_id, name) DO NOTHING;

-- Insert default branches for other major colleges
INSERT INTO public.branches (college_id, name, short_name, degree_type, duration_years)
SELECT 
  c.id,
  branch_name,
  branch_short,
  'bachelor',
  4
FROM public.colleges c,
(VALUES 
  ('Computer Science and Engineering', 'CSE'),
  ('Electronics and Communication Engineering', 'ECE'),
  ('Mechanical Engineering', 'ME'),
  ('Civil Engineering', 'CE'),
  ('Electrical and Electronics Engineering', 'EEE'),
  ('Information Technology', 'IT'),
  ('Data Science', 'DS'),
  ('Artificial Intelligence', 'AI'),
  ('Cybersecurity', 'CS'),
  ('Software Engineering', 'SE')
) AS branches(branch_name, branch_short)
WHERE c.name IN ('Indian Institute of Technology', 'National Institute of Technology', 'Delhi Technological University', 'Vellore Institute of Technology', 'Birla Institute of Technology and Science')
ON CONFLICT (college_id, name) DO NOTHING;
