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
      audit_events: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          invitation_id: string | null
          metadata: Json
          target_version_id: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          invitation_id?: string | null
          metadata?: Json
          target_version_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          invitation_id?: string | null
          metadata?: Json
          target_version_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_events_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_events_invitation_id_target_version_id_fkey"
            columns: ["invitation_id", "target_version_id"]
            isOneToOne: false
            referencedRelation: "invitation_versions"
            referencedColumns: ["invitation_id", "id"]
          },
        ]
      }
      cache_outbox: {
        Row: {
          action: string
          attempts: number
          completed_at: string | null
          created_at: string
          id: string
          invitation_id: string
          next_attempt_at: string
          updated_at: string
          version_id: string | null
        }
        Insert: {
          action: string
          attempts?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          invitation_id: string
          next_attempt_at?: string
          updated_at?: string
          version_id?: string | null
        }
        Update: {
          action?: string
          attempts?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          invitation_id?: string
          next_attempt_at?: string
          updated_at?: string
          version_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cache_outbox_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cache_outbox_invitation_id_version_id_fkey"
            columns: ["invitation_id", "version_id"]
            isOneToOne: false
            referencedRelation: "invitation_versions"
            referencedColumns: ["invitation_id", "id"]
          },
        ]
      }
      customers: {
        Row: {
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          created_at: string
          description: string | null
          dress_code: string | null
          end_at: string | null
          event_key: string
          event_type: string
          id: string
          position: number
          start_at: string
          timezone: string
          title: string
          updated_at: string
          venue_key: string | null
          version_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          dress_code?: string | null
          end_at?: string | null
          event_key: string
          event_type: string
          id?: string
          position: number
          start_at: string
          timezone?: string
          title: string
          updated_at?: string
          venue_key?: string | null
          version_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          dress_code?: string | null
          end_at?: string | null
          event_key?: string
          event_type?: string
          id?: string
          position?: number
          start_at?: string
          timezone?: string
          title?: string
          updated_at?: string
          venue_key?: string | null
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "invitation_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_version_id_venue_key_fkey"
            columns: ["version_id", "venue_key"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["version_id", "venue_key"]
          },
        ]
      }
      invitation_operations: {
        Row: {
          approval_state: string
          approved_at: string | null
          assigned_admin: string | null
          created_at: string
          delivered_at: string | null
          delivery_state: string
          id: string
          internal_notes: string | null
          invitation_id: string
          payment_state: string
          updated_at: string
        }
        Insert: {
          approval_state?: string
          approved_at?: string | null
          assigned_admin?: string | null
          created_at?: string
          delivered_at?: string | null
          delivery_state?: string
          id?: string
          internal_notes?: string | null
          invitation_id: string
          payment_state?: string
          updated_at?: string
        }
        Update: {
          approval_state?: string
          approved_at?: string | null
          assigned_admin?: string | null
          created_at?: string
          delivered_at?: string | null
          delivery_state?: string
          id?: string
          internal_notes?: string | null
          invitation_id?: string
          payment_state?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitation_operations_assigned_admin_fkey"
            columns: ["assigned_admin"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitation_operations_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: true
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
        ]
      }
      invitation_sections: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          position: number
          presentation_options: Json
          section_key: string
          title_override: string | null
          type: string
          updated_at: string
          variant: string | null
          version_id: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          position: number
          presentation_options?: Json
          section_key: string
          title_override?: string | null
          type: string
          updated_at?: string
          variant?: string | null
          version_id: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          position?: number
          presentation_options?: Json
          section_key?: string
          title_override?: string | null
          type?: string
          updated_at?: string
          variant?: string | null
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitation_sections_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "invitation_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      invitation_versions: {
        Row: {
          closing_message: string | null
          created_at: string
          created_by: string | null
          edit_counter: number
          id: string
          invitation_id: string
          invitation_message: string | null
          kind: string
          locale: string
          primary_event_key: string | null
          published_at: string | null
          sequence: number
          template_version_id: string
          timezone: string
          title: string | null
          updated_at: string
        }
        Insert: {
          closing_message?: string | null
          created_at?: string
          created_by?: string | null
          edit_counter?: number
          id?: string
          invitation_id: string
          invitation_message?: string | null
          kind?: string
          locale?: string
          primary_event_key?: string | null
          published_at?: string | null
          sequence: number
          template_version_id: string
          timezone?: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          closing_message?: string | null
          created_at?: string
          created_by?: string | null
          edit_counter?: number
          id?: string
          invitation_id?: string
          invitation_message?: string | null
          kind?: string
          locale?: string
          primary_event_key?: string | null
          published_at?: string | null
          sequence?: number
          template_version_id?: string
          timezone?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitation_versions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitation_versions_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitation_versions_primary_event_fk"
            columns: ["id", "primary_event_key"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["version_id", "event_key"]
          },
          {
            foreignKeyName: "invitation_versions_template_version_id_fkey"
            columns: ["template_version_id"]
            isOneToOne: false
            referencedRelation: "template_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          created_by: string | null
          customer_id: string | null
          draft_kind: string | null
          draft_version_id: string | null
          expires_at: string | null
          id: string
          lifecycle_state: string
          published_kind: string | null
          published_version_id: string | null
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          draft_kind?: string | null
          draft_version_id?: string | null
          expires_at?: string | null
          id?: string
          lifecycle_state?: string
          published_kind?: string | null
          published_version_id?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          draft_kind?: string | null
          draft_version_id?: string | null
          expires_at?: string | null
          id?: string
          lifecycle_state?: string
          published_kind?: string | null
          published_version_id?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_draft_fk"
            columns: ["id", "draft_version_id", "draft_kind"]
            isOneToOne: false
            referencedRelation: "invitation_versions"
            referencedColumns: ["invitation_id", "id", "kind"]
          },
          {
            foreignKeyName: "invitations_published_fk"
            columns: ["id", "published_version_id", "published_kind"]
            isOneToOne: false
            referencedRelation: "invitation_versions"
            referencedColumns: ["invitation_id", "id", "kind"]
          },
        ]
      }
      media_assets: {
        Row: {
          bytes: number
          checksum: string | null
          created_at: string
          created_by: string | null
          duration_ms: number | null
          height: number | null
          id: string
          invitation_id: string
          kind: string
          mime_type: string
          private_source_key: string
          public_key: string | null
          readiness: string
          updated_at: string
          width: number | null
        }
        Insert: {
          bytes: number
          checksum?: string | null
          created_at?: string
          created_by?: string | null
          duration_ms?: number | null
          height?: number | null
          id?: string
          invitation_id: string
          kind: string
          mime_type: string
          private_source_key: string
          public_key?: string | null
          readiness?: string
          updated_at?: string
          width?: number | null
        }
        Update: {
          bytes?: number
          checksum?: string | null
          created_at?: string
          created_by?: string | null
          duration_ms?: number | null
          height?: number | null
          id?: string
          invitation_id?: string
          kind?: string
          mime_type?: string
          private_source_key?: string
          public_key?: string | null
          readiness?: string
          updated_at?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "media_assets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_assets_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_minor: number
          created_at: string
          currency: string
          external_reference: string | null
          id: string
          invitation_id: string
          kind: string
          method: string
          occurred_at: string
          recorded_by: string | null
        }
        Insert: {
          amount_minor: number
          created_at?: string
          currency: string
          external_reference?: string | null
          id?: string
          invitation_id: string
          kind: string
          method: string
          occurred_at: string
          recorded_by?: string | null
        }
        Update: {
          amount_minor?: number
          created_at?: string
          currency?: string
          external_reference?: string | null
          id?: string
          invitation_id?: string
          kind?: string
          method?: string
          occurred_at?: string
          recorded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      people: {
        Row: {
          created_at: string
          display_name: string
          family_text: string | null
          id: string
          person_key: string
          position: number
          role: string
          updated_at: string
          version_id: string
        }
        Insert: {
          created_at?: string
          display_name: string
          family_text?: string | null
          id?: string
          person_key: string
          position: number
          role: string
          updated_at?: string
          version_id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          family_text?: string | null
          id?: string
          person_key?: string
          position?: number
          role?: string
          updated_at?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "people_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "invitation_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          active: boolean
          created_at: string
          display_name: string
          id: string
          role: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          display_name: string
          id: string
          role?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          display_name?: string
          id?: string
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      publish_requests: {
        Row: {
          actor_id: string | null
          created_at: string
          id: string
          idempotency_key: string
          invitation_id: string
          resulting_kind: string | null
          resulting_version_id: string
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: string
          idempotency_key: string
          invitation_id: string
          resulting_kind?: string | null
          resulting_version_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: string
          idempotency_key?: string
          invitation_id?: string
          resulting_kind?: string | null
          resulting_version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "publish_requests_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publish_requests_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publish_requests_invitation_id_resulting_version_id_result_fkey"
            columns: ["invitation_id", "resulting_version_id", "resulting_kind"]
            isOneToOne: false
            referencedRelation: "invitation_versions"
            referencedColumns: ["invitation_id", "id", "kind"]
          },
        ]
      }
      rsvp_settings: {
        Row: {
          consent_text: string | null
          created_at: string
          deadline: string | null
          enabled: boolean
          id: string
          max_party_size: number
          updated_at: string
          version_id: string
        }
        Insert: {
          consent_text?: string | null
          created_at?: string
          deadline?: string | null
          enabled?: boolean
          id?: string
          max_party_size?: number
          updated_at?: string
          version_id: string
        }
        Update: {
          consent_text?: string | null
          created_at?: string
          deadline?: string | null
          enabled?: boolean
          id?: string
          max_party_size?: number
          updated_at?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rsvp_settings_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: true
            referencedRelation: "invitation_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      rsvps: {
        Row: {
          attendance: string
          consent_at: string | null
          created_at: string
          guest_name: string
          id: string
          invitation_id: string
          message: string | null
          party_size: number
          request_id: string
          viewed_kind: string | null
          viewed_version_id: string | null
        }
        Insert: {
          attendance: string
          consent_at?: string | null
          created_at?: string
          guest_name: string
          id?: string
          invitation_id: string
          message?: string | null
          party_size: number
          request_id: string
          viewed_kind?: string | null
          viewed_version_id?: string | null
        }
        Update: {
          attendance?: string
          consent_at?: string | null
          created_at?: string
          guest_name?: string
          id?: string
          invitation_id?: string
          message?: string | null
          party_size?: number
          request_id?: string
          viewed_kind?: string | null
          viewed_version_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rsvps_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rsvps_invitation_id_viewed_version_id_viewed_kind_fkey"
            columns: ["invitation_id", "viewed_version_id", "viewed_kind"]
            isOneToOne: false
            referencedRelation: "invitation_versions"
            referencedColumns: ["invitation_id", "id", "kind"]
          },
        ]
      }
      section_events: {
        Row: {
          created_at: string
          event_key: string
          id: string
          position: number
          section_key: string
          updated_at: string
          version_id: string
        }
        Insert: {
          created_at?: string
          event_key: string
          id?: string
          position: number
          section_key: string
          updated_at?: string
          version_id: string
        }
        Update: {
          created_at?: string
          event_key?: string
          id?: string
          position?: number
          section_key?: string
          updated_at?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "section_events_version_id_event_key_fkey"
            columns: ["version_id", "event_key"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["version_id", "event_key"]
          },
          {
            foreignKeyName: "section_events_version_id_section_key_fkey"
            columns: ["version_id", "section_key"]
            isOneToOne: false
            referencedRelation: "invitation_sections"
            referencedColumns: ["version_id", "section_key"]
          },
        ]
      }
      section_media: {
        Row: {
          alt_text: string
          asset_id: string
          caption: string | null
          created_at: string
          enabled: boolean
          focal_x: number | null
          focal_y: number | null
          id: string
          invitation_id: string
          position: number
          role: string
          section_key: string
          updated_at: string
          version_id: string
        }
        Insert: {
          alt_text?: string
          asset_id: string
          caption?: string | null
          created_at?: string
          enabled?: boolean
          focal_x?: number | null
          focal_y?: number | null
          id?: string
          invitation_id: string
          position: number
          role: string
          section_key: string
          updated_at?: string
          version_id: string
        }
        Update: {
          alt_text?: string
          asset_id?: string
          caption?: string | null
          created_at?: string
          enabled?: boolean
          focal_x?: number | null
          focal_y?: number | null
          id?: string
          invitation_id?: string
          position?: number
          role?: string
          section_key?: string
          updated_at?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "section_media_invitation_id_asset_id_fkey"
            columns: ["invitation_id", "asset_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["invitation_id", "id"]
          },
          {
            foreignKeyName: "section_media_invitation_id_version_id_fkey"
            columns: ["invitation_id", "version_id"]
            isOneToOne: false
            referencedRelation: "invitation_versions"
            referencedColumns: ["invitation_id", "id"]
          },
          {
            foreignKeyName: "section_media_version_id_section_key_fkey"
            columns: ["version_id", "section_key"]
            isOneToOne: false
            referencedRelation: "invitation_sections"
            referencedColumns: ["version_id", "section_key"]
          },
        ]
      }
      section_text_items: {
        Row: {
          body: string | null
          created_at: string
          heading: string | null
          id: string
          item_key: string
          link_url: string | null
          position: number
          section_key: string
          updated_at: string
          version_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          heading?: string | null
          id?: string
          item_key: string
          link_url?: string | null
          position: number
          section_key: string
          updated_at?: string
          version_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          heading?: string | null
          id?: string
          item_key?: string
          link_url?: string | null
          position?: number
          section_key?: string
          updated_at?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "section_text_items_version_id_section_key_fkey"
            columns: ["version_id", "section_key"]
            isOneToOne: false
            referencedRelation: "invitation_sections"
            referencedColumns: ["version_id", "section_key"]
          },
        ]
      }
      template_versions: {
        Row: {
          created_at: string
          data_schema_version: number
          id: string
          manifest_checksum: string | null
          release_state: string
          renderer_key: string
          template_id: string
          updated_at: string
          version: number
        }
        Insert: {
          created_at?: string
          data_schema_version: number
          id?: string
          manifest_checksum?: string | null
          release_state?: string
          renderer_key: string
          template_id: string
          updated_at?: string
          version: number
        }
        Update: {
          created_at?: string
          data_schema_version?: number
          id?: string
          manifest_checksum?: string | null
          release_state?: string
          renderer_key?: string
          template_id?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "template_versions_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "templates"
            referencedColumns: ["id"]
          },
        ]
      }
      templates: {
        Row: {
          catalog_state: string
          category: string
          code: string
          created_at: string
          description: string | null
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          catalog_state?: string
          category: string
          code: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          catalog_state?: string
          category?: string
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      venues: {
        Row: {
          address: string
          created_at: string
          id: string
          latitude: number | null
          longitude: number | null
          map_url: string | null
          name: string
          position: number
          updated_at: string
          venue_key: string
          version_id: string
        }
        Insert: {
          address: string
          created_at?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          map_url?: string | null
          name: string
          position?: number
          updated_at?: string
          venue_key: string
          version_id: string
        }
        Update: {
          address?: string
          created_at?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          map_url?: string | null
          name?: string
          position?: number
          updated_at?: string
          venue_key?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venues_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "invitation_versions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_invitation_draft: {
        Args: { actor: string; invitation: string }
        Returns: Json
      }
      admin_invitation_list: {
        Args: { actor: string; page?: number }
        Returns: Json
      }
      admin_invitation_media_sources: {
        Args: { actor: string; invitation: string; revision: string }
        Returns: Json
      }
      admin_publish_invitation: {
        Args: {
          actor: string
          expected_counter: number
          expected_version: string
          invitation: string
          validated_source: Json
        }
        Returns: Json
      }
      admin_save_invitation_draft: {
        Args: {
          actor: string
          expected_counter: number
          invitation: string
          payload: Json
        }
        Returns: string
      }
      admin_save_invitation_draft_http: {
        Args: {
          actor: string
          expected_counter: number
          invitation: string
          payload: Json
        }
        Returns: string
      }
      admin_save_invitation_media: {
        Args: {
          actor: string
          expected_counter: number
          expected_version: string
          invitation: string
          new_asset?: Json
          placements: Json
        }
        Returns: undefined
      }
      invitation_media_delivery: {
        Args: { actor?: string; asset: string; revision: string }
        Returns: Json
      }
      invitation_public_pointer: {
        Args: { invitation_slug: string }
        Returns: string
      }
      invitation_published_source: { Args: { revision: string }; Returns: Json }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
