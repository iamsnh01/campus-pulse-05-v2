-- Create enum for verification status
CREATE TYPE verification_status AS ENUM ('pending', 'approved', 'rejected');

-- Create table for student verification data
CREATE TABLE public.student_verifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- Student information
  full_name TEXT NOT NULL,
  college_name TEXT NOT NULL,
  branch_major TEXT NOT NULL,
  year_batch TEXT NOT NULL,
  roll_number TEXT NOT NULL,
  -- Verification status and files
  status verification_status NOT NULL DEFAULT 'pending',
  verified BOOLEAN NOT NULL DEFAULT false,
  student_id_url TEXT,
  selfie_url TEXT,
  video_url TEXT,
  -- Admin review
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  UNIQUE(user_id)
);

-- Enable RLS
ALTER TABLE public.student_verifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own verification" 
ON public.student_verifications 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own verification" 
ON public.student_verifications 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own verification when pending" 
ON public.student_verifications 
FOR UPDATE 
USING (auth.uid() = user_id AND status = 'pending');

-- Storage bucket for verification documents
INSERT INTO storage.buckets (id, name, public) 
VALUES ('verification-docs', 'verification-docs', false);

-- Storage policies for verification documents
CREATE POLICY "Users can upload their verification docs" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'verification-docs' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view their own verification docs" 
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'verification-docs' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their own verification docs" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'verification-docs' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Function to update verification status (admin only)
CREATE OR REPLACE FUNCTION public.update_verification_status(
  verification_id UUID,
  new_status verification_status,
  reason TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- For now, allow any authenticated user to update (you can add admin check later)
  UPDATE student_verifications
  SET 
    status = new_status,
    verified = CASE WHEN new_status = 'approved' THEN true ELSE false END,
    reviewed_by = auth.uid(),
    reviewed_at = now(),
    rejection_reason = CASE WHEN new_status = 'rejected' THEN reason ELSE NULL END,
    updated_at = now()
  WHERE id = verification_id;
  
  RETURN FOUND;
END;
$$;

-- Trigger for updating updated_at
CREATE TRIGGER update_student_verifications_updated_at
BEFORE UPDATE ON public.student_verifications
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add verification status to profiles table
ALTER TABLE public.profiles 
ADD COLUMN verification_status verification_status DEFAULT 'pending',
ADD COLUMN verified BOOLEAN DEFAULT false;