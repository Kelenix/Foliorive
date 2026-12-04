
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "activity_log": {
                  Row: {
                    "action": string,"actor_user_id": string | null,"created_at": string,"details": NonNullable<Json>,"id": number,"level": string,"message": string,"seller_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_user_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: never,"level"?: string,"message": string,"seller_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_user_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: never,"level"?: string,"message"?: string,"seller_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_log_seller_id_fkey"
      columns: ["seller_id"]
isOneToOne: false
      referencedRelation: "sellers"
      referencedColumns: ["id"]
    }
                  ]
                },"categories": {
                  Row: {
                    "description": string,"name": string,"position": number,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string,"name": string,"position"?: number,"slug": string
                  }
                  Update: {
                    "description"?: string,"name"?: string,"position"?: number,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"ebook_files": {
                  Row: {
                    "created_at": string,"ebook_id": string,"file_name": string,"format": Database["public"]['Enums']["ebook_format"],"id": string,"size_bytes": number,"storage_path": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"ebook_id": string,"file_name": string,"format": Database["public"]['Enums']["ebook_format"],"id"?: string,"size_bytes": number,"storage_path": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"ebook_id"?: string,"file_name"?: string,"format"?: Database["public"]['Enums']["ebook_format"],"id"?: string,"size_bytes"?: number,"storage_path"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ebook_files_ebook_id_fkey"
      columns: ["ebook_id"]
isOneToOne: false
      referencedRelation: "ebooks"
      referencedColumns: ["id"]
    }
                  ]
                },"ebooks": {
                  Row: {
                    "author_name": string,"category_slug": string | null,"cover_path": string | null,"created_at": string,"currency": string,"description": string,"id": string,"keywords": (string)[],"learning_points": (string)[],"page_count": number | null,"price_cents": number | null,"published_at": string | null,"sale_ends_at": string | null,"sale_price_cents": number | null,"sale_starts_at": string | null,"sample_path": string | null,"seller_id": string,"slug": string,"status": Database["public"]['Enums']["ebook_status"],"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_name"?: string,"category_slug"?: string | null,"cover_path"?: string | null,"created_at"?: string,"currency"?: string,"description"?: string,"id"?: string,"keywords"?: (string)[],"learning_points"?: (string)[],"page_count"?: number | null,"price_cents"?: number | null,"published_at"?: string | null,"sale_ends_at"?: string | null,"sale_price_cents"?: number | null,"sale_starts_at"?: string | null,"sample_path"?: string | null,"seller_id": string,"slug": string,"status"?: Database["public"]['Enums']["ebook_status"],"title"?: string,"updated_at"?: string
                  }
                  Update: {
                    "author_name"?: string,"category_slug"?: string | null,"cover_path"?: string | null,"created_at"?: string,"currency"?: string,"description"?: string,"id"?: string,"keywords"?: (string)[],"learning_points"?: (string)[],"page_count"?: number | null,"price_cents"?: number | null,"published_at"?: string | null,"sale_ends_at"?: string | null,"sale_price_cents"?: number | null,"sale_starts_at"?: string | null,"sample_path"?: string | null,"seller_id"?: string,"slug"?: string,"status"?: Database["public"]['Enums']["ebook_status"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ebooks_category_slug_fkey"
      columns: ["category_slug"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "ebooks_seller_id_fkey"
      columns: ["seller_id"]
isOneToOne: false
      referencedRelation: "sellers"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "amount_cents": number,"confirmation_secret_hash": string,"created_at": string,"currency": string,"customer_country": string | null,"customer_email": string | null,"delivered_at": string | null,"delivery_attempts": number,"delivery_error": string | null,"delivery_status": Database["public"]['Enums']["delivery_status"],"download_token_hash": string | null,"ebook_id": string,"ebook_title": string,"id": string,"list_price_cents": number | null,"paid_at": string | null,"seller_id": string,"source": string,"status": Database["public"]['Enums']["order_status"],"stripe_checkout_session_id": string,"stripe_payment_intent_id": string | null,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"confirmation_secret_hash": string,"created_at"?: string,"currency": string,"customer_country"?: string | null,"customer_email"?: string | null,"delivered_at"?: string | null,"delivery_attempts"?: number,"delivery_error"?: string | null,"delivery_status"?: Database["public"]['Enums']["delivery_status"],"download_token_hash"?: string | null,"ebook_id": string,"ebook_title": string,"id": string,"list_price_cents"?: number | null,"paid_at"?: string | null,"seller_id": string,"source"?: string,"status"?: Database["public"]['Enums']["order_status"],"stripe_checkout_session_id": string,"stripe_payment_intent_id"?: string | null,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "amount_cents"?: number,"confirmation_secret_hash"?: string,"created_at"?: string,"currency"?: string,"customer_country"?: string | null,"customer_email"?: string | null,"delivered_at"?: string | null,"delivery_attempts"?: number,"delivery_error"?: string | null,"delivery_status"?: Database["public"]['Enums']["delivery_status"],"download_token_hash"?: string | null,"ebook_id"?: string,"ebook_title"?: string,"id"?: string,"list_price_cents"?: number | null,"paid_at"?: string | null,"seller_id"?: string,"source"?: string,"status"?: Database["public"]['Enums']["order_status"],"stripe_checkout_session_id"?: string,"stripe_payment_intent_id"?: string | null,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_ebook_id_fkey"
      columns: ["ebook_id"]
isOneToOne: false
      referencedRelation: "ebooks"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_seller_id_fkey"
      columns: ["seller_id"]
isOneToOne: false
      referencedRelation: "sellers"
      referencedColumns: ["id"]
    }
                  ]
                },"platform_admins": {
                  Row: {
                    "created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reviews": {
                  Row: {
                    "author_name": string,"body": string,"created_at": string,"ebook_id": string,"id": string,"moderation_reason": string | null,"rating": number,"status": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_name": string,"body"?: string,"created_at"?: string,"ebook_id": string,"id"?: string,"moderation_reason"?: string | null,"rating": number,"status"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "author_name"?: string,"body"?: string,"created_at"?: string,"ebook_id"?: string,"id"?: string,"moderation_reason"?: string | null,"rating"?: number,"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_ebook_id_fkey"
      columns: ["ebook_id"]
isOneToOne: false
      referencedRelation: "ebooks"
      referencedColumns: ["id"]
    }
                  ]
                },"sellers": {
                  Row: {
                    "avatar_path": string | null,"banner_path": string | null,"bio": string,"contact_email": string,"created_at": string,"display_name": string,"id": string,"legal_address": string,"legal_name": string,"legal_siret": string,"link_facebook": string | null,"link_instagram": string | null,"link_tiktok": string | null,"link_website": string | null,"link_youtube": string | null,"slug": string,"updated_at": string,"user_id": string,"vat_notice": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"banner_path"?: string | null,"bio"?: string,"contact_email"?: string,"created_at"?: string,"display_name": string,"id"?: string,"legal_address"?: string,"legal_name"?: string,"legal_siret"?: string,"link_facebook"?: string | null,"link_instagram"?: string | null,"link_tiktok"?: string | null,"link_website"?: string | null,"link_youtube"?: string | null,"slug": string,"updated_at"?: string,"user_id": string,"vat_notice"?: string
                  }
                  Update: {
                    "avatar_path"?: string | null,"banner_path"?: string | null,"bio"?: string,"contact_email"?: string,"created_at"?: string,"display_name"?: string,"id"?: string,"legal_address"?: string,"legal_name"?: string,"legal_siret"?: string,"link_facebook"?: string | null,"link_instagram"?: string | null,"link_tiktok"?: string | null,"link_website"?: string | null,"link_youtube"?: string | null,"slug"?: string,"updated_at"?: string,"user_id"?: string,"vat_notice"?: string
                  }
                  Relationships: [
                    
                  ]
                },"short_links": {
                  Row: {
                    "clicks": number,"code": string,"created_at": string,"ebook_id": string | null,"id": string,"seller_id": string,"source": string
                  }
                  ComputedFields: never
                  Insert: {
                    "clicks"?: number,"code": string,"created_at"?: string,"ebook_id"?: string | null,"id"?: string,"seller_id": string,"source": string
                  }
                  Update: {
                    "clicks"?: number,"code"?: string,"created_at"?: string,"ebook_id"?: string | null,"id"?: string,"seller_id"?: string,"source"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "short_links_ebook_id_fkey"
      columns: ["ebook_id"]
isOneToOne: false
      referencedRelation: "ebooks"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "short_links_seller_id_fkey"
      columns: ["seller_id"]
isOneToOne: false
      referencedRelation: "sellers"
      referencedColumns: ["id"]
    }
                  ]
                },"traffic_daily": {
                  Row: {
                    "country": string | null,"day": string,"ebook_id": string | null,"page": string,"seller_id": string | null,"source": string,"views": number
                  }
                  ComputedFields: never
                  Insert: {
                    "country"?: string | null,"day"?: string,"ebook_id"?: string | null,"page": string,"seller_id"?: string | null,"source": string,"views"?: number
                  }
                  Update: {
                    "country"?: string | null,"day"?: string,"ebook_id"?: string | null,"page"?: string,"seller_id"?: string | null,"source"?: string,"views"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "traffic_daily_ebook_id_fkey"
      columns: ["ebook_id"]
isOneToOne: false
      referencedRelation: "ebooks"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "traffic_daily_seller_id_fkey"
      columns: ["seller_id"]
isOneToOne: false
      referencedRelation: "sellers"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "ebook_ratings": {
                  Row: {
                    "ebook_id": string,"rating_avg": number | null,"review_count": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "reviews_ebook_id_fkey"
      columns: ["ebook_id"]
isOneToOne: false
      referencedRelation: "ebooks"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "claim_guest_orders":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"follow_short_link":
{ Args: { "p_code": string,"p_count"?: boolean }; Returns: {
              "ebook_slug": string,"seller_slug": string,"source": string
            }[]
                           },
"has_paid_for":
{ Args: { "p_ebook_id": string }; Returns: boolean
                           },
"owns_seller":
{ Args: { "p_seller_id": string }; Returns: boolean
                           },
"purge_old_traffic":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"record_visit":
{ Args: { "p_country"?: string,"p_ebook_id"?: string,"p_page": string,"p_seller_id"?: string,"p_source": unknown }; Returns: undefined
                           },
"traffic_totals":
{ Args: { "p_seller_id"?: string,"p_since": string }; Returns: Json
                           },
"valid_keywords":
{ Args: { "p_keywords": (string)[] }; Returns: boolean
                           },
"valid_learning_points":
{ Args: { "p_points": (string)[] }; Returns: boolean
                           }
          }
          Enums: {
            "delivery_status": "pending"|"sending"|"sent"|"failed","ebook_format": "pdf"|"epub","ebook_status": "draft"|"published"|"unpublished","order_status": "pending"|"paid"|"expired"|"failed"|"refunded"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "delivery_status": ["pending", "sending", "sent", "failed"],"ebook_format": ["pdf", "epub"],"ebook_status": ["draft", "published", "unpublished"],"order_status": ["pending", "paid", "expired", "failed", "refunded"]
          }
        }
} as const
