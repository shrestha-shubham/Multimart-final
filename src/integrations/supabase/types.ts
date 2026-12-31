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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_users: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      geocoding_cache: {
        Row: {
          expires_at: string
          request_key: string
          response: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          request_key: string
          response: NonNullable<Json>
        }
        Update: {
          expires_at?: string
          request_key?: string
          response?: NonNullable<Json>
        }
        Relationships: []
      }
      geocoding_settings: {
        Row: {
          available_at: string
          id: number
          provider_url: string
        }
        ComputedFields: never
        Insert: {
          available_at?: string
          id: number
          provider_url?: string
        }
        Update: {
          available_at?: string
          id?: number
          provider_url?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          order_id: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          kind: string
          order_id?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          order_id?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          fulfillment_status: string
          id: string
          image: string
          name: string
          order_id: string
          product_id: string
          quantity: number
          store_id: string
          unit_price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          fulfillment_status?: string
          id?: string
          image?: string
          name: string
          order_id: string
          product_id: string
          quantity: number
          store_id: string
          unit_price: number
          updated_at?: string
        }
        Update: {
          fulfillment_status?: string
          id?: string
          image?: string
          name?: string
          order_id?: string
          product_id?: string
          quantity?: number
          store_id?: string
          unit_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          delivery_fee: number
          delivery_latitude: number | null
          delivery_longitude: number | null
          delivery_map_label: string | null
          delivery_mapping_status: string | null
          delivery_place_id: string | null
          delivery_verified_at: string | null
          district: string
          email: string
          full_name: string
          id: string
          landmark: string | null
          municipality: string
          order_number: string
          payment_method: string
          payment_ref: string | null
          payment_status: string
          payment_uuid: string | null
          payment_verified_at: string | null
          payment_updated_at: string
          phone: string
          province: string
          status: string
          street: string
          subtotal: number
          total: number
          user_id: string
          ward: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivery_fee: number
          delivery_latitude?: number | null
          delivery_longitude?: number | null
          delivery_map_label?: string | null
          delivery_mapping_status?: string | null
          delivery_place_id?: string | null
          delivery_verified_at?: string | null
          district: string
          email: string
          full_name: string
          id?: string
          landmark?: string | null
          municipality: string
          order_number: string
          payment_method: string
          payment_ref?: string | null
          payment_status?: string
          payment_uuid?: string | null
          payment_verified_at?: string | null
          payment_updated_at?: string
          phone: string
          province: string
          status?: string
          street: string
          subtotal: number
          total: number
          user_id: string
          ward: number
        }
        Update: {
          created_at?: string
          delivery_fee?: number
          delivery_latitude?: number | null
          delivery_longitude?: number | null
          delivery_map_label?: string | null
          delivery_mapping_status?: string | null
          delivery_place_id?: string | null
          delivery_verified_at?: string | null
          district?: string
          email?: string
          full_name?: string
          id?: string
          landmark?: string | null
          municipality?: string
          order_number?: string
          payment_method?: string
          payment_ref?: string | null
          payment_status?: string
          payment_uuid?: string | null
          payment_verified_at?: string | null
          payment_updated_at?: string
          phone?: string
          province?: string
          status?: string
          street?: string
          subtotal?: number
          total?: number
          user_id?: string
          ward?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          id: string
          name: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          id: string
          name?: string
          phone?: string
        }
        Update: {
          id?: string
          name?: string
          phone?: string
        }
        Relationships: []
      }
      store_link_history: {
        Row: {
          action: string
          changed_by: string
          created_at: string
          id: string
          seller_id: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          changed_by: string
          created_at?: string
          id?: string
          seller_id: string
          store_id: string
        }
        Update: {
          action?: string
          changed_by?: string
          created_at?: string
          id?: string
          seller_id?: string
          store_id?: string
        }
        Relationships: []
      }
      store_owners: {
        Row: {
          created_at: string
          store_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          store_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          store_id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      claim_geocoding_request: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      finish_geocoding_request: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      app_role: "customer" | "seller"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["customer", "seller"],
    },
  },
} as const
