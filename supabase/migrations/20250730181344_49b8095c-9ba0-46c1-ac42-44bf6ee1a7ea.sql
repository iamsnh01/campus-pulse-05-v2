-- Enable realtime for user_calls table
ALTER TABLE public.user_calls REPLICA IDENTITY FULL;

-- Add the table to the realtime publication
SELECT cron.schedule('add_user_calls_to_realtime', '* * * * *', 'SELECT pg_notify(''realtime'', ''user_calls'');');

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