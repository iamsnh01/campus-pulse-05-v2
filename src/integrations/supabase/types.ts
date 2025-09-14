export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.12 (cd3cf9e)"
  }
  public: {
    Tables: {
      activity_participants: {
        Row: {
          activity_id: string
          id: string
          joined_at: string | null
          left_at: string | null
          user_id: string
        }
        Insert: {
          activity_id: string
          id?: string
          joined_at?: string | null
          left_at?: string | null
          user_id: string
        }
        Update: {
          activity_id?: string
          id?: string
          joined_at?: string | null
          left_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_participants_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "group_activities"
            referencedColumns: ["id"]
          },
        ]
      }
      anonymous_posts: {
        Row: {
          category: string | null
          content: string
          created_at: string
          id: string
          image_url: string | null
          is_featured: boolean | null
          reactions_count: number | null
          replies_count: number | null
          updated_at: string
          user_id: string
          weekly_score: number | null
        }
        Insert: {
          category?: string | null
          content: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_featured?: boolean | null
          reactions_count?: number | null
          replies_count?: number | null
          updated_at?: string
          user_id: string
          weekly_score?: number | null
        }
        Update: {
          category?: string | null
          content?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_featured?: boolean | null
          reactions_count?: number | null
          replies_count?: number | null
          updated_at?: string
          user_id?: string
          weekly_score?: number | null
        }
        Relationships: []
      }
      anonymous_reactions: {
        Row: {
          created_at: string
          id: string
          post_id: string
          reaction_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          reaction_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          reaction_type?: string
          user_id?: string
        }
        Relationships: []
      }
      anonymous_replies: {
        Row: {
          content: string
          created_at: string
          id: string
          is_revealed: boolean | null
          post_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_revealed?: boolean | null
          post_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_revealed?: boolean | null
          post_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      bookmarks: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookmarks_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      call_signaling: {
        Row: {
          call_id: string
          created_at: string
          id: string
          receiver_id: string
          sender_id: string
          signal_data: Json
          signal_type: string
        }
        Insert: {
          call_id: string
          created_at?: string
          id?: string
          receiver_id: string
          sender_id: string
          signal_data: Json
          signal_type: string
        }
        Update: {
          call_id?: string
          created_at?: string
          id?: string
          receiver_id?: string
          sender_id?: string
          signal_data?: Json
          signal_type?: string
        }
        Relationships: []
      }
      campus_locations: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          latitude: number | null
          longitude: number | null
          name: string
          type: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
          name: string
          type?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
          name?: string
          type?: string
        }
        Relationships: []
      }
      campus_policies: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          is_active: boolean
          is_required: boolean
          max_value: number | null
          min_value: number | null
          rule_name: string
          updated_at: string
        }
        Insert: {
          category?: string
          created_at?: string
          description: string
          id?: string
          is_active?: boolean
          is_required?: boolean
          max_value?: number | null
          min_value?: number | null
          rule_name: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          is_required?: boolean
          max_value?: number | null
          min_value?: number | null
          rule_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      chat_themes: {
        Row: {
          background_type: string | null
          background_value: string | null
          bubble_style: string | null
          conversation_id: string | null
          created_at: string | null
          font_size: string | null
          group_id: string | null
          id: string
          primary_color: string | null
          secondary_color: string | null
          theme_name: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          background_type?: string | null
          background_value?: string | null
          bubble_style?: string | null
          conversation_id?: string | null
          created_at?: string | null
          font_size?: string | null
          group_id?: string | null
          id?: string
          primary_color?: string | null
          secondary_color?: string | null
          theme_name?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          background_type?: string | null
          background_value?: string | null
          bubble_style?: string | null
          conversation_id?: string | null
          created_at?: string | null
          font_size?: string | null
          group_id?: string | null
          id?: string
          primary_color?: string | null
          secondary_color?: string | null
          theme_name?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_themes_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      club_analytics: {
        Row: {
          club_id: string
          created_at: string
          date: string
          id: string
          metric_type: string
          metric_value: number
        }
        Insert: {
          club_id: string
          created_at?: string
          date?: string
          id?: string
          metric_type: string
          metric_value?: number
        }
        Update: {
          club_id?: string
          created_at?: string
          date?: string
          id?: string
          metric_type?: string
          metric_value?: number
        }
        Relationships: [
          {
            foreignKeyName: "club_analytics_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      club_applications: {
        Row: {
          application_data: Json | null
          club_id: string
          created_at: string
          id: string
          notes: string | null
          position: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["application_status"]
          updated_at: string
          user_id: string
          working_group_id: string | null
        }
        Insert: {
          application_data?: Json | null
          club_id: string
          created_at?: string
          id?: string
          notes?: string | null
          position?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
          user_id: string
          working_group_id?: string | null
        }
        Update: {
          application_data?: Json | null
          club_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          position?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
          user_id?: string
          working_group_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "club_applications_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_applications_working_group_id_fkey"
            columns: ["working_group_id"]
            isOneToOne: false
            referencedRelation: "club_working_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      club_channel_messages: {
        Row: {
          channel_id: string
          content: string
          created_at: string
          file_url: string | null
          id: string
          message_type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          channel_id: string
          content: string
          created_at?: string
          file_url?: string | null
          id?: string
          message_type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          channel_id?: string
          content?: string
          created_at?: string
          file_url?: string | null
          id?: string
          message_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_channel_messages_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "club_channels"
            referencedColumns: ["id"]
          },
        ]
      }
      club_channels: {
        Row: {
          club_id: string
          created_at: string
          created_by: string
          description: string | null
          id: string
          is_public: boolean
          name: string
          updated_at: string
          working_group_id: string | null
        }
        Insert: {
          club_id: string
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          is_public?: boolean
          name: string
          updated_at?: string
          working_group_id?: string | null
        }
        Update: {
          club_id?: string
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          is_public?: boolean
          name?: string
          updated_at?: string
          working_group_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "club_channels_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_channels_working_group_id_fkey"
            columns: ["working_group_id"]
            isOneToOne: false
            referencedRelation: "club_working_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      club_event_registrations: {
        Row: {
          attended: boolean | null
          event_id: string
          id: string
          registered_at: string
          user_id: string
        }
        Insert: {
          attended?: boolean | null
          event_id: string
          id?: string
          registered_at?: string
          user_id: string
        }
        Update: {
          attended?: boolean | null
          event_id?: string
          id?: string
          registered_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_event_registrations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "club_events"
            referencedColumns: ["id"]
          },
        ]
      }
      club_events: {
        Row: {
          attendee_count: number
          banner_url: string | null
          club_id: string
          created_at: string
          created_by: string
          description: string | null
          event_date: string
          id: string
          is_public: boolean
          max_attendees: number | null
          registration_required: boolean
          status: Database["public"]["Enums"]["event_status"]
          title: string
          updated_at: string
          venue: string | null
        }
        Insert: {
          attendee_count?: number
          banner_url?: string | null
          club_id: string
          created_at?: string
          created_by: string
          description?: string | null
          event_date: string
          id?: string
          is_public?: boolean
          max_attendees?: number | null
          registration_required?: boolean
          status?: Database["public"]["Enums"]["event_status"]
          title: string
          updated_at?: string
          venue?: string | null
        }
        Update: {
          attendee_count?: number
          banner_url?: string | null
          club_id?: string
          created_at?: string
          created_by?: string
          description?: string | null
          event_date?: string
          id?: string
          is_public?: boolean
          max_attendees?: number | null
          registration_required?: boolean
          status?: Database["public"]["Enums"]["event_status"]
          title?: string
          updated_at?: string
          venue?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "club_events_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      club_members: {
        Row: {
          club_id: string
          id: string
          invited_by: string | null
          joined_at: string
          role: Database["public"]["Enums"]["club_member_role"]
          user_id: string
        }
        Insert: {
          club_id: string
          id?: string
          invited_by?: string | null
          joined_at?: string
          role?: Database["public"]["Enums"]["club_member_role"]
          user_id: string
        }
        Update: {
          club_id?: string
          id?: string
          invited_by?: string | null
          joined_at?: string
          role?: Database["public"]["Enums"]["club_member_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_members_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      club_poll_votes: {
        Row: {
          created_at: string
          id: string
          option_index: number
          poll_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          option_index: number
          poll_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          option_index?: number
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "club_polls"
            referencedColumns: ["id"]
          },
        ]
      }
      club_polls: {
        Row: {
          club_id: string
          created_at: string
          created_by: string
          description: string | null
          expires_at: string | null
          id: string
          is_public: boolean
          options: Json
          title: string
          updated_at: string
        }
        Insert: {
          club_id: string
          created_at?: string
          created_by: string
          description?: string | null
          expires_at?: string | null
          id?: string
          is_public?: boolean
          options?: Json
          title: string
          updated_at?: string
        }
        Update: {
          club_id?: string
          created_at?: string
          created_by?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          is_public?: boolean
          options?: Json
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_polls_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      club_posts: {
        Row: {
          club_id: string
          comments_count: number
          content: string
          created_at: string
          created_by: string
          id: string
          image_url: string | null
          is_announcement: boolean
          is_public: boolean
          likes_count: number
          pinned: boolean
          title: string | null
          updated_at: string
        }
        Insert: {
          club_id: string
          comments_count?: number
          content: string
          created_at?: string
          created_by: string
          id?: string
          image_url?: string | null
          is_announcement?: boolean
          is_public?: boolean
          likes_count?: number
          pinned?: boolean
          title?: string | null
          updated_at?: string
        }
        Update: {
          club_id?: string
          comments_count?: number
          content?: string
          created_at?: string
          created_by?: string
          id?: string
          image_url?: string | null
          is_announcement?: boolean
          is_public?: boolean
          likes_count?: number
          pinned?: boolean
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_posts_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      club_resources: {
        Row: {
          club_id: string
          created_at: string
          description: string | null
          file_size: number | null
          file_type: string
          file_url: string
          id: string
          title: string
          updated_at: string
          uploaded_by: string
          visibility: string
          working_group_id: string | null
        }
        Insert: {
          club_id: string
          created_at?: string
          description?: string | null
          file_size?: number | null
          file_type: string
          file_url: string
          id?: string
          title: string
          updated_at?: string
          uploaded_by: string
          visibility?: string
          working_group_id?: string | null
        }
        Update: {
          club_id?: string
          created_at?: string
          description?: string | null
          file_size?: number | null
          file_type?: string
          file_url?: string
          id?: string
          title?: string
          updated_at?: string
          uploaded_by?: string
          visibility?: string
          working_group_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "club_resources_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_resources_working_group_id_fkey"
            columns: ["working_group_id"]
            isOneToOne: false
            referencedRelation: "club_working_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      club_tasks: {
        Row: {
          assigned_by: string
          assigned_to: string | null
          club_id: string
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          priority: number | null
          status: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at: string
          working_group_id: string | null
        }
        Insert: {
          assigned_by: string
          assigned_to?: string | null
          club_id: string
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: number | null
          status?: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at?: string
          working_group_id?: string | null
        }
        Update: {
          assigned_by?: string
          assigned_to?: string | null
          club_id?: string
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: number | null
          status?: Database["public"]["Enums"]["task_status"]
          title?: string
          updated_at?: string
          working_group_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "club_tasks_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_tasks_working_group_id_fkey"
            columns: ["working_group_id"]
            isOneToOne: false
            referencedRelation: "club_working_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      club_working_groups: {
        Row: {
          club_id: string
          created_at: string
          created_by: string
          description: string | null
          id: string
          lead_id: string | null
          member_count: number
          name: string
          updated_at: string
        }
        Insert: {
          club_id: string
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          lead_id?: string | null
          member_count?: number
          name: string
          updated_at?: string
        }
        Update: {
          club_id?: string
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          lead_id?: string | null
          member_count?: number
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_working_groups_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      clubs: {
        Row: {
          allow_member_events: boolean
          allow_member_posts: boolean
          approved_at: string | null
          approved_by: string | null
          banner_url: string | null
          college: string
          created_at: string
          description: string | null
          dm_permissions: string
          external_links: Json | null
          id: string
          instagram_url: string | null
          join_policy: Database["public"]["Enums"]["join_policy"]
          linkedin_url: string | null
          logo_url: string | null
          member_count: number
          name: string
          owner_id: string
          public_profile: boolean
          rejection_reason: string | null
          status: Database["public"]["Enums"]["club_status"]
          tags: string[] | null
          theme_color: string | null
          type: Database["public"]["Enums"]["club_type"]
          updated_at: string
          website_url: string | null
        }
        Insert: {
          allow_member_events?: boolean
          allow_member_posts?: boolean
          approved_at?: string | null
          approved_by?: string | null
          banner_url?: string | null
          college: string
          created_at?: string
          description?: string | null
          dm_permissions?: string
          external_links?: Json | null
          id?: string
          instagram_url?: string | null
          join_policy?: Database["public"]["Enums"]["join_policy"]
          linkedin_url?: string | null
          logo_url?: string | null
          member_count?: number
          name: string
          owner_id: string
          public_profile?: boolean
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["club_status"]
          tags?: string[] | null
          theme_color?: string | null
          type?: Database["public"]["Enums"]["club_type"]
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          allow_member_events?: boolean
          allow_member_posts?: boolean
          approved_at?: string | null
          approved_by?: string | null
          banner_url?: string | null
          college?: string
          created_at?: string
          description?: string | null
          dm_permissions?: string
          external_links?: Json | null
          id?: string
          instagram_url?: string | null
          join_policy?: Database["public"]["Enums"]["join_policy"]
          linkedin_url?: string | null
          logo_url?: string | null
          member_count?: number
          name?: string
          owner_id?: string
          public_profile?: boolean
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["club_status"]
          tags?: string[] | null
          theme_color?: string | null
          type?: Database["public"]["Enums"]["club_type"]
          updated_at?: string
          website_url?: string | null
        }
        Relationships: []
      }
      colleges: {
        Row: {
          city: string | null
          country: string | null
          created_at: string | null
          created_by: string | null
          id: string
          is_active: boolean | null
          name: string
          state: string | null
          type: string | null
          updated_at: string | null
          website: string | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          state?: string | null
          type?: string | null
          updated_at?: string | null
          website?: string | null
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          state?: string | null
          type?: string | null
          updated_at?: string | null
          website?: string | null
        }
        Relationships: []
      }
      comment_reactions: {
        Row: {
          comment_id: string
          created_at: string | null
          id: string
          reaction_type: string
          user_id: string
        }
        Insert: {
          comment_id: string
          created_at?: string | null
          id?: string
          reaction_type: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string | null
          id?: string
          reaction_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_reactions_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          content: string
          created_at: string
          depth: number | null
          dislikes_count: number | null
          id: string
          is_edited: boolean | null
          likes_count: number | null
          parent_id: string | null
          post_id: string
          reactions_count: number | null
          replies_count: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          depth?: number | null
          dislikes_count?: number | null
          id?: string
          is_edited?: boolean | null
          likes_count?: number | null
          parent_id?: string | null
          post_id: string
          reactions_count?: number | null
          replies_count?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          depth?: number | null
          dislikes_count?: number | null
          id?: string
          is_edited?: boolean | null
          likes_count?: number | null
          parent_id?: string | null
          post_id?: string
          reactions_count?: number | null
          replies_count?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      connection_requests: {
        Row: {
          created_at: string
          id: string
          message: string | null
          receiver_id: string
          sender_id: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          message?: string | null
          receiver_id: string
          sender_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string | null
          receiver_id?: string
          sender_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      conversation_themes: {
        Row: {
          background_type: string
          background_value: string
          bubble_style: string
          conversation_id: string
          created_at: string
          created_by: string | null
          font_size: string
          id: string
          primary_color: string
          secondary_color: string
          theme_name: string | null
          updated_at: string
        }
        Insert: {
          background_type?: string
          background_value?: string
          bubble_style?: string
          conversation_id: string
          created_at?: string
          created_by?: string | null
          font_size?: string
          id?: string
          primary_color?: string
          secondary_color?: string
          theme_name?: string | null
          updated_at?: string
        }
        Update: {
          background_type?: string
          background_value?: string
          bubble_style?: string
          conversation_id?: string
          created_at?: string
          created_by?: string | null
          font_size?: string
          id?: string
          primary_color?: string
          secondary_color?: string
          theme_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      custom_stickers: {
        Row: {
          category: string | null
          created_at: string | null
          id: string
          image_url: string
          is_animated: boolean | null
          name: string
          user_id: string
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          id?: string
          image_url: string
          is_animated?: boolean | null
          name: string
          user_id: string
        }
        Update: {
          category?: string | null
          created_at?: string | null
          id?: string
          image_url?: string
          is_animated?: boolean | null
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      enhanced_messages: {
        Row: {
          content: string | null
          created_at: string | null
          deleted_at: string | null
          delivered_at: string | null
          delivery_status: string | null
          edited_at: string | null
          file_name: string | null
          file_size: number | null
          group_id: string | null
          id: string
          is_pinned: boolean | null
          is_starred: boolean | null
          media_type: string | null
          media_url: string | null
          message_type: string | null
          quoted_message_id: string | null
          read_at: string | null
          receiver_id: string | null
          reply_to: string | null
          sender_id: string
        }
        Insert: {
          content?: string | null
          created_at?: string | null
          deleted_at?: string | null
          delivered_at?: string | null
          delivery_status?: string | null
          edited_at?: string | null
          file_name?: string | null
          file_size?: number | null
          group_id?: string | null
          id?: string
          is_pinned?: boolean | null
          is_starred?: boolean | null
          media_type?: string | null
          media_url?: string | null
          message_type?: string | null
          quoted_message_id?: string | null
          read_at?: string | null
          receiver_id?: string | null
          reply_to?: string | null
          sender_id: string
        }
        Update: {
          content?: string | null
          created_at?: string | null
          deleted_at?: string | null
          delivered_at?: string | null
          delivery_status?: string | null
          edited_at?: string | null
          file_name?: string | null
          file_size?: number | null
          group_id?: string | null
          id?: string
          is_pinned?: boolean | null
          is_starred?: boolean | null
          media_type?: string | null
          media_url?: string | null
          message_type?: string | null
          quoted_message_id?: string | null
          read_at?: string | null
          receiver_id?: string | null
          reply_to?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enhanced_messages_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enhanced_messages_quoted_message_id_fkey"
            columns: ["quoted_message_id"]
            isOneToOne: false
            referencedRelation: "enhanced_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enhanced_messages_reply_to_fkey"
            columns: ["reply_to"]
            isOneToOne: false
            referencedRelation: "enhanced_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      event_attendees: {
        Row: {
          event_id: string
          id: string
          notes: string | null
          plus_ones: number | null
          rsvp_date: string
          status: string
          user_id: string
        }
        Insert: {
          event_id: string
          id?: string
          notes?: string | null
          plus_ones?: number | null
          rsvp_date?: string
          status?: string
          user_id: string
        }
        Update: {
          event_id?: string
          id?: string
          notes?: string | null
          plus_ones?: number | null
          rsvp_date?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      event_form_submissions: {
        Row: {
          answers: Json
          form_id: string
          id: string
          submitted_at: string
          submitted_by: string | null
        }
        Insert: {
          answers?: Json
          form_id: string
          id?: string
          submitted_at?: string
          submitted_by?: string | null
        }
        Update: {
          answers?: Json
          form_id?: string
          id?: string
          submitted_at?: string
          submitted_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_form_submissions_form_id_fkey"
            columns: ["form_id"]
            isOneToOne: false
            referencedRelation: "event_forms"
            referencedColumns: ["id"]
          },
        ]
      }
      event_forms: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          event_id: string
          id: string
          is_public: boolean
          notify_all: boolean
          schema: Json
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          event_id: string
          id?: string
          is_public?: boolean
          notify_all?: boolean
          schema?: Json
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          event_id?: string
          id?: string
          is_public?: boolean
          notify_all?: boolean
          schema?: Json
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      event_templates: {
        Row: {
          branding: Json
          category: string
          created_at: string
          created_by: string | null
          custom_fields: Json
          default_fields: Json
          description: string | null
          id: string
          is_public: boolean
          name: string
          updated_at: string
          usage_count: number
        }
        Insert: {
          branding?: Json
          category: string
          created_at?: string
          created_by?: string | null
          custom_fields?: Json
          default_fields?: Json
          description?: string | null
          id?: string
          is_public?: boolean
          name: string
          updated_at?: string
          usage_count?: number
        }
        Update: {
          branding?: Json
          category?: string
          created_at?: string
          created_by?: string | null
          custom_fields?: Json
          default_fields?: Json
          description?: string | null
          id?: string
          is_public?: boolean
          name?: string
          updated_at?: string
          usage_count?: number
        }
        Relationships: []
      }
      events: {
        Row: {
          accessibility_features: Json
          age_restriction: string
          allow_plus_ones: boolean
          attendees_count: number
          backup_plan: string | null
          branding: Json
          category: string
          check_ins: number
          co_hosts: string[] | null
          compliance_score: number
          compliance_status: string
          cover_image_url: string | null
          created_at: string
          custom_fields: Json
          date: string
          description: string
          dress_code: string | null
          emergency_contacts: Json
          end_time: string | null
          engagement_metrics: Json
          featured_until: string | null
          feedback_count: number
          feedback_rating: number | null
          hashtags: string[] | null
          id: string
          is_live: boolean
          is_private: boolean
          is_trending: boolean
          live_stream_url: string | null
          location: string
          max_attendees: number
          moderation_status: string
          organizer_id: string
          organizer_name: string
          promotion_settings: Json
          recording_url: string | null
          safety_features: Json
          social_shares: number
          template_id: string | null
          time: string
          title: string
          trending_score: number
          updated_at: string
          viral_score: number
          weather_dependent: boolean
        }
        Insert: {
          accessibility_features?: Json
          age_restriction?: string
          allow_plus_ones?: boolean
          attendees_count?: number
          backup_plan?: string | null
          branding?: Json
          category: string
          check_ins?: number
          co_hosts?: string[] | null
          compliance_score?: number
          compliance_status?: string
          cover_image_url?: string | null
          created_at?: string
          custom_fields?: Json
          date: string
          description: string
          dress_code?: string | null
          emergency_contacts?: Json
          end_time?: string | null
          engagement_metrics?: Json
          featured_until?: string | null
          feedback_count?: number
          feedback_rating?: number | null
          hashtags?: string[] | null
          id?: string
          is_live?: boolean
          is_private?: boolean
          is_trending?: boolean
          live_stream_url?: string | null
          location: string
          max_attendees?: number
          moderation_status?: string
          organizer_id: string
          organizer_name: string
          promotion_settings?: Json
          recording_url?: string | null
          safety_features?: Json
          social_shares?: number
          template_id?: string | null
          time: string
          title: string
          trending_score?: number
          updated_at?: string
          viral_score?: number
          weather_dependent?: boolean
        }
        Update: {
          accessibility_features?: Json
          age_restriction?: string
          allow_plus_ones?: boolean
          attendees_count?: number
          backup_plan?: string | null
          branding?: Json
          category?: string
          check_ins?: number
          co_hosts?: string[] | null
          compliance_score?: number
          compliance_status?: string
          cover_image_url?: string | null
          created_at?: string
          custom_fields?: Json
          date?: string
          description?: string
          dress_code?: string | null
          emergency_contacts?: Json
          end_time?: string | null
          engagement_metrics?: Json
          featured_until?: string | null
          feedback_count?: number
          feedback_rating?: number | null
          hashtags?: string[] | null
          id?: string
          is_live?: boolean
          is_private?: boolean
          is_trending?: boolean
          live_stream_url?: string | null
          location?: string
          max_attendees?: number
          moderation_status?: string
          organizer_id?: string
          organizer_name?: string
          promotion_settings?: Json
          recording_url?: string | null
          safety_features?: Json
          social_shares?: number
          template_id?: string | null
          time?: string
          title?: string
          trending_score?: number
          updated_at?: string
          viral_score?: number
          weather_dependent?: boolean
        }
        Relationships: []
      }
      followers: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: []
      }
      group_activities: {
        Row: {
          activity_type: string
          data: Json | null
          ended_at: string | null
          group_id: string
          id: string
          is_active: boolean | null
          started_at: string | null
          started_by: string
          title: string
        }
        Insert: {
          activity_type: string
          data?: Json | null
          ended_at?: string | null
          group_id: string
          id?: string
          is_active?: boolean | null
          started_at?: string | null
          started_by: string
          title: string
        }
        Update: {
          activity_type?: string
          data?: Json | null
          ended_at?: string | null
          group_id?: string
          id?: string
          is_active?: boolean | null
          started_at?: string | null
          started_by?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_activities_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      group_chat_members: {
        Row: {
          group_id: string
          id: string
          joined_at: string | null
          role: string | null
          user_id: string
        }
        Insert: {
          group_id: string
          id?: string
          joined_at?: string | null
          role?: string | null
          user_id: string
        }
        Update: {
          group_id?: string
          id?: string
          joined_at?: string | null
          role?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_chat_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      group_chats: {
        Row: {
          allow_activities: boolean | null
          allow_member_invite: boolean | null
          allow_mentions: boolean | null
          allow_polls: boolean | null
          auto_download_media: boolean | null
          avatar_url: string | null
          created_at: string | null
          created_by: string
          description: string | null
          id: string
          max_members: number | null
          media_visibility: string | null
          member_count: number | null
          name: string
          theme_id: string | null
          updated_at: string | null
          vanish_mode_enabled: boolean | null
        }
        Insert: {
          allow_activities?: boolean | null
          allow_member_invite?: boolean | null
          allow_mentions?: boolean | null
          allow_polls?: boolean | null
          auto_download_media?: boolean | null
          avatar_url?: string | null
          created_at?: string | null
          created_by: string
          description?: string | null
          id?: string
          max_members?: number | null
          media_visibility?: string | null
          member_count?: number | null
          name: string
          theme_id?: string | null
          updated_at?: string | null
          vanish_mode_enabled?: boolean | null
        }
        Update: {
          allow_activities?: boolean | null
          allow_member_invite?: boolean | null
          allow_mentions?: boolean | null
          allow_polls?: boolean | null
          auto_download_media?: boolean | null
          avatar_url?: string | null
          created_at?: string | null
          created_by?: string
          description?: string | null
          id?: string
          max_members?: number | null
          media_visibility?: string | null
          member_count?: number | null
          name?: string
          theme_id?: string | null
          updated_at?: string | null
          vanish_mode_enabled?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "group_chats_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "chat_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      group_media: {
        Row: {
          caption: string | null
          created_at: string | null
          group_id: string
          id: string
          media_type: string
          media_url: string
          thumbnail_url: string | null
          uploaded_by: string
        }
        Insert: {
          caption?: string | null
          created_at?: string | null
          group_id: string
          id?: string
          media_type: string
          media_url: string
          thumbnail_url?: string | null
          uploaded_by: string
        }
        Update: {
          caption?: string | null
          created_at?: string | null
          group_id?: string
          id?: string
          media_type?: string
          media_url?: string
          thumbnail_url?: string | null
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_media_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      group_polls: {
        Row: {
          allow_multiple: boolean | null
          anonymous_voting: boolean | null
          created_at: string | null
          created_by: string
          expires_at: string | null
          group_id: string
          id: string
          options: Json
          question: string
        }
        Insert: {
          allow_multiple?: boolean | null
          anonymous_voting?: boolean | null
          created_at?: string | null
          created_by: string
          expires_at?: string | null
          group_id: string
          id?: string
          options: Json
          question: string
        }
        Update: {
          allow_multiple?: boolean | null
          anonymous_voting?: boolean | null
          created_at?: string | null
          created_by?: string
          expires_at?: string | null
          group_id?: string
          id?: string
          options?: Json
          question?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_polls_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      group_settings: {
        Row: {
          created_at: string | null
          disappearing_duration: number | null
          disappearing_messages: boolean | null
          group_id: string
          id: string
          join_via_link: boolean | null
          only_admins_edit_info: boolean | null
          only_admins_message: boolean | null
          show_member_add_history: boolean | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          disappearing_duration?: number | null
          disappearing_messages?: boolean | null
          group_id: string
          id?: string
          join_via_link?: boolean | null
          only_admins_edit_info?: boolean | null
          only_admins_message?: boolean | null
          show_member_add_history?: boolean | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          disappearing_duration?: number | null
          disappearing_messages?: boolean | null
          group_id?: string
          id?: string
          join_via_link?: boolean | null
          only_admins_edit_info?: boolean | null
          only_admins_message?: boolean | null
          show_member_add_history?: boolean | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "group_settings_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: true
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      lens_of_truth_chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          media_url: string | null
          message_type: string | null
          reactions: Json | null
          user_avatar: string | null
          user_id: string | null
          username: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          media_url?: string | null
          message_type?: string | null
          reactions?: Json | null
          user_avatar?: string | null
          user_id?: string | null
          username: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          media_url?: string | null
          message_type?: string | null
          reactions?: Json | null
          user_avatar?: string | null
          user_id?: string | null
          username?: string
        }
        Relationships: []
      }
      lens_of_truth_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          post_id: string | null
          updated_at: string
          user_avatar: string | null
          user_id: string | null
          username: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          post_id?: string | null
          updated_at?: string
          user_avatar?: string | null
          user_id?: string | null
          username: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          post_id?: string | null
          updated_at?: string
          user_avatar?: string | null
          user_id?: string | null
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "lens_of_truth_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "lens_of_truth_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      lens_of_truth_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          post_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lens_of_truth_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "lens_of_truth_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      lens_of_truth_posts: {
        Row: {
          badges: string[] | null
          caption: string
          comments_count: number | null
          created_at: string
          id: string
          image_url: string
          likes_count: number | null
          score: number | null
          updated_at: string
          user_avatar: string | null
          user_id: string | null
          username: string
        }
        Insert: {
          badges?: string[] | null
          caption: string
          comments_count?: number | null
          created_at?: string
          id?: string
          image_url: string
          likes_count?: number | null
          score?: number | null
          updated_at?: string
          user_avatar?: string | null
          user_id?: string | null
          username: string
        }
        Update: {
          badges?: string[] | null
          caption?: string
          comments_count?: number | null
          created_at?: string
          id?: string
          image_url?: string
          likes_count?: number | null
          score?: number | null
          updated_at?: string
          user_avatar?: string | null
          user_id?: string | null
          username?: string
        }
        Relationships: []
      }
      likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      match_feedback: {
        Row: {
          created_at: string
          feedback_reason: string | null
          feedback_type: string
          id: string
          match_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          feedback_reason?: string | null
          feedback_type: string
          id?: string
          match_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          feedback_reason?: string | null
          feedback_type?: string
          id?: string
          match_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_feedback_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "user_matches"
            referencedColumns: ["id"]
          },
        ]
      }
      message_effects: {
        Row: {
          created_at: string | null
          effect_type: string
          id: string
          message_id: string
          triggered_by: string | null
        }
        Insert: {
          created_at?: string | null
          effect_type: string
          id?: string
          message_id: string
          triggered_by?: string | null
        }
        Update: {
          created_at?: string | null
          effect_type?: string
          id?: string
          message_id?: string
          triggered_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "message_effects_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "enhanced_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      message_mentions: {
        Row: {
          created_at: string | null
          id: string
          mentioned_user_id: string
          message_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          mentioned_user_id: string
          message_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          mentioned_user_id?: string
          message_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_mentions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "enhanced_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      message_receipts: {
        Row: {
          delivered_at: string | null
          id: string
          message_id: string
          read_at: string | null
          user_id: string
        }
        Insert: {
          delivered_at?: string | null
          id?: string
          message_id: string
          read_at?: string | null
          user_id: string
        }
        Update: {
          delivered_at?: string | null
          id?: string
          message_id?: string
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_receipts_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "enhanced_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string | null
          created_at: string
          file_name: string | null
          file_size: number | null
          id: string
          media_type: string | null
          media_url: string | null
          message_type: string | null
          read: boolean | null
          receiver_id: string
          sender_id: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          file_name?: string | null
          file_size?: number | null
          id?: string
          media_type?: string | null
          media_url?: string | null
          message_type?: string | null
          read?: boolean | null
          receiver_id: string
          sender_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          file_name?: string | null
          file_size?: number | null
          id?: string
          media_type?: string | null
          media_url?: string | null
          message_type?: string | null
          read?: boolean | null
          receiver_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      mutual_connections: {
        Row: {
          id: string
          last_calculated: string
          mutual_connections: string[] | null
          mutual_count: number
          user1_id: string
          user2_id: string
        }
        Insert: {
          id?: string
          last_calculated?: string
          mutual_connections?: string[] | null
          mutual_count?: number
          user1_id: string
          user2_id: string
        }
        Update: {
          id?: string
          last_calculated?: string
          mutual_connections?: string[] | null
          mutual_count?: number
          user1_id?: string
          user2_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          read: boolean | null
          related_post_id: string | null
          related_user_id: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          read?: boolean | null
          related_post_id?: string | null
          related_user_id?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          read?: boolean | null
          related_post_id?: string | null
          related_user_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_related_post_id_fkey"
            columns: ["related_post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_votes: {
        Row: {
          created_at: string | null
          id: string
          option_ids: number[]
          poll_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          option_ids: number[]
          poll_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          option_ids?: number[]
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "group_polls"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          comments_count: number | null
          content: string
          created_at: string
          id: string
          image_url: string | null
          likes_count: number | null
          media_type: string | null
          updated_at: string
          user_id: string
          video_url: string | null
        }
        Insert: {
          comments_count?: number | null
          content: string
          created_at?: string
          id?: string
          image_url?: string | null
          likes_count?: number | null
          media_type?: string | null
          updated_at?: string
          user_id: string
          video_url?: string | null
        }
        Update: {
          comments_count?: number | null
          content?: string
          created_at?: string
          id?: string
          image_url?: string | null
          likes_count?: number | null
          media_type?: string | null
          updated_at?: string
          user_id?: string
          video_url?: string | null
        }
        Relationships: []
      }
      profile_visits: {
        Row: {
          id: string
          visited_at: string
          visited_profile_id: string
          visitor_id: string
        }
        Insert: {
          id?: string
          visited_at?: string
          visited_profile_id: string
          visitor_id: string
        }
        Update: {
          id?: string
          visited_at?: string
          visited_profile_id?: string
          visitor_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          achievements_count: number | null
          anonymous_nickname: string | null
          avatar_url: string | null
          badges: string[] | null
          batch: string | null
          bio: string | null
          blog_url: string | null
          certification_urls: string[] | null
          clubs: string[] | null
          college_name: string
          created_at: string | null
          crush_tag: string | null
          department: string
          email: string
          extracurricular: string[] | null
          full_name: string
          gender: Database["public"]["Enums"]["gender_type"]
          github_url: string | null
          graduation_year: number | null
          id: string
          instagram_url: string | null
          interests: string[] | null
          is_verified: boolean | null
          last_active_at: string | null
          linkedin_url: string | null
          major: string | null
          profile_music_url: string | null
          profile_pic_url: string
          profile_views: number | null
          profile_visibility: string | null
          project_links: string[] | null
          relationship_status:
            | Database["public"]["Enums"]["relationship_status_type"]
            | null
          skills: string[] | null
          skills_or_interests: string[] | null
          status: Database["public"]["Enums"]["status_type"] | null
          theme_skin: Database["public"]["Enums"]["theme_skin_type"] | null
          trial_expires_at: string | null
          university: string | null
          updated_at: string | null
          username: string
          verification_status:
            | Database["public"]["Enums"]["verification_status"]
            | null
          verified: boolean
          year_of_study: number
        }
        Insert: {
          achievements_count?: number | null
          anonymous_nickname?: string | null
          avatar_url?: string | null
          badges?: string[] | null
          batch?: string | null
          bio?: string | null
          blog_url?: string | null
          certification_urls?: string[] | null
          clubs?: string[] | null
          college_name: string
          created_at?: string | null
          crush_tag?: string | null
          department: string
          email: string
          extracurricular?: string[] | null
          full_name: string
          gender?: Database["public"]["Enums"]["gender_type"]
          github_url?: string | null
          graduation_year?: number | null
          id: string
          instagram_url?: string | null
          interests?: string[] | null
          is_verified?: boolean | null
          last_active_at?: string | null
          linkedin_url?: string | null
          major?: string | null
          profile_music_url?: string | null
          profile_pic_url: string
          profile_views?: number | null
          profile_visibility?: string | null
          project_links?: string[] | null
          relationship_status?:
            | Database["public"]["Enums"]["relationship_status_type"]
            | null
          skills?: string[] | null
          skills_or_interests?: string[] | null
          status?: Database["public"]["Enums"]["status_type"] | null
          theme_skin?: Database["public"]["Enums"]["theme_skin_type"] | null
          trial_expires_at?: string | null
          university?: string | null
          updated_at?: string | null
          username: string
          verification_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
          verified?: boolean
          year_of_study?: number
        }
        Update: {
          achievements_count?: number | null
          anonymous_nickname?: string | null
          avatar_url?: string | null
          badges?: string[] | null
          batch?: string | null
          bio?: string | null
          blog_url?: string | null
          certification_urls?: string[] | null
          clubs?: string[] | null
          college_name?: string
          created_at?: string | null
          crush_tag?: string | null
          department?: string
          email?: string
          extracurricular?: string[] | null
          full_name?: string
          gender?: Database["public"]["Enums"]["gender_type"]
          github_url?: string | null
          graduation_year?: number | null
          id?: string
          instagram_url?: string | null
          interests?: string[] | null
          is_verified?: boolean | null
          last_active_at?: string | null
          linkedin_url?: string | null
          major?: string | null
          profile_music_url?: string | null
          profile_pic_url?: string
          profile_views?: number | null
          profile_visibility?: string | null
          project_links?: string[] | null
          relationship_status?:
            | Database["public"]["Enums"]["relationship_status_type"]
            | null
          skills?: string[] | null
          skills_or_interests?: string[] | null
          status?: Database["public"]["Enums"]["status_type"] | null
          theme_skin?: Database["public"]["Enums"]["theme_skin_type"] | null
          trial_expires_at?: string | null
          university?: string | null
          updated_at?: string | null
          username?: string
          verification_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
          verified?: boolean
          year_of_study?: number
        }
        Relationships: []
      }
      search_history: {
        Row: {
          clicked_profiles: string[] | null
          filters_used: Json | null
          id: string
          results_count: number | null
          search_query: string
          searched_at: string
          user_id: string
        }
        Insert: {
          clicked_profiles?: string[] | null
          filters_used?: Json | null
          id?: string
          results_count?: number | null
          search_query: string
          searched_at?: string
          user_id: string
        }
        Update: {
          clicked_profiles?: string[] | null
          filters_used?: Json | null
          id?: string
          results_count?: number | null
          search_query?: string
          searched_at?: string
          user_id?: string
        }
        Relationships: []
      }
      starred_messages: {
        Row: {
          id: string
          message_id: string
          starred_at: string | null
          user_id: string
        }
        Insert: {
          id?: string
          message_id: string
          starred_at?: string | null
          user_id: string
        }
        Update: {
          id?: string
          message_id?: string
          starred_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "starred_messages_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "enhanced_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "starred_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sticker_pack_items: {
        Row: {
          id: string
          pack_id: string
          position: number | null
          sticker_id: string
        }
        Insert: {
          id?: string
          pack_id: string
          position?: number | null
          sticker_id: string
        }
        Update: {
          id?: string
          pack_id?: string
          position?: number | null
          sticker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sticker_pack_items_pack_id_fkey"
            columns: ["pack_id"]
            isOneToOne: false
            referencedRelation: "sticker_packs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sticker_pack_items_sticker_id_fkey"
            columns: ["sticker_id"]
            isOneToOne: false
            referencedRelation: "custom_stickers"
            referencedColumns: ["id"]
          },
        ]
      }
      sticker_packs: {
        Row: {
          cover_image_url: string | null
          created_at: string | null
          creator_id: string
          description: string | null
          id: string
          is_public: boolean | null
          name: string
        }
        Insert: {
          cover_image_url?: string | null
          created_at?: string | null
          creator_id: string
          description?: string | null
          id?: string
          is_public?: boolean | null
          name: string
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string | null
          creator_id?: string
          description?: string | null
          id?: string
          is_public?: boolean | null
          name?: string
        }
        Relationships: []
      }
      stories: {
        Row: {
          content: string | null
          created_at: string
          expires_at: string
          id: string
          image_url: string | null
          user_id: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          image_url?: string | null
          user_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          image_url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      student_verifications: {
        Row: {
          branch_major: string
          college_name: string
          created_at: string
          full_name: string
          id: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          roll_number: string
          selfie_url: string | null
          status: Database["public"]["Enums"]["verification_status"]
          student_id_url: string | null
          updated_at: string
          user_id: string
          verified: boolean
          video_url: string | null
          year_batch: string
        }
        Insert: {
          branch_major: string
          college_name: string
          created_at?: string
          full_name: string
          id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          roll_number: string
          selfie_url?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
          student_id_url?: string | null
          updated_at?: string
          user_id: string
          verified?: boolean
          video_url?: string | null
          year_batch: string
        }
        Update: {
          branch_major?: string
          college_name?: string
          created_at?: string
          full_name?: string
          id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          roll_number?: string
          selfie_url?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
          student_id_url?: string | null
          updated_at?: string
          user_id?: string
          verified?: boolean
          video_url?: string | null
          year_batch?: string
        }
        Relationships: []
      }
      team_applications: {
        Row: {
          applied_at: string
          id: string
          message: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          skills_offered: string[] | null
          status: string
          team_id: string
          user_id: string
        }
        Insert: {
          applied_at?: string
          id?: string
          message?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          skills_offered?: string[] | null
          status?: string
          team_id: string
          user_id: string
        }
        Update: {
          applied_at?: string
          id?: string
          message?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          skills_offered?: string[] | null
          status?: string
          team_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_applications_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          id: string
          joined_at: string
          role: string
          skills_contribution: string[] | null
          status: string
          team_id: string
          user_id: string
        }
        Insert: {
          id?: string
          joined_at?: string
          role?: string
          skills_contribution?: string[] | null
          status?: string
          team_id: string
          user_id: string
        }
        Update: {
          id?: string
          joined_at?: string
          role?: string
          skills_contribution?: string[] | null
          status?: string
          team_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          created_at: string
          created_by: string
          current_members: number
          deadline: string | null
          description: string | null
          id: string
          location: string | null
          max_members: number
          name: string
          project_type: string
          remote_allowed: boolean | null
          requirements: string | null
          skills_needed: string[] | null
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          current_members?: number
          deadline?: string | null
          description?: string | null
          id?: string
          location?: string | null
          max_members?: number
          name: string
          project_type?: string
          remote_allowed?: boolean | null
          requirements?: string | null
          skills_needed?: string[] | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          current_members?: number
          deadline?: string | null
          description?: string | null
          id?: string
          location?: string | null
          max_members?: number
          name?: string
          project_type?: string
          remote_allowed?: boolean | null
          requirements?: string | null
          skills_needed?: string[] | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      typing_indicators: {
        Row: {
          conversation_id: string | null
          group_id: string | null
          id: string
          is_typing: boolean | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          conversation_id?: string | null
          group_id?: string | null
          id?: string
          is_typing?: boolean | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          conversation_id?: string | null
          group_id?: string | null
          id?: string
          is_typing?: boolean | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "typing_indicators_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      user_achievements: {
        Row: {
          achievement_date: string | null
          category: string
          certificate_url: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          tags: string[] | null
          title: string
          updated_at: string
          user_id: string
          visibility: string
        }
        Insert: {
          achievement_date?: string | null
          category?: string
          certificate_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string
          user_id: string
          visibility?: string
        }
        Update: {
          achievement_date?: string | null
          category?: string
          certificate_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: []
      }
      user_calls: {
        Row: {
          answer_data: Json | null
          answered_at: string | null
          call_quality: string | null
          call_type: string
          caller_id: string
          created_at: string
          duration: number | null
          ended_at: string | null
          id: string
          offer_data: Json | null
          receiver_id: string
          rejection_reason: string | null
          started_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          answer_data?: Json | null
          answered_at?: string | null
          call_quality?: string | null
          call_type: string
          caller_id: string
          created_at?: string
          duration?: number | null
          ended_at?: string | null
          id?: string
          offer_data?: Json | null
          receiver_id: string
          rejection_reason?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          answer_data?: Json | null
          answered_at?: string | null
          call_quality?: string | null
          call_type?: string
          caller_id?: string
          created_at?: string
          duration?: number | null
          ended_at?: string | null
          id?: string
          offer_data?: Json | null
          receiver_id?: string
          rejection_reason?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_last_seen: {
        Row: {
          is_online: boolean | null
          last_seen_at: string | null
          user_id: string
        }
        Insert: {
          is_online?: boolean | null
          last_seen_at?: string | null
          user_id: string
        }
        Update: {
          is_online?: boolean | null
          last_seen_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_matches: {
        Row: {
          created_at: string
          id: string
          is_mutual: boolean | null
          match_reason: string | null
          match_score: number | null
          match_type: string
          matched_user_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_mutual?: boolean | null
          match_reason?: string | null
          match_score?: number | null
          match_type: string
          matched_user_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_mutual?: boolean | null
          match_reason?: string | null
          match_score?: number | null
          match_type?: string
          matched_user_id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          allow_profile_visits: boolean
          created_at: string
          matching_mode: string
          notification_preferences: Json | null
          profile_visibility: string
          show_activity_status: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          allow_profile_visits?: boolean
          created_at?: string
          matching_mode?: string
          notification_preferences?: Json | null
          profile_visibility?: string
          show_activity_status?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          allow_profile_visits?: boolean
          created_at?: string
          matching_mode?: string
          notification_preferences?: Json | null
          profile_visibility?: string
          show_activity_status?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_projects: {
        Row: {
          created_at: string
          description: string | null
          end_date: string | null
          github_url: string | null
          id: string
          project_url: string | null
          start_date: string | null
          technologies: string[] | null
          title: string
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          github_url?: string | null
          id?: string
          project_url?: string | null
          start_date?: string | null
          technologies?: string[] | null
          title: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          github_url?: string | null
          id?: string
          project_url?: string | null
          start_date?: string | null
          technologies?: string[] | null
          title?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_recommendations: {
        Row: {
          created_at: string
          features: Json | null
          id: string
          rank: number | null
          reason: string | null
          recommended_user_id: string
          score: number
          user_id: string
        }
        Insert: {
          created_at?: string
          features?: Json | null
          id?: string
          rank?: number | null
          reason?: string | null
          recommended_user_id: string
          score: number
          user_id: string
        }
        Update: {
          created_at?: string
          features?: Json | null
          id?: string
          rank?: number | null
          reason?: string | null
          recommended_user_id?: string
          score?: number
          user_id?: string
        }
        Relationships: []
      }
      vanish_messages: {
        Row: {
          content: string | null
          created_at: string | null
          expires_at: string | null
          group_id: string | null
          id: string
          media_type: string | null
          media_url: string | null
          receiver_id: string | null
          screenshot_detected: boolean | null
          sender_id: string
          viewed_at: string | null
        }
        Insert: {
          content?: string | null
          created_at?: string | null
          expires_at?: string | null
          group_id?: string | null
          id?: string
          media_type?: string | null
          media_url?: string | null
          receiver_id?: string | null
          screenshot_detected?: boolean | null
          sender_id: string
          viewed_at?: string | null
        }
        Update: {
          content?: string | null
          created_at?: string | null
          expires_at?: string | null
          group_id?: string | null
          id?: string
          media_type?: string | null
          media_url?: string | null
          receiver_id?: string | null
          screenshot_detected?: boolean | null
          sender_id?: string
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vanish_messages_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_badges: {
        Row: {
          awarded_at: string
          badge_type: string
          id: string
          post_id: string
          user_id: string
          week_start: string
        }
        Insert: {
          awarded_at?: string
          badge_type?: string
          id?: string
          post_id: string
          user_id: string
          week_start: string
        }
        Update: {
          awarded_at?: string
          badge_type?: string
          id?: string
          post_id?: string
          user_id?: string
          week_start?: string
        }
        Relationships: []
      }
      working_group_members: {
        Row: {
          id: string
          joined_at: string
          role: string
          user_id: string
          working_group_id: string
        }
        Insert: {
          id?: string
          joined_at?: string
          role?: string
          user_id: string
          working_group_id: string
        }
        Update: {
          id?: string
          joined_at?: string
          role?: string
          user_id?: string
          working_group_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "working_group_members_working_group_id_fkey"
            columns: ["working_group_id"]
            isOneToOne: false
            referencedRelation: "club_working_groups"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_connection_request: {
        Args: { request_id: string }
        Returns: boolean
      }
      admin_get_all_clubs: {
        Args: Record<PropertyKey, never>
        Returns: {
          banner_url: string
          college: string
          created_at: string
          description: string
          id: string
          logo_url: string
          name: string
          owner_id: string
          owner_name: string
          owner_username: string
          status: Database["public"]["Enums"]["club_status"]
          type: Database["public"]["Enums"]["club_type"]
        }[]
      }
      admin_get_all_verifications: {
        Args: Record<PropertyKey, never>
        Returns: {
          branch_major: string
          college_name: string
          created_at: string
          full_name: string
          id: string
          rejection_reason: string
          reviewed_at: string
          reviewed_by: string
          roll_number: string
          selfie_url: string
          status: Database["public"]["Enums"]["verification_status"]
          student_id_url: string
          user_id: string
          video_url: string
          year_batch: string
        }[]
      }
      are_users_connected: {
        Args: { user1_id: string; user2_id: string }
        Returns: boolean
      }
      award_badge: {
        Args: { badge_name: string; user_id: string }
        Returns: boolean
      }
      award_weekly_badges: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      calculate_mutual_connections: {
        Args: { user1_id: string; user2_id: string }
        Returns: number
      }
      can_access_verification_document: {
        Args: { document_path: string }
        Returns: boolean
      }
      cleanup_expired_vanish_messages: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      create_notification: {
        Args: {
          p_message: string
          p_related_post_id?: string
          p_related_user_id?: string
          p_title: string
          p_type: string
          p_user_id: string
        }
        Returns: string
      }
      extract_mentions: {
        Args: { message_content: string }
        Returns: string[]
      }
      get_profile_suggestions: {
        Args: { limit_count?: number; user_id: string }
        Returns: {
          bio: string
          department: string
          full_name: string
          id: string
          match_score: number
          profile_pic_url: string
          status: Database["public"]["Enums"]["status_type"]
          username: string
          verified: boolean
          year_of_study: number
        }[]
      }
      get_public_profile_info: {
        Args: { profile_id: string }
        Returns: {
          avatar_url: string
          batch: string
          bio: string
          clubs: string[]
          college_name: string
          created_at: string
          department: string
          full_name: string
          graduation_year: number
          id: string
          last_active_at: string
          major: string
          profile_pic_url: string
          profile_visibility: string
          skills_or_interests: string[]
          status: Database["public"]["Enums"]["status_type"]
          university: string
          username: string
          verified: boolean
          year_of_study: number
        }[]
      }
      get_threaded_comments: {
        Args: { post_uuid: string }
        Returns: {
          content: string
          created_at: string
          depth: number
          dislikes_count: number
          edited: boolean
          id: string
          is_edited: boolean
          likes_count: number
          parent_id: string
          post_id: string
          reactions_count: number
          replies_count: number
          user_avatar_url: string
          user_full_name: string
          user_id: string
          user_username: string
          user_verified: boolean
        }[]
      }
      get_trial_status: {
        Args: { user_id: string }
        Returns: Json
      }
      get_user_comment_reactions: {
        Args: { p_user_id: string } | { post_uuid: string; user_uuid: string }
        Returns: {
          comment_id: string
          reaction_types: string[]
        }[]
      }
      increment_profile_views: {
        Args: { profile_id: string }
        Returns: boolean
      }
      is_admin_user: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_club_member: {
        Args: { p_club_id: string; p_user_id: string }
        Returns: boolean
      }
      is_club_owner: {
        Args: { p_club_id: string; p_user_id: string }
        Returns: boolean
      }
      is_group_creator: {
        Args: { p_group_id: string; p_user_id: string }
        Returns: boolean
      }
      is_group_member: {
        Args: { p_group_id: string; p_user_id: string }
        Returns: boolean
      }
      record_profile_visit: {
        Args: { visited_profile_id: string; visitor_id: string }
        Returns: boolean
      }
      search_messages: {
        Args: { p_limit?: number; p_query: string; p_user_id: string }
        Returns: {
          content: string
          created_at: string
          group_id: string
          group_name: string
          id: string
          receiver_id: string
          receiver_name: string
          sender_id: string
          sender_name: string
        }[]
      }
      setup_storage_policies: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sync_missing_profiles_safe: {
        Args: Record<PropertyKey, never>
        Returns: {
          profiles_count_after: number
          profiles_count_before: number
          synced_count: number
          users_count: number
        }[]
      }
      test_auth_context: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      update_club_status: {
        Args: {
          club_id: string
          new_status: Database["public"]["Enums"]["club_status"]
          reason?: string
        }
        Returns: boolean
      }
      update_verification_status: {
        Args: {
          new_status: Database["public"]["Enums"]["verification_status"]
          reason?: string
          verification_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      application_status: "applied" | "shortlisted" | "accepted" | "rejected"
      club_member_role:
        | "owner"
        | "admin"
        | "team_lead"
        | "team_member"
        | "general_member"
        | "follower"
      club_status: "pending" | "approved" | "rejected"
      club_type:
        | "Technical"
        | "Cultural"
        | "Sports"
        | "Academic"
        | "Social"
        | "Professional"
        | "Other"
      event_status: "draft" | "published" | "cancelled" | "completed"
      gender_type: "male" | "female" | "other" | "prefer_not_to_say"
      join_policy: "open" | "approval" | "invite_only"
      relationship_status_type:
        | "single"
        | "taken"
        | "complicated"
        | "prefer_not_to_say"
      status_type: "available" | "vibing" | "studying" | "offline"
      task_status: "todo" | "in_progress" | "done"
      theme_skin_type:
        | "neon"
        | "minimal"
        | "meme_lord"
        | "dark"
        | "modern"
        | "classic"
      verification_status: "pending" | "approved" | "rejected"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      application_status: ["applied", "shortlisted", "accepted", "rejected"],
      club_member_role: [
        "owner",
        "admin",
        "team_lead",
        "team_member",
        "general_member",
        "follower",
      ],
      club_status: ["pending", "approved", "rejected"],
      club_type: [
        "Technical",
        "Cultural",
        "Sports",
        "Academic",
        "Social",
        "Professional",
        "Other",
      ],
      event_status: ["draft", "published", "cancelled", "completed"],
      gender_type: ["male", "female", "other", "prefer_not_to_say"],
      join_policy: ["open", "approval", "invite_only"],
      relationship_status_type: [
        "single",
        "taken",
        "complicated",
        "prefer_not_to_say",
      ],
      status_type: ["available", "vibing", "studying", "offline"],
      task_status: ["todo", "in_progress", "done"],
      theme_skin_type: [
        "neon",
        "minimal",
        "meme_lord",
        "dark",
        "modern",
        "classic",
      ],
      verification_status: ["pending", "approved", "rejected"],
    },
  },
} as const
