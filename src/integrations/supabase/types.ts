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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          id: number
          mp_enabled: boolean
          mp_public_key: string | null
          nav_config: Json | null
          price_monthly: number
          price_quarterly: number
          price_yearly: number
          subscription_price: number
          trial_days: number
          updated_at: string
          whatsapp_url: string | null
        }
        Insert: {
          id?: number
          mp_enabled?: boolean
          mp_public_key?: string | null
          nav_config?: Json | null
          price_monthly?: number
          price_quarterly?: number
          price_yearly?: number
          subscription_price?: number
          trial_days?: number
          updated_at?: string
          whatsapp_url?: string | null
        }
        Update: {
          id?: number
          mp_enabled?: boolean
          mp_public_key?: string | null
          nav_config?: Json | null
          price_monthly?: number
          price_quarterly?: number
          price_yearly?: number
          subscription_price?: number
          trial_days?: number
          updated_at?: string
          whatsapp_url?: string | null
        }
        Relationships: []
      }
      bible_reading_history: {
        Row: {
          book_abbr: string
          book_name: string
          chapter: number
          id: string
          last_read_at: string
          user_id: string
        }
        Insert: {
          book_abbr: string
          book_name: string
          chapter: number
          id?: string
          last_read_at?: string
          user_id: string
        }
        Update: {
          book_abbr?: string
          book_name?: string
          chapter?: number
          id?: string
          last_read_at?: string
          user_id?: string
        }
        Relationships: []
      }
      bible_verses: {
        Row: {
          book_abbr: string
          book_name: string
          book_order: number
          chapter: number
          id: number
          search_text: string | null
          testament: string
          text: string
          verse: number
        }
        Insert: {
          book_abbr: string
          book_name: string
          book_order: number
          chapter: number
          id?: number
          search_text?: string | null
          testament: string
          text: string
          verse: number
        }
        Update: {
          book_abbr?: string
          book_name?: string
          book_order?: number
          chapter?: number
          id?: number
          search_text?: string | null
          testament?: string
          text?: string
          verse?: number
        }
        Relationships: []
      }
      book_categories: {
        Row: {
          created_at: string
          display_order: number
          icon: string
          is_active: boolean
          label: string
          parent_slug: string | null
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          icon?: string
          is_active?: boolean
          label: string
          parent_slug?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          icon?: string
          is_active?: boolean
          label?: string
          parent_slug?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "book_categories_parent_slug_fkey"
            columns: ["parent_slug"]
            isOneToOne: false
            referencedRelation: "book_categories"
            referencedColumns: ["slug"]
          },
        ]
      }
      book_chapters: {
        Row: {
          book_id: string
          content_html: string
          created_at: string
          display_order: number
          id: string
          title: string
          updated_at: string
        }
        Insert: {
          book_id: string
          content_html?: string
          created_at?: string
          display_order?: number
          id?: string
          title: string
          updated_at?: string
        }
        Update: {
          book_id?: string
          content_html?: string
          created_at?: string
          display_order?: number
          id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "book_chapters_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      books: {
        Row: {
          author: string
          available_offline: boolean
          available_online: boolean
          category: Database["public"]["Enums"]["book_category"]
          content: Json | null
          cover_url: string | null
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          is_exclusive: boolean
          pdf_url: string | null
          subcategory_slug: string | null
          synopsis: string | null
          title: string
          updated_at: string
        }
        Insert: {
          author: string
          available_offline?: boolean
          available_online?: boolean
          category: Database["public"]["Enums"]["book_category"]
          content?: Json | null
          cover_url?: string | null
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          is_exclusive?: boolean
          pdf_url?: string | null
          subcategory_slug?: string | null
          synopsis?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author?: string
          available_offline?: boolean
          available_online?: boolean
          category?: Database["public"]["Enums"]["book_category"]
          content?: Json | null
          cover_url?: string | null
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          is_exclusive?: boolean
          pdf_url?: string | null
          subcategory_slug?: string | null
          synopsis?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      cell_disciples: {
        Row: {
          cell_id: string
          created_at: string
          email: string
          id: string
          name: string | null
        }
        Insert: {
          cell_id: string
          created_at?: string
          email: string
          id?: string
          name?: string | null
        }
        Update: {
          cell_id?: string
          created_at?: string
          email?: string
          id?: string
          name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cell_disciples_cell_id_fkey"
            columns: ["cell_id"]
            isOneToOne: false
            referencedRelation: "cells"
            referencedColumns: ["id"]
          },
        ]
      }
      cell_meeting_attendance: {
        Row: {
          created_at: string
          id: string
          meeting_id: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          meeting_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          meeting_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      cell_meetings: {
        Row: {
          cell_id: string | null
          closing_prayer_user_id: string | null
          created_at: string
          created_by: string
          dynamic_user_id: string | null
          id: string
          meeting_date: string
          notes: string | null
          observation_user_id: string | null
          opening_prayer_user_id: string | null
          praise_user_id: string | null
          snack_user_id: string | null
          title: string | null
          updated_at: string
          word_user_id: string | null
        }
        Insert: {
          cell_id?: string | null
          closing_prayer_user_id?: string | null
          created_at?: string
          created_by: string
          dynamic_user_id?: string | null
          id?: string
          meeting_date: string
          notes?: string | null
          observation_user_id?: string | null
          opening_prayer_user_id?: string | null
          praise_user_id?: string | null
          snack_user_id?: string | null
          title?: string | null
          updated_at?: string
          word_user_id?: string | null
        }
        Update: {
          cell_id?: string | null
          closing_prayer_user_id?: string | null
          created_at?: string
          created_by?: string
          dynamic_user_id?: string | null
          id?: string
          meeting_date?: string
          notes?: string | null
          observation_user_id?: string | null
          opening_prayer_user_id?: string | null
          praise_user_id?: string | null
          snack_user_id?: string | null
          title?: string | null
          updated_at?: string
          word_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cell_meetings_cell_id_fkey"
            columns: ["cell_id"]
            isOneToOne: false
            referencedRelation: "cells"
            referencedColumns: ["id"]
          },
        ]
      }
      cell_members: {
        Row: {
          cell_id: string
          id: string
          joined_at: string
          member_role: string
          user_id: string
          whatsapp: string | null
        }
        Insert: {
          cell_id: string
          id?: string
          joined_at?: string
          member_role?: string
          user_id: string
          whatsapp?: string | null
        }
        Update: {
          cell_id?: string
          id?: string
          joined_at?: string
          member_role?: string
          user_id?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cell_members_cell_id_fkey"
            columns: ["cell_id"]
            isOneToOne: false
            referencedRelation: "cells"
            referencedColumns: ["id"]
          },
        ]
      }
      cells: {
        Row: {
          created_at: string
          day_of_week: string | null
          description: string | null
          id: string
          invite_code: string | null
          leader_id: string
          leader_whatsapp: string | null
          location: string | null
          logo_url: string | null
          meeting_time: string | null
          name: string
          updated_at: string
          whatsapp_group_url: string | null
        }
        Insert: {
          created_at?: string
          day_of_week?: string | null
          description?: string | null
          id?: string
          invite_code?: string | null
          leader_id: string
          leader_whatsapp?: string | null
          location?: string | null
          logo_url?: string | null
          meeting_time?: string | null
          name: string
          updated_at?: string
          whatsapp_group_url?: string | null
        }
        Update: {
          created_at?: string
          day_of_week?: string | null
          description?: string | null
          id?: string
          invite_code?: string | null
          leader_id?: string
          leader_whatsapp?: string | null
          location?: string | null
          logo_url?: string | null
          meeting_time?: string | null
          name?: string
          updated_at?: string
          whatsapp_group_url?: string | null
        }
        Relationships: []
      }
      churches: {
        Row: {
          address: string | null
          city: string | null
          country: string | null
          created_at: string
          created_by: string | null
          id: string
          latitude: number | null
          longitude: number | null
          name: string
          state: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          name: string
          state?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          name?: string
          state?: string | null
        }
        Relationships: []
      }
      community_posts: {
        Row: {
          audio_url: string | null
          book_id: string | null
          created_at: string
          id: string
          image_url: string | null
          is_active: boolean
          text: string | null
          type: Database["public"]["Enums"]["community_post_type"]
          updated_at: string
          user_id: string
          verse_ref: string | null
          verse_text: string | null
        }
        Insert: {
          audio_url?: string | null
          book_id?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          text?: string | null
          type?: Database["public"]["Enums"]["community_post_type"]
          updated_at?: string
          user_id: string
          verse_ref?: string | null
          verse_text?: string | null
        }
        Update: {
          audio_url?: string | null
          book_id?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          text?: string | null
          type?: Database["public"]["Enums"]["community_post_type"]
          updated_at?: string
          user_id?: string
          verse_ref?: string | null
          verse_text?: string | null
        }
        Relationships: []
      }
      devotionals: {
        Row: {
          application: string
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          prayer: string
          reflection: string
          theme: string
          updated_at: string
          verse: string
          verse_reference: string
        }
        Insert: {
          application: string
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          prayer: string
          reflection: string
          theme: string
          updated_at?: string
          verse: string
          verse_reference: string
        }
        Update: {
          application?: string
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          prayer?: string
          reflection?: string
          theme?: string
          updated_at?: string
          verse?: string
          verse_reference?: string
        }
        Relationships: []
      }
      direct_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          read_at: string | null
          recipient_id: string
          sender_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      exclusive_book_overrides: {
        Row: {
          author: string | null
          cover_url: string | null
          id: string
          synopsis: string | null
          title: string | null
          updated_at: string
        }
        Insert: {
          author?: string | null
          cover_url?: string | null
          id: string
          synopsis?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          author?: string | null
          cover_url?: string | null
          id?: string
          synopsis?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          id: string
          metadata: Json | null
          reference_id: string
          type: Database["public"]["Enums"]["favorite_type"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          metadata?: Json | null
          reference_id: string
          type: Database["public"]["Enums"]["favorite_type"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          metadata?: Json | null
          reference_id?: string
          type?: Database["public"]["Enums"]["favorite_type"]
          user_id?: string
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
        }
        Relationships: []
      }
      hymns: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          lyrics: string
          number: number
          search_text: string | null
          stanzas: Json | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          lyrics: string
          number: number
          search_text?: string | null
          stanzas?: Json | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          lyrics?: string
          number?: number
          search_text?: string | null
          stanzas?: Json | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      intimacy_topics: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          sections: Json
          slug: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          sections?: Json
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          sections?: Json
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      notes: {
        Row: {
          category: string | null
          content: string
          context: string | null
          created_at: string
          id: string
          is_favorite: boolean
          link_id: string | null
          link_label: string | null
          link_type: string | null
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string | null
          content: string
          context?: string | null
          created_at?: string
          id?: string
          is_favorite?: boolean
          link_id?: string | null
          link_label?: string | null
          link_type?: string | null
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string | null
          content?: string
          context?: string | null
          created_at?: string
          id?: string
          is_favorite?: boolean
          link_id?: string | null
          link_label?: string | null
          link_type?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          mp_payment_id: string | null
          paid_at: string | null
          payment_method: string | null
          raw_payload: Json | null
          status: Database["public"]["Enums"]["payment_status"]
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          id?: string
          mp_payment_id?: string | null
          paid_at?: string | null
          payment_method?: string | null
          raw_payload?: Json | null
          status?: Database["public"]["Enums"]["payment_status"]
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          mp_payment_id?: string | null
          paid_at?: string | null
          payment_method?: string | null
          raw_payload?: Json | null
          status?: Database["public"]["Enums"]["payment_status"]
          user_id?: string
        }
        Relationships: []
      }
      post_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_reactions: {
        Row: {
          created_at: string
          id: string
          post_id: string
          reaction: Database["public"]["Enums"]["community_reaction"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          reaction: Database["public"]["Enums"]["community_reaction"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          reaction?: Database["public"]["Enums"]["community_reaction"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      prayer_requests: {
        Row: {
          admin_reply: string | null
          area: string
          created_at: string
          id: string
          message: string | null
          read_at: string | null
          replied_at: string | null
          replied_by: string | null
          user_id: string
        }
        Insert: {
          admin_reply?: string | null
          area: string
          created_at?: string
          id?: string
          message?: string | null
          read_at?: string | null
          replied_at?: string | null
          replied_by?: string | null
          user_id: string
        }
        Update: {
          admin_reply?: string | null
          area?: string
          created_at?: string
          id?: string
          message?: string | null
          read_at?: string | null
          replied_at?: string | null
          replied_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          theme: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          theme?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          theme?: string
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      raffle_numbers: {
        Row: {
          buyer_name: string
          buyer_phone: string | null
          created_at: string
          id: string
          notes: string | null
          number: number
          raffle_id: string
        }
        Insert: {
          buyer_name: string
          buyer_phone?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          number: number
          raffle_id: string
        }
        Update: {
          buyer_name?: string
          buyer_phone?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          number?: number
          raffle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "raffle_numbers_raffle_id_fkey"
            columns: ["raffle_id"]
            isOneToOne: false
            referencedRelation: "raffles"
            referencedColumns: ["id"]
          },
        ]
      }
      raffles: {
        Row: {
          created_at: string
          description: string | null
          draw_date: string | null
          drawn_at: string | null
          id: string
          owner_id: string
          price: number
          prize: string | null
          status: string
          title: string
          total_numbers: number
          updated_at: string
          winner_name: string | null
          winner_number: number | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          draw_date?: string | null
          drawn_at?: string | null
          id?: string
          owner_id: string
          price?: number
          prize?: string | null
          status?: string
          title: string
          total_numbers?: number
          updated_at?: string
          winner_name?: string | null
          winner_number?: number | null
        }
        Update: {
          created_at?: string
          description?: string | null
          draw_date?: string | null
          drawn_at?: string | null
          id?: string
          owner_id?: string
          price?: number
          prize?: string | null
          status?: string
          title?: string
          total_numbers?: number
          updated_at?: string
          winner_name?: string | null
          winner_number?: number | null
        }
        Relationships: []
      }
      reading_plan_days: {
        Row: {
          day: number
          devotional: string
          devotional_html: string
          devotional_title: string
          id: string
          passages: Json
          plan_id: string
          prayer: string
          read_html: string
          read_title: string
          title: string
          verse: string
          verse_reference: string
        }
        Insert: {
          day: number
          devotional: string
          devotional_html?: string
          devotional_title?: string
          id?: string
          passages?: Json
          plan_id: string
          prayer: string
          read_html?: string
          read_title?: string
          title: string
          verse: string
          verse_reference: string
        }
        Update: {
          day?: number
          devotional?: string
          devotional_html?: string
          devotional_title?: string
          id?: string
          passages?: Json
          plan_id?: string
          prayer?: string
          read_html?: string
          read_title?: string
          title?: string
          verse?: string
          verse_reference?: string
        }
        Relationships: [
          {
            foreignKeyName: "reading_plan_days_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "reading_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      reading_plans: {
        Row: {
          category: string | null
          cover_url: string | null
          created_at: string
          days_count: number
          description: string
          display_order: number
          emoji: string
          gradient: string
          id: string
          is_active: boolean
          slug: string
          title: string
        }
        Insert: {
          category?: string | null
          cover_url?: string | null
          created_at?: string
          days_count?: number
          description: string
          display_order?: number
          emoji?: string
          gradient?: string
          id?: string
          is_active?: boolean
          slug: string
          title: string
        }
        Update: {
          category?: string | null
          cover_url?: string | null
          created_at?: string
          days_count?: number
          description?: string
          display_order?: number
          emoji?: string
          gradient?: string
          id?: string
          is_active?: boolean
          slug?: string
          title?: string
        }
        Relationships: []
      }
      reading_progress: {
        Row: {
          book_id: string
          current_chapter: number
          current_position: number
          highlights: Json | null
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          book_id: string
          current_chapter?: number
          current_position?: number
          highlights?: Json | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          book_id?: string
          current_chapter?: number
          current_position?: number
          highlights?: Json | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reading_progress_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      sermon_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          sermon_id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          sermon_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          sermon_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sermon_comments_sermon_id_fkey"
            columns: ["sermon_id"]
            isOneToOne: false
            referencedRelation: "sermons"
            referencedColumns: ["id"]
          },
        ]
      }
      sermon_saves: {
        Row: {
          created_at: string
          id: string
          sermon_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          sermon_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          sermon_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sermon_saves_sermon_id_fkey"
            columns: ["sermon_id"]
            isOneToOne: false
            referencedRelation: "sermons"
            referencedColumns: ["id"]
          },
        ]
      }
      sermons: {
        Row: {
          category: string | null
          channel_id: string | null
          cover_url: string | null
          created_at: string
          description: string | null
          display_order: number
          duration_minutes: number | null
          id: string
          is_featured: boolean
          preached_at: string | null
          preacher: string
          status: string
          theme: string | null
          title: string
          updated_at: string
          youtube_id: string
          youtube_kind: string
          youtube_url: string
        }
        Insert: {
          category?: string | null
          channel_id?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          duration_minutes?: number | null
          id?: string
          is_featured?: boolean
          preached_at?: string | null
          preacher: string
          status?: string
          theme?: string | null
          title: string
          updated_at?: string
          youtube_id: string
          youtube_kind?: string
          youtube_url: string
        }
        Update: {
          category?: string | null
          channel_id?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          duration_minutes?: number | null
          id?: string
          is_featured?: boolean
          preached_at?: string | null
          preacher?: string
          status?: string
          theme?: string | null
          title?: string
          updated_at?: string
          youtube_id?: string
          youtube_kind?: string
          youtube_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "sermons_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "video_channels"
            referencedColumns: ["id"]
          },
        ]
      }
      spiritual_challenges: {
        Row: {
          created_at: string
          description: string
          display_order: number
          duration_days: number
          emoji: string
          gradient: string
          id: string
          is_active: boolean
          slug: string
          title: string
        }
        Insert: {
          created_at?: string
          description: string
          display_order?: number
          duration_days?: number
          emoji?: string
          gradient?: string
          id?: string
          is_active?: boolean
          slug: string
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          display_order?: number
          duration_days?: number
          emoji?: string
          gradient?: string
          id?: string
          is_active?: boolean
          slug?: string
          title?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancelled_at: string | null
          created_at: string
          current_period_end: string | null
          id: string
          mp_payer_id: string | null
          mp_preapproval_id: string | null
          mp_subscription_id: string | null
          plan: string | null
          status: Database["public"]["Enums"]["subscription_status"]
          trial_ends_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          cancelled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          id?: string
          mp_payer_id?: string | null
          mp_preapproval_id?: string | null
          mp_subscription_id?: string | null
          plan?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          trial_ends_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cancelled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          id?: string
          mp_payer_id?: string | null
          mp_preapproval_id?: string | null
          mp_subscription_id?: string | null
          plan?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          trial_ends_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achievement_key: string
          id: string
          unlocked_at: string
          user_id: string
        }
        Insert: {
          achievement_key: string
          id?: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_key?: string
          id?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_activity_log: {
        Row: {
          activity_date: string
          created_at: string
          kinds: Json
          user_id: string
        }
        Insert: {
          activity_date: string
          created_at?: string
          kinds?: Json
          user_id: string
        }
        Update: {
          activity_date?: string
          created_at?: string
          kinds?: Json
          user_id?: string
        }
        Relationships: []
      }
      user_challenges: {
        Row: {
          challenge_id: string
          completed_at: string | null
          completed_days: number[]
          id: string
          started_at: string
          user_id: string
        }
        Insert: {
          challenge_id: string
          completed_at?: string | null
          completed_days?: number[]
          id?: string
          started_at?: string
          user_id: string
        }
        Update: {
          challenge_id?: string
          completed_at?: string | null
          completed_days?: number[]
          id?: string
          started_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_challenges_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "spiritual_challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      user_church: {
        Row: {
          church_id: string
          created_at: string
          user_id: string
        }
        Insert: {
          church_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          church_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_church_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      user_reading_plans: {
        Row: {
          completed_at: string | null
          completed_days: number[]
          current_day: number
          id: string
          plan_id: string
          saved: boolean
          sections_done: Json
          started_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          completed_days?: number[]
          current_day?: number
          id?: string
          plan_id: string
          saved?: boolean
          sections_done?: Json
          started_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          completed_days?: number[]
          current_day?: number
          id?: string
          plan_id?: string
          saved?: boolean
          sections_done?: Json
          started_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_reading_plans_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "reading_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_streaks: {
        Row: {
          current_streak: number
          last_activity_date: string | null
          longest_streak: number
          updated_at: string
          user_id: string
        }
        Insert: {
          current_streak?: number
          last_activity_date?: string | null
          longest_streak?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          current_streak?: number
          last_activity_date?: string | null
          longest_streak?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      video_channels: {
        Row: {
          accent_color: string | null
          auto_post_to_feed: boolean
          banner_url: string | null
          categories: Json
          content_type: string
          created_at: string
          description: string | null
          display_order: number
          icon: string
          id: string
          is_active: boolean
          name: string
          show_in_nav: boolean
          show_on_home: boolean
          slug: string
          updated_at: string
        }
        Insert: {
          accent_color?: string | null
          auto_post_to_feed?: boolean
          banner_url?: string | null
          categories?: Json
          content_type?: string
          created_at?: string
          description?: string | null
          display_order?: number
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          show_in_nav?: boolean
          show_on_home?: boolean
          slug: string
          updated_at?: string
        }
        Update: {
          accent_color?: string | null
          auto_post_to_feed?: boolean
          banner_url?: string | null
          categories?: Json
          content_type?: string
          created_at?: string
          description?: string | null
          display_order?: number
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          show_in_nav?: boolean
          show_on_home?: boolean
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      find_cell_by_invite: {
        Args: { _code: string }
        Returns: {
          id: string
          leader_id: string
          name: string
        }[]
      }
      get_cell_invite_code: { Args: { _cell_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_cell_assistant: {
        Args: { _cell_id: string; _user_id: string }
        Returns: boolean
      }
      is_cell_leader: {
        Args: { _cell_id: string; _user_id: string }
        Returns: boolean
      }
      is_cell_member: {
        Args: { _cell_id: string; _user_id: string }
        Returns: boolean
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      raffle_sold_numbers: {
        Args: { _raffle_id: string }
        Returns: {
          number: number
        }[]
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      register_activity: {
        Args: { _kind: string }
        Returns: {
          current_streak: number
          just_continued: boolean
          longest_streak: number
        }[]
      }
      search_bible: {
        Args: { lim?: number; q: string }
        Returns: {
          book_abbr: string
          book_name: string
          book_order: number
          chapter: number
          id: number
          testament: string
          text: string
          verse: number
        }[]
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      try_unlock_achievements: {
        Args: { _keys: string[] }
        Returns: {
          achievement_key: string
        }[]
      }
      unaccent: { Args: { "": string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "user" | "leader" | "pastor"
      book_category:
        | "desenvolvimento_pessoal"
        | "infantil"
        | "romance"
        | "educacao"
        | "negocios"
        | "jovens"
        | "familia"
        | "devocional"
        | "biblia"
        | "exclusivo"
      community_post_type: "moment" | "testimony" | "prayer" | "verse_share"
      community_reaction: "amem" | "forte" | "tocou" | "palavra"
      favorite_type: "book" | "verse" | "devotional" | "content" | "hymn"
      payment_status:
        | "pending"
        | "approved"
        | "rejected"
        | "refunded"
        | "cancelled"
      subscription_status:
        | "trial"
        | "active"
        | "cancelled"
        | "expired"
        | "pending"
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
      app_role: ["admin", "user", "leader", "pastor"],
      book_category: [
        "desenvolvimento_pessoal",
        "infantil",
        "romance",
        "educacao",
        "negocios",
        "jovens",
        "familia",
        "devocional",
        "biblia",
        "exclusivo",
      ],
      community_post_type: ["moment", "testimony", "prayer", "verse_share"],
      community_reaction: ["amem", "forte", "tocou", "palavra"],
      favorite_type: ["book", "verse", "devotional", "content", "hymn"],
      payment_status: [
        "pending",
        "approved",
        "rejected",
        "refunded",
        "cancelled",
      ],
      subscription_status: [
        "trial",
        "active",
        "cancelled",
        "expired",
        "pending",
      ],
    },
  },
} as const
