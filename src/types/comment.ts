export interface Comment {
  id: string;
  content: string;
  created_at: string;
  updated_at?: string;
  user_id: string;
  post_id: string;
  parent_id?: string;
  depth?: number;
  likes_count?: number;
  dislikes_count?: number;
  reactions_count?: number;
  replies_count?: number;
  is_edited?: boolean;
  user?: {
    id: string;
    username?: string;
    full_name?: string;
    avatar_url?: string;
    verified?: boolean;
  };
  user_reactions?: {
    like?: boolean;
    dislike?: boolean;
    reactions?: string[];
  };
  replies?: Comment[];
}