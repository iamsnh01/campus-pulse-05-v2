-- Enable RLS on user_calls table
ALTER TABLE public.user_calls ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for user_calls
CREATE POLICY "Users can create their own calls" 
ON public.user_calls 
FOR INSERT 
WITH CHECK (caller_id = auth.uid());

CREATE POLICY "Users can view their own calls" 
ON public.user_calls 
FOR SELECT 
USING (caller_id = auth.uid() OR receiver_id = auth.uid());

CREATE POLICY "Users can update their own calls" 
ON public.user_calls 
FOR UPDATE 
USING (caller_id = auth.uid() OR receiver_id = auth.uid());

CREATE POLICY "Users can delete their own calls" 
ON public.user_calls 
FOR DELETE 
USING (caller_id = auth.uid() OR receiver_id = auth.uid());