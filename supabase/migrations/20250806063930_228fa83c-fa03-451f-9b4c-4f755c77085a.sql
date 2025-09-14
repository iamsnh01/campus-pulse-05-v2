-- Create message-media storage bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public) 
VALUES ('message-media', 'message-media', true)
ON CONFLICT (id) DO NOTHING;