-- Enable realtime for user_calls table
ALTER TABLE public.user_calls REPLICA IDENTITY FULL;

-- Add user_calls to the supabase_realtime publication
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE user_calls;
  EXCEPTION
    WHEN duplicate_object THEN
      NULL; -- Table already in publication
  END;
END $$;