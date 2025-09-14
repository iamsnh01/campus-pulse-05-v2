-- Create Lens of Truth Database Schema
-- This creates a completely separate system from the main feed

-- Create lens_of_truth_posts table
CREATE TABLE IF NOT EXISTS public.lens_of_truth_posts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT NOT NULL,
    user_avatar TEXT,
    image_url TEXT NOT NULL,
    caption TEXT NOT NULL,
    likes_count INTEGER DEFAULT 0,
    comments_count INTEGER DEFAULT 0,
    badges TEXT[] DEFAULT '{}',
    score INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create lens_of_truth_likes table for tracking who liked what
CREATE TABLE IF NOT EXISTS public.lens_of_truth_likes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    post_id UUID REFERENCES public.lens_of_truth_posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(post_id, user_id)
);

-- Create lens_of_truth_comments table
CREATE TABLE IF NOT EXISTS public.lens_of_truth_comments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    post_id UUID REFERENCES public.lens_of_truth_posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT NOT NULL,
    user_avatar TEXT,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create lens_of_truth_chat_messages table for the live chat
CREATE TABLE IF NOT EXISTS public.lens_of_truth_chat_messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT NOT NULL,
    user_avatar TEXT,
    content TEXT NOT NULL,
    message_type TEXT DEFAULT 'text',
    media_url TEXT,
    reactions JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_lens_of_truth_posts_user_id ON public.lens_of_truth_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_lens_of_truth_posts_created_at ON public.lens_of_truth_posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_lens_of_truth_posts_score ON public.lens_of_truth_posts(score DESC);
CREATE INDEX IF NOT EXISTS idx_lens_of_truth_likes_post_id ON public.lens_of_truth_likes(post_id);
CREATE INDEX IF NOT EXISTS idx_lens_of_truth_likes_user_id ON public.lens_of_truth_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_lens_of_truth_comments_post_id ON public.lens_of_truth_comments(post_id);
CREATE INDEX IF NOT EXISTS idx_lens_of_truth_chat_messages_created_at ON public.lens_of_truth_chat_messages(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.lens_of_truth_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lens_of_truth_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lens_of_truth_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lens_of_truth_chat_messages ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for posts
CREATE POLICY "Users can view all posts" ON public.lens_of_truth_posts
    FOR SELECT USING (true);

CREATE POLICY "Users can insert their own posts" ON public.lens_of_truth_posts
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own posts" ON public.lens_of_truth_posts
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own posts" ON public.lens_of_truth_posts
    FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for likes
CREATE POLICY "Users can view all likes" ON public.lens_of_truth_likes
    FOR SELECT USING (true);

CREATE POLICY "Users can insert their own likes" ON public.lens_of_truth_likes
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own likes" ON public.lens_of_truth_likes
    FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for comments
CREATE POLICY "Users can view all comments" ON public.lens_of_truth_comments
    FOR SELECT USING (true);

CREATE POLICY "Users can insert their own comments" ON public.lens_of_truth_comments
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own comments" ON public.lens_of_truth_comments
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own comments" ON public.lens_of_truth_comments
    FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for chat messages
CREATE POLICY "Users can view all chat messages" ON public.lens_of_truth_chat_messages
    FOR SELECT USING (true);

CREATE POLICY "Users can insert their own chat messages" ON public.lens_of_truth_chat_messages
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own chat messages" ON public.lens_of_truth_chat_messages
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own chat messages" ON public.lens_of_truth_chat_messages
    FOR DELETE USING (auth.uid() = user_id);

-- Create storage bucket for Lens of Truth images
INSERT INTO storage.buckets (id, name, public) 
VALUES ('lens-of-truth-images', 'lens-of-truth-images', true)
ON CONFLICT (id) DO NOTHING;

-- Create storage policy for Lens of Truth images
CREATE POLICY "Lens of Truth images are publicly accessible" ON storage.objects
    FOR SELECT USING (bucket_id = 'lens-of-truth-images');

CREATE POLICY "Authenticated users can upload to Lens of Truth" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'lens-of-truth-images' AND auth.role() = 'authenticated');

CREATE POLICY "Users can update their own Lens of Truth images" ON storage.objects
    FOR UPDATE USING (bucket_id = 'lens-of-truth-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own Lens of Truth images" ON storage.objects
    FOR DELETE USING (bucket_id = 'lens-of-truth-images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Create function to update post scores based on likes and comments
CREATE OR REPLACE FUNCTION update_lens_of_truth_post_score()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' OR TG_OP = 'DELETE' THEN
        UPDATE public.lens_of_truth_posts 
        SET score = (
            SELECT COALESCE(COUNT(l.id) * 10, 0) + 
                   COALESCE(COUNT(c.id) * 5, 0)
            FROM public.lens_of_truth_posts p
            LEFT JOIN public.lens_of_truth_likes l ON p.id = l.post_id
            LEFT JOIN public.lens_of_truth_comments c ON p.id = c.post_id
            WHERE p.id = COALESCE(NEW.post_id, OLD.post_id)
            GROUP BY p.id
        )
        WHERE id = COALESCE(NEW.post_id, OLD.post_id);
    END IF;
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create triggers to automatically update post scores
CREATE TRIGGER trigger_update_post_score_on_like
    AFTER INSERT OR DELETE ON public.lens_of_truth_likes
    FOR EACH ROW EXECUTE FUNCTION update_lens_of_truth_post_score();

CREATE TRIGGER trigger_update_post_score_on_comment
    AFTER INSERT OR DELETE ON public.lens_of_truth_comments
    FOR EACH ROW EXECUTE FUNCTION update_lens_of_truth_post_score();

-- Create function to update post counts
CREATE OR REPLACE FUNCTION update_lens_of_truth_post_counts()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' OR TG_OP = 'DELETE' THEN
        UPDATE public.lens_of_truth_posts 
        SET 
            likes_count = (
                SELECT COUNT(*) 
                FROM public.lens_of_truth_likes 
                WHERE post_id = COALESCE(NEW.post_id, OLD.post_id)
            ),
            comments_count = (
                SELECT COUNT(*) 
                FROM public.lens_of_truth_comments 
                WHERE post_id = COALESCE(NEW.post_id, OLD.post_id)
            )
        WHERE id = COALESCE(NEW.post_id, OLD.post_id);
    END IF;
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create triggers to automatically update post counts
CREATE TRIGGER trigger_update_post_counts_on_like
    AFTER INSERT OR DELETE ON public.lens_of_truth_likes
    FOR EACH ROW EXECUTE FUNCTION update_lens_of_truth_post_counts();

CREATE TRIGGER trigger_update_post_counts_on_comment
    AFTER INSERT OR DELETE ON public.lens_of_truth_comments
    FOR EACH ROW EXECUTE FUNCTION update_lens_of_truth_post_counts();
