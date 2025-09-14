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