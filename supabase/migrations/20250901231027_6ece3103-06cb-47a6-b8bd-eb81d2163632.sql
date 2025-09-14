-- Check JWT settings and create a test function to verify auth
CREATE OR REPLACE FUNCTION public.test_auth_context()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN jsonb_build_object(
    'user_id', auth.uid(),
    'role', auth.role(),
    'jwt_claims', auth.jwt()
  );
END;
$$;