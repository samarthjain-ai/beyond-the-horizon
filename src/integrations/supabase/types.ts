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
      board_pieces: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          intro: string
          label: string
          piece: string
          section_key: string
          sort_order: number
          square: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          intro?: string
          label: string
          piece: string
          section_key: string
          sort_order?: number
          square?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          intro?: string
          label?: string
          piece?: string
          section_key?: string
          sort_order?: number
          square?: string
          updated_at?: string
        }
        Relationships: []
      }
      home_cards: {
        Row: {
          accent: string
          action_label: string
          card_key: string
          created_at: string
          detail: string
          enabled: boolean
          eyebrow: string
          front_text: string
          icon: string
          id: string
          sort_order: number
          target_section: string
          title: string
          updated_at: string
        }
        Insert: {
          accent?: string
          action_label?: string
          card_key: string
          created_at?: string
          detail?: string
          enabled?: boolean
          eyebrow?: string
          front_text?: string
          icon?: string
          id?: string
          sort_order?: number
          target_section?: string
          title: string
          updated_at?: string
        }
        Update: {
          accent?: string
          action_label?: string
          card_key?: string
          created_at?: string
          detail?: string
          enabled?: boolean
          eyebrow?: string
          front_text?: string
          icon?: string
          id?: string
          sort_order?: number
          target_section?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      certifications: {
        Row: {
          category: string
          created_at: string
          credential_id: string | null
          file_url: string | null
          id: string
          image_url: string | null
          issued_on: string | null
          organization: string
          published: boolean
          sort_order: number
          title: string
          updated_at: string
          verify_url: string | null
        }
        Insert: {
          category?: string
          created_at?: string
          credential_id?: string | null
          file_url?: string | null
          id?: string
          image_url?: string | null
          issued_on?: string | null
          organization: string
          published?: boolean
          sort_order?: number
          title: string
          updated_at?: string
          verify_url?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          credential_id?: string | null
          file_url?: string | null
          id?: string
          image_url?: string | null
          issued_on?: string | null
          organization?: string
          published?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
          verify_url?: string | null
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          is_read: boolean
          message: string
          name: string
          subject: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_read?: boolean
          message: string
          name: string
          subject?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_read?: boolean
          message?: string
          name?: string
          subject?: string
        }
        Relationships: []
      }
      education: {
        Row: {
          created_at: string
          degree: string
          description: string | null
          end_date: string | null
          field: string | null
          id: string
          institution: string
          logo_url: string | null
          sort_order: number
          start_date: string | null
        }
        Insert: {
          created_at?: string
          degree: string
          description?: string | null
          end_date?: string | null
          field?: string | null
          id?: string
          institution: string
          logo_url?: string | null
          sort_order?: number
          start_date?: string | null
        }
        Update: {
          created_at?: string
          degree?: string
          description?: string | null
          end_date?: string | null
          field?: string | null
          id?: string
          institution?: string
          logo_url?: string | null
          sort_order?: number
          start_date?: string | null
        }
        Relationships: []
      }
      experiences: {
        Row: {
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          logo_url: string | null
          organization: string
          role: string
          sort_order: number
          start_date: string | null
          type: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          logo_url?: string | null
          organization: string
          role: string
          sort_order?: number
          start_date?: string | null
          type?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          logo_url?: string | null
          organization?: string
          role?: string
          sort_order?: number
          start_date?: string | null
          type?: string
        }
        Relationships: []
      }
      gallery_items: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          image_url: string
          sort_order: number
          title: string | null
        }
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          image_url: string
          sort_order?: number
          title?: string | null
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          image_url?: string
          sort_order?: number
          title?: string | null
        }
        Relationships: []
      }
      journey_milestones: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          image_url: string | null
          milestone_date: string | null
          sort_order: number
          title: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          image_url?: string | null
          milestone_date?: string | null
          sort_order?: number
          title: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          image_url?: string | null
          milestone_date?: string | null
          sort_order?: number
          title?: string
        }
        Relationships: []
      }
      participations: {
        Row: {
          category: string
          created_at: string
          description: string | null
          event_date: string | null
          file_url: string | null
          id: string
          image_url: string | null
          organizer: string
          published: boolean
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          event_date?: string | null
          file_url?: string | null
          id?: string
          image_url?: string | null
          organizer: string
          published?: boolean
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          event_date?: string | null
          file_url?: string | null
          id?: string
          image_url?: string | null
          organizer?: string
          published?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      profile: {
        Row: {
          about_community: string | null
          about_currently: string | null
          about_focus: string | null
          avatar_url: string | null
          bio: string
          city: string | null
          created_at: string
          email_public: string | null
          github_url: string | null
          hero_roles: Json
          id: string
          linkedin_url: string | null
          location: string | null
          name: string
          objective: string
          phone: string | null
          resume_mode: string
          resume_url: string | null
          skills: Json
          tagline: string
          updated_at: string
        }
        Insert: {
          about_community?: string | null
          about_currently?: string | null
          about_focus?: string | null
          avatar_url?: string | null
          bio?: string
          city?: string | null
          created_at?: string
          email_public?: string | null
          github_url?: string | null
          hero_roles?: Json
          id?: string
          linkedin_url?: string | null
          location?: string | null
          name?: string
          objective?: string
          phone?: string | null
          resume_mode?: string
          resume_url?: string | null
          skills?: Json
          tagline?: string
          updated_at?: string
        }
        Update: {
          about_community?: string | null
          about_currently?: string | null
          about_focus?: string | null
          avatar_url?: string | null
          bio?: string
          city?: string | null
          created_at?: string
          email_public?: string | null
          github_url?: string | null
          hero_roles?: Json
          id?: string
          linkedin_url?: string | null
          location?: string | null
          name?: string
          objective?: string
          phone?: string | null
          resume_mode?: string
          resume_url?: string | null
          skills?: Json
          tagline?: string
          updated_at?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          category: string
          challenges: string | null
          cover_url: string | null
          created_at: string
          description: string
          features: Json
          future: string | null
          gallery: Json
          github_url: string | null
          id: string
          is_featured: boolean
          live_url: string | null
          problem: string | null
          published: boolean
          short_desc: string
          slug: string
          solution: string | null
          sort_order: number
          tech: string[]
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          challenges?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string
          features?: Json
          future?: string | null
          gallery?: Json
          github_url?: string | null
          id?: string
          is_featured?: boolean
          live_url?: string | null
          problem?: string | null
          published?: boolean
          short_desc?: string
          slug: string
          solution?: string | null
          sort_order?: number
          tech?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          challenges?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string
          features?: Json
          future?: string | null
          gallery?: Json
          github_url?: string | null
          id?: string
          is_featured?: boolean
          live_url?: string | null
          problem?: string | null
          published?: boolean
          short_desc?: string
          slug?: string
          solution?: string | null
          sort_order?: number
          tech?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      settings: {
        Row: {
          is_public: boolean
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          is_public?: boolean
          key: string
          updated_at?: string
          value?: Json
        }
        Update: {
          is_public?: boolean
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      site_sections: {
        Row: {
          body: string
          created_at: string
          enabled: boolean
          id: string
          image_url: string | null
          is_custom: boolean
          key: string
          label: string
          layout: string
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          body?: string
          created_at?: string
          enabled?: boolean
          id?: string
          image_url?: string | null
          is_custom?: boolean
          key: string
          label: string
          layout?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          enabled?: boolean
          id?: string
          image_url?: string | null
          is_custom?: boolean
          key?: string
          label?: string
          layout?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      social_links: {
        Row: {
          created_at: string
          icon: string
          id: string
          platform: string
          sort_order: number
          url: string
        }
        Insert: {
          created_at?: string
          icon?: string
          id?: string
          platform: string
          sort_order?: number
          url: string
        }
        Update: {
          created_at?: string
          icon?: string
          id?: string
          platform?: string
          sort_order?: number
          url?: string
        }
        Relationships: []
      }
      stats_manual: {
        Row: {
          icon: string | null
          key: string
          label: string
          sort_order: number
          updated_at: string
          value: number
        }
        Insert: {
          icon?: string | null
          key: string
          label: string
          sort_order?: number
          updated_at?: string
          value?: number
        }
        Update: {
          icon?: string | null
          key?: string
          label?: string
          sort_order?: number
          updated_at?: string
          value?: number
        }
        Relationships: []
      }
      tech_stack: {
        Row: {
          category: string
          created_at: string
          icon: string
          id: string
          name: string
          orbit_ring: number
          sort_order: number
        }
        Insert: {
          category?: string
          created_at?: string
          icon?: string
          id?: string
          name: string
          orbit_ring?: number
          sort_order?: number
        }
        Update: {
          category?: string
          created_at?: string
          icon?: string
          id?: string
          name?: string
          orbit_ring?: number
          sort_order?: number
        }
        Relationships: []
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
