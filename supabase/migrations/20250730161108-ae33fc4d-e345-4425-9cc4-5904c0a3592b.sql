-- Ensure user_calls table has realtime enabled
ALTER TABLE public.user_calls REPLICA IDENTITY FULL;

-- Add the table to the realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_calls;