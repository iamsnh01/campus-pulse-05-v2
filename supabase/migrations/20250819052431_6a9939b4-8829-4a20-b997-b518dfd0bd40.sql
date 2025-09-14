-- Create event_forms table
CREATE TABLE IF NOT EXISTS public.event_forms (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  schema JSONB NOT NULL DEFAULT '{"fields": []}'::jsonb,
  notify_all BOOLEAN NOT NULL DEFAULT true,
  created_by UUID NOT NULL,
  is_public BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create event_form_submissions table
CREATE TABLE IF NOT EXISTS public.event_form_submissions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  form_id UUID NOT NULL REFERENCES public.event_forms(id) ON DELETE CASCADE,
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  submitted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  submitted_by UUID
);

-- Fix club_events RLS policies
DROP POLICY IF EXISTS "Club members can create events" ON public.club_events;

CREATE POLICY "Club members can create events"
ON public.club_events
FOR INSERT
WITH CHECK (
  auth.uid() = created_by AND 
  EXISTS (
    SELECT 1 FROM public.club_members 
    WHERE club_id = club_events.club_id 
    AND user_id = auth.uid()
    AND role IN ('owner', 'admin', 'team_lead')
  )
);

-- Add missing created_by field to club_channels
ALTER TABLE public.club_channels 
ADD COLUMN IF NOT EXISTS created_by UUID NOT NULL DEFAULT auth.uid();

-- Enable RLS on new tables
ALTER TABLE public.event_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_form_submissions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for event_forms
CREATE POLICY "Club members can view event forms"
ON public.event_forms
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.club_events ce
    JOIN public.club_members cm ON ce.club_id = cm.club_id
    WHERE ce.id = event_forms.event_id 
    AND cm.user_id = auth.uid()
  )
  OR is_public = true
);

CREATE POLICY "Event creators can create forms"
ON public.event_forms
FOR INSERT
WITH CHECK (
  auth.uid() = created_by AND
  EXISTS (
    SELECT 1 FROM public.club_events ce
    JOIN public.club_members cm ON ce.club_id = cm.club_id
    WHERE ce.id = event_forms.event_id 
    AND cm.user_id = auth.uid()
    AND cm.role IN ('owner', 'admin', 'team_lead')
  )
);

-- Create RLS policies for event_form_submissions
CREATE POLICY "Anyone can submit to public forms"
ON public.event_form_submissions
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.event_forms ef
    WHERE ef.id = event_form_submissions.form_id 
    AND ef.is_public = true
  )
);

CREATE POLICY "Form creators can view submissions"
ON public.event_form_submissions
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.event_forms ef
    WHERE ef.id = event_form_submissions.form_id 
    AND ef.created_by = auth.uid()
  )
);

-- Update club_events RLS to allow updates by event creators
CREATE POLICY "Event creators can update events"
ON public.club_events
FOR UPDATE
USING (
  auth.uid() = created_by OR
  EXISTS (
    SELECT 1 FROM public.club_members 
    WHERE club_id = club_events.club_id 
    AND user_id = auth.uid()
    AND role IN ('owner', 'admin')
  )
);