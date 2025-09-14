-- Add reply support to lens_of_truth_chat_messages table
-- This migration adds reply functionality to chat messages

-- Add reply_to_message_id column for threaded conversations
ALTER TABLE public.lens_of_truth_chat_messages 
ADD COLUMN IF NOT EXISTS reply_to_message_id UUID REFERENCES public.lens_of_truth_chat_messages(id) ON DELETE SET NULL;

-- Add reply_count column to track how many replies a message has
ALTER TABLE public.lens_of_truth_chat_messages 
ADD COLUMN IF NOT EXISTS reply_count INTEGER DEFAULT 0;

-- Create index for better performance when querying replies
CREATE INDEX IF NOT EXISTS idx_lens_of_truth_chat_messages_reply_to 
ON public.lens_of_truth_chat_messages(reply_to_message_id) WHERE reply_to_message_id IS NOT NULL;

-- Create index for reply_count for sorting by engagement
CREATE INDEX IF NOT EXISTS idx_lens_of_truth_chat_messages_reply_count 
ON public.lens_of_truth_chat_messages(reply_count DESC);

-- Add comment to explain the new columns
COMMENT ON COLUMN public.lens_of_truth_chat_messages.reply_to_message_id IS 'ID of the message this is replying to (for threaded conversations)';
COMMENT ON COLUMN public.lens_of_truth_chat_messages.reply_count IS 'Number of replies to this message';

-- Create a function to update reply count when replies are added/removed
CREATE OR REPLACE FUNCTION update_message_reply_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Increment reply count for the parent message
    UPDATE public.lens_of_truth_chat_messages 
    SET reply_count = reply_count + 1 
    WHERE id = NEW.reply_to_message_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    -- Decrement reply count for the parent message
    UPDATE public.lens_of_truth_chat_messages 
    SET reply_count = reply_count - 1 
    WHERE id = OLD.reply_to_message_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update reply counts
CREATE TRIGGER update_reply_count_trigger
  AFTER INSERT OR DELETE ON public.lens_of_truth_chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_message_reply_count();
