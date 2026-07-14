export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export type UserRole = 'admin' | 'cajero' | 'mesero' | 'cocina'

export type Database = {
  public: {
    Tables: {
      [key: string]: {
        Row: Record<string, unknown>
        Insert: Record<string, unknown>
        Update: Record<string, unknown>
        Relationships: Array<{
          foreignKeyName: string
          columns: string[]
          isOneToOne: boolean
          referencedRelation: string
          referencedColumns: string[]
        }>
      }
      profiles: {
        Row: {
          id: string
          full_name: string | null
          role: UserRole
          active: boolean
          created_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          role?: UserRole
          active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          role?: UserRole
          active?: boolean
          created_at?: string
        }
        Relationships: []
      }
      menu_items: {
        Row: {
          id: string
          label: string
          route: string
          icon: string | null
          parent_id: string | null
          module: string
          display_order: number
          active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          label: string
          route: string
          icon?: string | null
          parent_id?: string | null
          module: string
          display_order?: number
          active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          label?: string
          route?: string
          icon?: string | null
          parent_id?: string | null
          module?: string
          display_order?: number
          active?: boolean
          created_at?: string
        }
        Relationships: []
      }
      menu_permissions: {
        Row: {
          id: string
          menu_item_id: string
          role: string
          can_view: boolean
          can_create: boolean
          can_edit: boolean
          can_delete: boolean
        }
        Insert: {
          id?: string
          menu_item_id: string
          role: string
          can_view?: boolean
          can_create?: boolean
          can_edit?: boolean
          can_delete?: boolean
        }
        Update: {
          id?: string
          menu_item_id?: string
          role?: string
          can_view?: boolean
          can_create?: boolean
          can_edit?: boolean
          can_delete?: boolean
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          id: string
          user_id: string | null
          user_email: string | null
          action: string
          entity: string
          entity_id: string | null
          entity_name: string | null
          changes: Json | null
          metadata: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          user_email?: string | null
          action: string
          entity: string
          entity_id?: string | null
          entity_name?: string | null
          changes?: Json | null
          metadata?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          user_email?: string | null
          action?: string
          entity?: string
          entity_id?: string | null
          entity_name?: string | null
          changes?: Json | null
          metadata?: Json | null
          created_at?: string
        }
        Relationships: []
      }
      system_config: {
        Row: {
          key: string
          value: Json
          description: string | null
          updated_at: string
        }
        Insert: {
          key: string
          value: Json
          description?: string | null
          updated_at?: string
        }
        Update: {
          key?: string
          value?: Json
          description?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      encrypted_passwords: {
        Row: {
          id: string
          user_id: string
          encrypted_password: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          encrypted_password: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          encrypted_password?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      product_categories: {
        Row: {
          id: string
          name: string
          icon: string | null
          display_order: number
          active: boolean
        }
        Insert: {
          id?: string
          name: string
          icon?: string | null
          display_order?: number
          active?: boolean
        }
        Update: {
          id?: string
          name?: string
          icon?: string | null
          display_order?: number
          active?: boolean
        }
        Relationships: []
      }
      products: {
        Row: {
          id: string
          category_id: string
          sku: string | null
          name: string
          description: string | null
          price: number
          image_url: string | null
          stock: number
          stock_alert_threshold: number
          available: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          category_id: string
          sku?: string | null
          name: string
          description?: string | null
          price: number
          image_url?: string | null
          stock?: number
          stock_alert_threshold?: number
          available?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          category_id?: string
          sku?: string | null
          name?: string
          description?: string | null
          price?: number
          image_url?: string | null
          stock?: number
          stock_alert_threshold?: number
          available?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          id: string
          product_id: string
          movement_type: string
          quantity: number
          stock_before: number
          stock_after: number
          unit_cost: number | null
          reference_id: string | null
          reference_type: string | null
          notes: string | null
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          product_id: string
          movement_type: string
          quantity: number
          stock_before: number
          stock_after: number
          unit_cost?: number | null
          reference_id?: string | null
          reference_type?: string | null
          notes?: string | null
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          product_id?: string
          movement_type?: string
          quantity?: number
          stock_before?: number
          stock_after?: number
          unit_cost?: number | null
          reference_id?: string | null
          reference_type?: string | null
          notes?: string | null
          created_by?: string | null
          created_at?: string
        }
        Relationships: []
      }
      purchases: {
        Row: {
          id: string
          supplier_name: string | null
          invoice_number: string | null
          total: number | null
          notes: string | null
          received_by: string | null
          received_at: string
        }
        Insert: {
          id?: string
          supplier_name?: string | null
          invoice_number?: string | null
          total?: number | null
          notes?: string | null
          received_by?: string | null
          received_at?: string
        }
        Update: {
          id?: string
          supplier_name?: string | null
          invoice_number?: string | null
          total?: number | null
          notes?: string | null
          received_by?: string | null
          received_at?: string
        }
        Relationships: []
      }
      purchase_items: {
        Row: {
          id: string
          purchase_id: string
          product_id: string
          quantity: number
          unit_cost: number
          subtotal: number
        }
        Insert: {
          id?: string
          purchase_id: string
          product_id: string
          quantity: number
          unit_cost: number
          subtotal: number
        }
        Update: {
          id?: string
          purchase_id?: string
          product_id?: string
          quantity?: number
          unit_cost?: number
          subtotal?: number
        }
        Relationships: []
      }
      zones: {
        Row: {
          id: string
          name: string
          display_order: number
        }
        Insert: {
          id?: string
          name: string
          display_order?: number
        }
        Update: {
          id?: string
          name?: string
          display_order?: number
        }
        Relationships: []
      }
      tables: {
        Row: {
          id: string
          zone_id: string | null
          number: string
          capacity: number
          status: string
          active: boolean
        }
        Insert: {
          id?: string
          zone_id?: string | null
          number: string
          capacity?: number
          status?: string
          active?: boolean
        }
        Update: {
          id?: string
          zone_id?: string | null
          number?: string
          capacity?: number
          status?: string
          active?: boolean
        }
        Relationships: []
      }
      tabs: {
        Row: {
          id: string
          table_id: string
          opened_by: string | null
          opened_at: string
          closed_at: string | null
          closed_by: string | null
          status: string
          total: number
          payment_method: string | null
          notes: string | null
        }
        Insert: {
          id?: string
          table_id: string
          opened_by?: string | null
          opened_at?: string
          closed_at?: string | null
          closed_by?: string | null
          status?: string
          total?: number
          payment_method?: string | null
          notes?: string | null
        }
        Update: {
          id?: string
          table_id?: string
          opened_by?: string | null
          opened_at?: string
          closed_at?: string | null
          closed_by?: string | null
          status?: string
          total?: number
          payment_method?: string | null
          notes?: string | null
        }
        Relationships: []
      }
      orders: {
        Row: {
          id: string
          tab_id: string
          waiter_id: string | null
          status: string
          notes: string | null
          created_at: string
          ready_at: string | null
          delivered_at: string | null
          cancelled_at: string | null
          cancelled_reason: string | null
        }
        Insert: {
          id?: string
          tab_id: string
          waiter_id?: string | null
          status?: string
          notes?: string | null
          created_at?: string
          ready_at?: string | null
          delivered_at?: string | null
          cancelled_at?: string | null
          cancelled_reason?: string | null
        }
        Update: {
          id?: string
          tab_id?: string
          waiter_id?: string | null
          status?: string
          notes?: string | null
          created_at?: string
          ready_at?: string | null
          delivered_at?: string | null
          cancelled_at?: string | null
          cancelled_reason?: string | null
        }
        Relationships: []
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          product_id: string
          quantity: number
          unit_price: number
          subtotal: number
          notes: string | null
        }
        Insert: {
          id?: string
          order_id: string
          product_id: string
          quantity: number
          unit_price: number
          subtotal: number
          notes?: string | null
        }
        Update: {
          id?: string
          order_id?: string
          product_id?: string
          quantity?: number
          unit_price?: number
          subtotal?: number
          notes?: string | null
        }
        Relationships: []
      }
      cash_registers: {
        Row: {
          id: string
          opened_by: string
          opened_at: string
          opening_amount: number
          closed_by: string | null
          closed_at: string | null
          closing_amount: number | null
          expected_amount: number | null
          difference: number | null
          status: string
          notes: string | null
        }
        Insert: {
          id?: string
          opened_by: string
          opened_at?: string
          opening_amount: number
          closed_by?: string | null
          closed_at?: string | null
          closing_amount?: number | null
          expected_amount?: number | null
          difference?: number | null
          status?: string
          notes?: string | null
        }
        Update: {
          id?: string
          opened_by?: string
          opened_at?: string
          opening_amount?: number
          closed_by?: string | null
          closed_at?: string | null
          closing_amount?: number | null
          expected_amount?: number | null
          difference?: number | null
          status?: string
          notes?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          id: string
          recipient_id: string | null
          recipient_role: string | null
          type: string
          payload: Json | null
          read_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          recipient_id?: string | null
          recipient_role?: string | null
          type: string
          payload?: Json | null
          read_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          recipient_id?: string | null
          recipient_role?: string | null
          type?: string
          payload?: Json | null
          read_at?: string | null
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, unknown>
    Functions: Record<string, unknown>
  }
}
