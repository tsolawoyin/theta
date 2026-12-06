export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      user_practice_banks: {
        Row: {
          bank_id: string;
          created_at: string;
          position: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          bank_id: string;
          created_at?: string;
          position?: number;
          user_id: string;
        };
        Update: {
          bank_id?: string;
          created_at?: string;
          position?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_practice_banks_bank_id_fkey";
            columns: ["bank_id"];
            isOneToOne: false;
            referencedRelation: "banks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_practice_banks_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          role: Database["public"]["Enums"]["user_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          role?: Database["public"]["Enums"]["user_role"];
          user_id: string;
        };
        Update: {
          role?: Database["public"]["Enums"]["user_role"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      users: {
        Row: {
          email: string;
          id: string;
          username: string;
        };
        ComputedFields: never;
        Insert: {
          email: string;
          id: string;
          username: string;
        };
        Update: {
          email?: string;
          id?: string;
          username?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      find_users: {
        Args: { p_limit?: number; p_query?: string; p_user_ids?: string[] };
        Returns: {
          id: string;
          username: string;
        }[];
      };
      has_role: { Args: { p_role: Database["public"]["Enums"]["user_role"] }; Returns: boolean };
    };
    Enums: {
      user_role: "admin" | "user";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  qbase: {
    Tables: {
      bank_nodes: {
        Row: {
          bank_id: string;
          created_at: string;
          id: string;
          kind: Database["qbase"]["Enums"]["bank_node_kind"];
          parent_id: string | null;
          rank: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          bank_id: string;
          created_at?: string;
          id?: string;
          kind: Database["qbase"]["Enums"]["bank_node_kind"];
          parent_id?: string | null;
          rank?: string;
          updated_at?: string;
        };
        Update: {
          bank_id?: string;
          created_at?: string;
          id?: string;
          kind?: Database["qbase"]["Enums"]["bank_node_kind"];
          parent_id?: string | null;
          rank?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bank_nodes_bank_id_fkey";
            columns: ["bank_id"];
            isOneToOne: false;
            referencedRelation: "banks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bank_nodes_parent_id_fkey";
            columns: ["parent_id", "bank_id"];
            isOneToOne: false;
            referencedRelation: "bank_nodes";
            referencedColumns: ["id", "bank_id"];
          },
        ];
      };
      bank_shares: {
        Row: {
          bank_id: string;
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          bank_id: string;
          created_at?: string;
          user_id: string;
        };
        Update: {
          bank_id?: string;
          created_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bank_shares_bank_id_fkey";
            columns: ["bank_id"];
            isOneToOne: false;
            referencedRelation: "banks";
            referencedColumns: ["id"];
          },
        ];
      };
      bank_tags: {
        Row: {
          bank_id: string;
          created_at: string;
          tag_id: string;
        };
        ComputedFields: never;
        Insert: {
          bank_id: string;
          created_at?: string;
          tag_id: string;
        };
        Update: {
          bank_id?: string;
          created_at?: string;
          tag_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bank_tags_bank_id_fkey";
            columns: ["bank_id"];
            isOneToOne: false;
            referencedRelation: "banks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bank_tags_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["id"];
          },
        ];
      };
      banks: {
        Row: {
          author_id: string;
          created_at: string;
          description: string;
          id: string;
          revision: number;
          title: string;
          updated_at: string;
          visibility: Database["qbase"]["Enums"]["bank_visibility"];
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          created_at?: string;
          description?: string;
          id?: string;
          revision?: number;
          title: string;
          updated_at?: string;
          visibility?: Database["qbase"]["Enums"]["bank_visibility"];
        };
        Update: {
          author_id?: string;
          created_at?: string;
          description?: string;
          id?: string;
          revision?: number;
          title?: string;
          updated_at?: string;
          visibility?: Database["qbase"]["Enums"]["bank_visibility"];
        };
        Relationships: [];
      };
      choice_questions: {
        Row: {
          correct_indices: number[];
          options: string[];
          question_id: string;
          selection_mode: Database["qbase"]["Enums"]["selection_mode"];
        };
        ComputedFields: never;
        Insert: {
          correct_indices: number[];
          options: string[];
          question_id: string;
          selection_mode: Database["qbase"]["Enums"]["selection_mode"];
        };
        Update: {
          correct_indices?: number[];
          options?: string[];
          question_id?: string;
          selection_mode?: Database["qbase"]["Enums"]["selection_mode"];
        };
        Relationships: [
          {
            foreignKeyName: "choice_questions_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: true;
            referencedRelation: "questions";
            referencedColumns: ["node_id"];
          },
        ];
      };
      folders: {
        Row: {
          node_id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          node_id: string;
          title: string;
        };
        Update: {
          node_id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "folders_node_id_fkey";
            columns: ["node_id"];
            isOneToOne: true;
            referencedRelation: "bank_nodes";
            referencedColumns: ["id"];
          },
        ];
      };
      numeric_questions: {
        Row: {
          correct_value: number;
          question_id: string;
          tolerance: number;
        };
        ComputedFields: never;
        Insert: {
          correct_value: number;
          question_id: string;
          tolerance?: number;
        };
        Update: {
          correct_value?: number;
          question_id?: string;
          tolerance?: number;
        };
        Relationships: [
          {
            foreignKeyName: "numeric_questions_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: true;
            referencedRelation: "questions";
            referencedColumns: ["node_id"];
          },
        ];
      };
      questions: {
        Row: {
          body: string;
          explanation: string | null;
          node_id: string;
          type: Database["qbase"]["Enums"]["question_type"];
        };
        ComputedFields: never;
        Insert: {
          body: string;
          explanation?: string | null;
          node_id: string;
          type: Database["qbase"]["Enums"]["question_type"];
        };
        Update: {
          body?: string;
          explanation?: string | null;
          node_id?: string;
          type?: Database["qbase"]["Enums"]["question_type"];
        };
        Relationships: [
          {
            foreignKeyName: "questions_node_id_fkey";
            columns: ["node_id"];
            isOneToOne: true;
            referencedRelation: "bank_nodes";
            referencedColumns: ["id"];
          },
        ];
      };
      short_answer_questions: {
        Row: {
          acceptable_answers: string[];
          question_id: string;
        };
        ComputedFields: never;
        Insert: {
          acceptable_answers: string[];
          question_id: string;
        };
        Update: {
          acceptable_answers?: string[];
          question_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "short_answer_questions_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: true;
            referencedRelation: "questions";
            referencedColumns: ["node_id"];
          },
        ];
      };
      tags: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          slug: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          slug?: string;
        };
        Relationships: [];
      };
      true_false_questions: {
        Row: {
          is_true: boolean;
          question_id: string;
        };
        ComputedFields: never;
        Insert: {
          is_true: boolean;
          question_id: string;
        };
        Update: {
          is_true?: boolean;
          question_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "true_false_questions_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: true;
            referencedRelation: "questions";
            referencedColumns: ["node_id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      can_read_bank: { Args: { p_bank_id: string }; Returns: boolean };
      get_bank_node_path: {
        Args: { p_bank_id: string; p_node_id: string };
        Returns: {
          folder_title: string;
          id: string;
          kind: Database["qbase"]["Enums"]["bank_node_kind"];
          parent_id: string;
          rank: string;
        }[];
      };
      list_practice_banks: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      load_bank: { Args: { p_bank_id: string }; Returns: Json };
      save_bank: {
        Args: {
          p_bank_id: string;
          p_description: string;
          p_expected_revision: number;
          p_nodes: Json;
          p_tag_ids: string[];
          p_title: string;
          p_visibility: Database["qbase"]["Enums"]["bank_visibility"];
        };
        Returns: {
          author_id: string;
          created_at: string;
          description: string;
          id: string;
          revision: number;
          title: string;
          updated_at: string;
          visibility: Database["qbase"]["Enums"]["bank_visibility"];
        };
        SetofOptions: {
          from: "*";
          to: "banks";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      bank_node_kind: "folder" | "question";
      bank_visibility: "public" | "private" | "unlisted";
      question_type: "choice" | "true_false" | "short_answer" | "numeric";
      selection_mode: "one" | "any";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  session: {
    Tables: {
      attempts: {
        Row: {
          answer: NonNullable<Json>;
          created_at: string;
          exam_id: string;
          first_answered_at: string | null;
          flagged: boolean;
          id: string;
          immediate_feedback: boolean;
          last_interacted_at: string | null;
          presented_at: string | null;
          question_id: string;
          question_type: Database["qbase"]["Enums"]["question_type"];
          question_version: number;
          session_id: string;
          session_mode: Database["session"]["Enums"]["session_mode"];
          submitted_at: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          answer?: NonNullable<Json>;
          created_at?: string;
          exam_id: string;
          first_answered_at?: string | null;
          flagged?: boolean;
          id?: string;
          immediate_feedback?: boolean;
          last_interacted_at?: string | null;
          presented_at?: string | null;
          question_id: string;
          question_type: Database["qbase"]["Enums"]["question_type"];
          question_version?: number;
          session_id: string;
          session_mode: Database["session"]["Enums"]["session_mode"];
          submitted_at?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          answer?: NonNullable<Json>;
          created_at?: string;
          exam_id?: string;
          first_answered_at?: string | null;
          flagged?: boolean;
          id?: string;
          immediate_feedback?: boolean;
          last_interacted_at?: string | null;
          presented_at?: string | null;
          question_id?: string;
          question_type?: Database["qbase"]["Enums"]["question_type"];
          question_version?: number;
          session_id?: string;
          session_mode?: Database["session"]["Enums"]["session_mode"];
          submitted_at?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attempts_exam_id_fkey";
            columns: ["exam_id"];
            isOneToOne: false;
            referencedRelation: "session_exams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attempts_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      session_exams: {
        Row: {
          created_at: string;
          current_question_id: string | null;
          id: string;
          name: string;
          position: number;
          question_ids: string[];
          session_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          current_question_id?: string | null;
          id?: string;
          name: string;
          position?: number;
          question_ids?: string[];
          session_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          current_question_id?: string | null;
          id?: string;
          name?: string;
          position?: number;
          question_ids?: string[];
          session_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "session_exams_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      sessions: {
        Row: {
          created_at: string;
          current_exam_id: string | null;
          duration_seconds: number | null;
          id: string;
          immediate_feedback: boolean;
          mode: Database["session"]["Enums"]["session_mode"];
          submitted_at: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          current_exam_id?: string | null;
          duration_seconds?: number | null;
          id?: string;
          immediate_feedback?: boolean;
          mode: Database["session"]["Enums"]["session_mode"];
          submitted_at?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          current_exam_id?: string | null;
          duration_seconds?: number | null;
          id?: string;
          immediate_feedback?: boolean;
          mode?: Database["session"]["Enums"]["session_mode"];
          submitted_at?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      create_session: {
        Args: {
          p_duration_seconds: number | null;
          p_exams: Json;
          p_immediate_feedback: boolean;
          p_mode: Database["session"]["Enums"]["session_mode"];
        };
        Returns: string;
      };
    };
    Enums: {
      session_mode: "study" | "exam";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      user_role: ["admin", "user"],
    },
  },
  qbase: {
    Enums: {
      bank_node_kind: ["folder", "question"],
      bank_visibility: ["public", "private", "unlisted"],
      question_type: ["choice", "true_false", "short_answer", "numeric"],
      selection_mode: ["one", "any"],
    },
  },
  session: {
    Enums: {
      session_mode: ["study", "exam"],
    },
  },
} as const;
