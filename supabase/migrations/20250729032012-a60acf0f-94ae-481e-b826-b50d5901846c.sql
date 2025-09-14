-- Create a function for admin access to bypass RLS
CREATE OR REPLACE FUNCTION public.admin_get_all_verifications()
RETURNS TABLE (
  id uuid,
  user_id uuid,
  full_name text,
  college_name text,
  branch_major text,
  year_batch text,
  roll_number text,
  status verification_status,
  student_id_url text,
  selfie_url text,
  video_url text,
  created_at timestamptz,
  rejection_reason text,
  reviewed_at timestamptz,
  reviewed_by uuid
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    id, user_id, full_name, college_name, branch_major, year_batch, 
    roll_number, status, student_id_url, selfie_url, video_url, 
    created_at, rejection_reason, reviewed_at, reviewed_by
  FROM public.student_verifications
  ORDER BY created_at DESC;
$$;

-- Create a function for admin access to clubs
CREATE OR REPLACE FUNCTION public.admin_get_all_clubs()
RETURNS TABLE (
  id uuid,
  name text,
  description text,
  college text,
  type club_type,
  status club_status,
  owner_id uuid,
  logo_url text,
  banner_url text,
  created_at timestamptz,
  owner_name text,
  owner_username text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    c.id, c.name, c.description, c.college, c.type, c.status,
    c.owner_id, c.logo_url, c.banner_url, c.created_at,
    p.full_name as owner_name, p.username as owner_username
  FROM public.clubs c
  LEFT JOIN public.profiles p ON c.owner_id = p.id
  ORDER BY c.created_at DESC;
$$;