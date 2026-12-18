// Gerado a partir de supabase/01_schema.sql. Se mudar o banco, gere de novo:
// npx supabase gen types typescript --project-id SEU_ID > src/types/database.ts

export type Database = {
  public: {
    Tables: {
      competition_teams: {
        Row: {
          competition_id: string
          team_id: string
          points_adjustment: number
          group_name: string | null
        };
        Insert: {
          competition_id: string
          team_id: string
          points_adjustment?: number
          group_name?: string | null
        };
        Update: {
          competition_id?: string
          team_id?: string
          points_adjustment?: number
          group_name?: string | null
        };
        Relationships: [
          { foreignKeyName: "competition_teams_competition_id_fkey"; columns: ["competition_id"]; isOneToOne: false; referencedRelation: "competitions"; referencedColumns: ["id"] },
          { foreignKeyName: "competition_teams_team_id_fkey"; columns: ["team_id"]; isOneToOne: false; referencedRelation: "teams"; referencedColumns: ["id"] },
        ];
      };
      competitions: {
        Row: {
          id: string
          name: string
          season: number
          slug: string
          half_minutes: number
          points_win: number
          points_draw: number
          qualification_spots: number
          relegation_spots: number
          format: string
          created_at: string
          is_champion: boolean
          logo_url: string | null
        };
        Insert: {
          id?: string
          name: string
          season: number
          slug: string
          half_minutes?: number
          points_win?: number
          points_draw?: number
          qualification_spots?: number
          relegation_spots?: number
          format?: string
          created_at?: string
          is_champion?: boolean
          logo_url?: string | null
        };
        Update: {
          id?: string
          name?: string
          season?: number
          slug?: string
          half_minutes?: number
          points_win?: number
          points_draw?: number
          qualification_spots?: number
          relegation_spots?: number
          format?: string
          created_at?: string
          is_champion?: boolean
          logo_url?: string | null
        };
        Relationships: [
        ];
      };
      match_events: {
        Row: {
          id: string
          match_id: string
          team_id: string | null
          type: Database["public"]["Enums"]["event_type"]
          player_id: string | null
          player_label: string | null
          assist_player_id: string | null
          player_in_id: string | null
          player_out_id: string | null
          period: Database["public"]["Enums"]["match_status"] | null
          minute: number | null
          stoppage_minute: number | null
          description: string | null
          client_event_id: string | null
          created_by: string | null
          created_at: string
        };
        Insert: {
          id?: string
          match_id: string
          team_id?: string | null
          type: Database["public"]["Enums"]["event_type"]
          player_id?: string | null
          player_label?: string | null
          assist_player_id?: string | null
          player_in_id?: string | null
          player_out_id?: string | null
          period?: Database["public"]["Enums"]["match_status"] | null
          minute?: number | null
          stoppage_minute?: number | null
          description?: string | null
          client_event_id?: string | null
          created_by?: string | null
          created_at?: string
        };
        Update: {
          id?: string
          match_id?: string
          team_id?: string | null
          type?: Database["public"]["Enums"]["event_type"]
          player_id?: string | null
          player_label?: string | null
          assist_player_id?: string | null
          player_in_id?: string | null
          player_out_id?: string | null
          period?: Database["public"]["Enums"]["match_status"] | null
          minute?: number | null
          stoppage_minute?: number | null
          description?: string | null
          client_event_id?: string | null
          created_by?: string | null
          created_at?: string
        };
        Relationships: [
          { foreignKeyName: "match_events_assist_player_id_fkey"; columns: ["assist_player_id"]; isOneToOne: false; referencedRelation: "players"; referencedColumns: ["id"] },
          { foreignKeyName: "match_events_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "match_events_match_id_fkey"; columns: ["match_id"]; isOneToOne: false; referencedRelation: "matches"; referencedColumns: ["id"] },
          { foreignKeyName: "match_events_player_id_fkey"; columns: ["player_id"]; isOneToOne: false; referencedRelation: "players"; referencedColumns: ["id"] },
          { foreignKeyName: "match_events_player_in_id_fkey"; columns: ["player_in_id"]; isOneToOne: false; referencedRelation: "players"; referencedColumns: ["id"] },
          { foreignKeyName: "match_events_player_out_id_fkey"; columns: ["player_out_id"]; isOneToOne: false; referencedRelation: "players"; referencedColumns: ["id"] },
          { foreignKeyName: "match_events_team_id_fkey"; columns: ["team_id"]; isOneToOne: false; referencedRelation: "teams"; referencedColumns: ["id"] },
        ];
      };
      match_lineups: {
        Row: {
          match_id: string
          team_id: string
          player_id: string
          role: Database["public"]["Enums"]["lineup_role"]
          formation_slot: number | null
          pos_x: number | null
          pos_y: number | null
          is_captain: boolean
        };
        Insert: {
          match_id: string
          team_id: string
          player_id: string
          role: Database["public"]["Enums"]["lineup_role"]
          formation_slot?: number | null
          pos_x?: number | null
          pos_y?: number | null
          is_captain?: boolean
        };
        Update: {
          match_id?: string
          team_id?: string
          player_id?: string
          role?: Database["public"]["Enums"]["lineup_role"]
          formation_slot?: number | null
          pos_x?: number | null
          pos_y?: number | null
          is_captain?: boolean
        };
        Relationships: [
          { foreignKeyName: "match_lineups_match_id_fkey"; columns: ["match_id"]; isOneToOne: false; referencedRelation: "matches"; referencedColumns: ["id"] },
          { foreignKeyName: "match_lineups_player_id_fkey"; columns: ["player_id"]; isOneToOne: false; referencedRelation: "players"; referencedColumns: ["id"] },
          { foreignKeyName: "match_lineups_team_id_fkey"; columns: ["team_id"]; isOneToOne: false; referencedRelation: "teams"; referencedColumns: ["id"] },
        ];
      };
      match_momentum: {
        Row: {
          match_id: string
          half: number
          bucket_start: number
          home_pressure: number
          away_pressure: number
        };
        Insert: {
          match_id: string
          half: number
          bucket_start: number
          home_pressure?: number
          away_pressure?: number
        };
        Update: {
          match_id?: string
          half?: number
          bucket_start?: number
          home_pressure?: number
          away_pressure?: number
        };
        Relationships: [
          { foreignKeyName: "match_momentum_match_id_fkey"; columns: ["match_id"]; isOneToOne: false; referencedRelation: "matches"; referencedColumns: ["id"] },
        ];
      };
      match_stats: {
        Row: {
          match_id: string
          team_id: string
          shots: number
          shots_on_target: number
          corners: number
          fouls: number
          offsides: number
          possession: number
        };
        Insert: {
          match_id: string
          team_id: string
          shots?: number
          shots_on_target?: number
          corners?: number
          fouls?: number
          offsides?: number
          possession?: number
        };
        Update: {
          match_id?: string
          team_id?: string
          shots?: number
          shots_on_target?: number
          corners?: number
          fouls?: number
          offsides?: number
          possession?: number
        };
        Relationships: [
          { foreignKeyName: "match_stats_match_id_fkey"; columns: ["match_id"]; isOneToOne: false; referencedRelation: "matches"; referencedColumns: ["id"] },
          { foreignKeyName: "match_stats_team_id_fkey"; columns: ["team_id"]; isOneToOne: false; referencedRelation: "teams"; referencedColumns: ["id"] },
        ];
      };
      matches: {
        Row: {
          stage: string | null
          id: string
          competition_id: string | null
          round: number | null
          home_team_id: string
          away_team_id: string
          venue_id: string | null
          kickoff_at: string
          status: Database["public"]["Enums"]["match_status"]
          home_score: number
          away_score: number
          home_penalties: number | null
          away_penalties: number | null
          period_started_at: string | null
          clock_base_minute: number
          first_half_stoppage: number
          second_half_stoppage: number
          home_formation: string | null
          away_formation: string | null
          coach_name: string | null
          youtube_url: string | null
          instagram_url: string | null
          counts_for_standings: boolean
          finished_at: string | null
          created_at: string
        };
        Insert: {
          stage?: string | null
          id?: string
          competition_id?: string | null
          round?: number | null
          home_team_id: string
          away_team_id: string
          venue_id?: string | null
          kickoff_at: string
          status?: Database["public"]["Enums"]["match_status"]
          home_score?: number
          away_score?: number
          home_penalties?: number | null
          away_penalties?: number | null
          period_started_at?: string | null
          clock_base_minute?: number
          first_half_stoppage?: number
          second_half_stoppage?: number
          home_formation?: string | null
          away_formation?: string | null
          coach_name?: string | null
          youtube_url?: string | null
          instagram_url?: string | null
          counts_for_standings?: boolean
          finished_at?: string | null
          created_at?: string
        };
        Update: {
          stage?: string | null
          id?: string
          competition_id?: string | null
          round?: number | null
          home_team_id?: string
          away_team_id?: string
          venue_id?: string | null
          kickoff_at?: string
          status?: Database["public"]["Enums"]["match_status"]
          home_score?: number
          away_score?: number
          home_penalties?: number | null
          away_penalties?: number | null
          period_started_at?: string | null
          clock_base_minute?: number
          first_half_stoppage?: number
          second_half_stoppage?: number
          home_formation?: string | null
          away_formation?: string | null
          coach_name?: string | null
          youtube_url?: string | null
          instagram_url?: string | null
          counts_for_standings?: boolean
          finished_at?: string | null
          created_at?: string
        };
        Relationships: [
          { foreignKeyName: "matches_away_team_id_fkey"; columns: ["away_team_id"]; isOneToOne: false; referencedRelation: "teams"; referencedColumns: ["id"] },
          { foreignKeyName: "matches_competition_id_fkey"; columns: ["competition_id"]; isOneToOne: false; referencedRelation: "competitions"; referencedColumns: ["id"] },
          { foreignKeyName: "matches_home_team_id_fkey"; columns: ["home_team_id"]; isOneToOne: false; referencedRelation: "teams"; referencedColumns: ["id"] },
          { foreignKeyName: "matches_venue_id_fkey"; columns: ["venue_id"]; isOneToOne: false; referencedRelation: "venues"; referencedColumns: ["id"] },
        ];
      };
      media: {
        Row: {
          id: string
          match_id: string | null
          news_id: string | null
          url: string
          caption: string | null
          sort_order: number
          created_at: string
        };
        Insert: {
          id?: string
          match_id?: string | null
          news_id?: string | null
          url: string
          caption?: string | null
          sort_order?: number
          created_at?: string
        };
        Update: {
          id?: string
          match_id?: string | null
          news_id?: string | null
          url?: string
          caption?: string | null
          sort_order?: number
          created_at?: string
        };
        Relationships: [
          { foreignKeyName: "media_match_id_fkey"; columns: ["match_id"]; isOneToOne: false; referencedRelation: "matches"; referencedColumns: ["id"] },
          { foreignKeyName: "media_news_id_fkey"; columns: ["news_id"]; isOneToOne: false; referencedRelation: "news"; referencedColumns: ["id"] },
        ];
      };
      news: {
        Row: {
          id: string
          title: string
          slug: string
          category: Database["public"]["Enums"]["news_category"]
          summary: string | null
          content: string
          cover_url: string | null
          match_id: string | null
          author_id: string | null
          published: boolean
          featured: boolean
          published_at: string | null
          created_at: string
          updated_at: string
        };
        Insert: {
          id?: string
          title: string
          slug: string
          category: Database["public"]["Enums"]["news_category"]
          summary?: string | null
          content?: string
          cover_url?: string | null
          match_id?: string | null
          author_id?: string | null
          published?: boolean
          featured?: boolean
          published_at?: string | null
          created_at?: string
          updated_at?: string
        };
        Update: {
          id?: string
          title?: string
          slug?: string
          category?: Database["public"]["Enums"]["news_category"]
          summary?: string | null
          content?: string
          cover_url?: string | null
          match_id?: string | null
          author_id?: string | null
          published?: boolean
          featured?: boolean
          published_at?: string | null
          created_at?: string
          updated_at?: string
        };
        Relationships: [
          { foreignKeyName: "news_author_id_fkey"; columns: ["author_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "news_match_id_fkey"; columns: ["match_id"]; isOneToOne: false; referencedRelation: "matches"; referencedColumns: ["id"] },
        ];
      };
      signings: {
        Row: {
          id: string
          player_name: string
          position: string | null
          photo_url: string | null
          competition_id: string | null
          note: string | null
          published: boolean
          notify: boolean
          signed_at: string
          created_at: string
        };
        Insert: {
          id?: string
          player_name: string
          position?: string | null
          photo_url?: string | null
          competition_id?: string | null
          note?: string | null
          published?: boolean
          notify?: boolean
          signed_at?: string
          created_at?: string
        };
        Update: {
          id?: string
          player_name?: string
          position?: string | null
          photo_url?: string | null
          competition_id?: string | null
          note?: string | null
          published?: boolean
          notify?: boolean
          signed_at?: string
          created_at?: string
        };
        Relationships: [
          { foreignKeyName: "signings_competition_id_fkey"; columns: ["competition_id"]; isOneToOne: false; referencedRelation: "competitions"; referencedColumns: ["id"] },
        ];
      };
      notification_outbox: {
        Row: {
          id: string
          match_id: string | null
          url: string | null
          event_id: string | null
          kind: string
          title: string
          body: string
          dedupe_key: string
          sent_at: string | null
          created_at: string
        };
        Insert: {
          id?: string
          match_id?: string | null
          url?: string | null
          event_id?: string | null
          kind: string
          title: string
          body: string
          dedupe_key: string
          sent_at?: string | null
          created_at?: string
        };
        Update: {
          id?: string
          match_id?: string | null
          url?: string | null
          event_id?: string | null
          kind?: string
          title?: string
          body?: string
          dedupe_key?: string
          sent_at?: string | null
          created_at?: string
        };
        Relationships: [
          { foreignKeyName: "notification_outbox_event_id_fkey"; columns: ["event_id"]; isOneToOne: false; referencedRelation: "match_events"; referencedColumns: ["id"] },
          { foreignKeyName: "notification_outbox_match_id_fkey"; columns: ["match_id"]; isOneToOne: false; referencedRelation: "matches"; referencedColumns: ["id"] },
        ];
      };
      player_absences: {
        Row: {
          id: string
          player_id: string
          reason: Database["public"]["Enums"]["absence_reason"]
          starts_on: string
          ends_on: string | null
        };
        Insert: {
          id?: string
          player_id: string
          reason: Database["public"]["Enums"]["absence_reason"]
          starts_on?: string
          ends_on?: string | null
        };
        Update: {
          id?: string
          player_id?: string
          reason?: Database["public"]["Enums"]["absence_reason"]
          starts_on?: string
          ends_on?: string | null
        };
        Relationships: [
          { foreignKeyName: "player_absences_player_id_fkey"; columns: ["player_id"]; isOneToOne: false; referencedRelation: "players"; referencedColumns: ["id"] },
        ];
      };
      player_ratings: {
        Row: {
          match_id: string
          player_id: string
          user_id: string
          score: number
          created_at: string
        };
        Insert: {
          match_id: string
          player_id: string
          user_id: string
          score: number
          created_at?: string
        };
        Update: {
          match_id?: string
          player_id?: string
          user_id?: string
          score?: number
          created_at?: string
        };
        Relationships: [
          { foreignKeyName: "player_ratings_match_id_fkey"; columns: ["match_id"]; isOneToOne: false; referencedRelation: "matches"; referencedColumns: ["id"] },
          { foreignKeyName: "player_ratings_player_id_fkey"; columns: ["player_id"]; isOneToOne: false; referencedRelation: "players"; referencedColumns: ["id"] },
          { foreignKeyName: "player_ratings_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
      };
      player_of_month_votes: {
        Row: {
          month: string
          user_id: string
          player_id: string
          created_at: string
        };
        Insert: {
          month: string
          user_id: string
          player_id: string
          created_at?: string
        };
        Update: {
          month?: string
          user_id?: string
          player_id?: string
          created_at?: string
        };
        Relationships: [];
      };
      best_player_votes: {
        Row: {
          match_id: string
          user_id: string
          player_id: string
          created_at: string
        };
        Insert: {
          match_id: string
          user_id: string
          player_id: string
          created_at?: string
        };
        Update: {
          match_id?: string
          user_id?: string
          player_id?: string
          created_at?: string
        };
        Relationships: [];
      };
      fan_seasons: {
        Row: {
          season: number
          closed_at: string | null
        };
        Insert: {
          season: number
          closed_at?: string | null
        };
        Update: {
          season?: number
          closed_at?: string | null
        };
        Relationships: [];
      };
      player_favorites: {
        Row: {
          season: number
          user_id: string
          player_id: string
          created_at: string
        };
        Insert: {
          season: number
          user_id: string
          player_id: string
          created_at?: string
        };
        Update: {
          season?: number
          user_id?: string
          player_id?: string
          created_at?: string
        };
        Relationships: [];
      };
      competition_players: {
        Row: { competition_id: string; player_id: string; past_goals: number; past_games: number; past_assists: number; past_mvp: number }
        Insert: { competition_id: string; player_id: string; past_goals?: number; past_games?: number; past_assists?: number; past_mvp?: number }
        Update: { competition_id?: string; player_id?: string; past_goals?: number; past_games?: number; past_assists?: number; past_mvp?: number }
        Relationships: [
          { foreignKeyName: "competition_players_player_id_fkey"; columns: ["player_id"]; isOneToOne: false; referencedRelation: "players"; referencedColumns: ["id"] },
          { foreignKeyName: "competition_players_competition_id_fkey"; columns: ["competition_id"]; isOneToOne: false; referencedRelation: "competitions"; referencedColumns: ["id"] },
        ]
      }
      players: {
        Row: {
          past_goals: number
          past_games: number
          id: string
          team_id: string
          full_name: string
          nickname: string
          position: Database["public"]["Enums"]["player_position"] | null
          shirt_number: number | null
          photo_url: string | null
          active: boolean
          created_at: string
        };
        Insert: {
          past_goals?: number
          past_games?: number
          id?: string
          team_id: string
          full_name: string
          nickname: string
          position: Database["public"]["Enums"]["player_position"] | null
          shirt_number?: number | null
          photo_url?: string | null
          active?: boolean
          created_at?: string
        };
        Update: {
          past_goals?: number
          past_games?: number
          id?: string
          team_id?: string
          full_name?: string
          nickname?: string
          position?: Database["public"]["Enums"]["player_position"] | null
          shirt_number?: number | null
          photo_url?: string | null
          active?: boolean
          created_at?: string
        };
        Relationships: [
          { foreignKeyName: "players_team_id_fkey"; columns: ["team_id"]; isOneToOne: false; referencedRelation: "teams"; referencedColumns: ["id"] },
        ];
      };
      predictions: {
        Row: {
          match_id: string
          user_id: string
          home_goals: number
          away_goals: number
          points: number | null
          updated_at: string
        };
        Insert: {
          match_id: string
          user_id: string
          home_goals: number
          away_goals: number
          points?: number | null
          updated_at?: string
        };
        Update: {
          match_id?: string
          user_id?: string
          home_goals?: number
          away_goals?: number
          points?: number | null
          updated_at?: string
        };
        Relationships: [
          { foreignKeyName: "predictions_match_id_fkey"; columns: ["match_id"]; isOneToOne: false; referencedRelation: "matches"; referencedColumns: ["id"] },
          { foreignKeyName: "predictions_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
      };
      profiles: {
        Row: {
          id: string
          nickname: string | null
          role: Database["public"]["Enums"]["user_role"]
          created_at: string
        };
        Insert: {
          id: string
          nickname?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          created_at?: string
        };
        Update: {
          id?: string
          nickname?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          created_at?: string
        };
        Relationships: [
        ];
      };
      push_subscriptions: {
        Row: {
          id: string
          user_id: string
          endpoint: string
          p256dh: string
          auth: string
          created_at: string
        };
        Insert: {
          id?: string
          user_id?: string
          endpoint: string
          p256dh: string
          auth: string
          created_at?: string
        };
        Update: {
          id?: string
          user_id?: string
          endpoint?: string
          p256dh?: string
          auth?: string
          created_at?: string
        };
        Relationships: [
          { foreignKeyName: "push_subscriptions_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
      };
      standings: {
        Row: {
          competition_id: string
          team_id: string
          played: number
          wins: number
          draws: number
          losses: number
          goals_for: number
          goals_against: number
          goal_difference: number | null
          points: number
          performance: number
          updated_at: string
        };
        Insert: {
          competition_id: string
          team_id: string
          played?: number
          wins?: number
          draws?: number
          losses?: number
          goals_for?: number
          goals_against?: number
          goal_difference?: never
          points?: number
          performance?: number
          updated_at?: string
        };
        Update: {
          competition_id?: string
          team_id?: string
          played?: number
          wins?: number
          draws?: number
          losses?: number
          goals_for?: number
          goals_against?: number
          goal_difference?: never
          points?: number
          performance?: number
          updated_at?: string
        };
        Relationships: [
          { foreignKeyName: "standings_competition_id_fkey"; columns: ["competition_id"]; isOneToOne: false; referencedRelation: "competitions"; referencedColumns: ["id"] },
          { foreignKeyName: "standings_team_id_fkey"; columns: ["team_id"]; isOneToOne: false; referencedRelation: "teams"; referencedColumns: ["id"] },
        ];
      };
      teams: {
        Row: {
          coach_name: string | null
          past_wins: number
          past_draws: number
          past_losses: number
          id: string
          name: string
          short_name: string
          slug: string
          crest_url: string | null
          primary_color: string | null
          secondary_color: string | null
          is_own_club: boolean
          created_at: string
        };
        Insert: {
          coach_name?: string | null
          past_wins?: number
          past_draws?: number
          past_losses?: number
          id?: string
          name: string
          short_name: string
          slug: string
          crest_url?: string | null
          primary_color?: string | null
          secondary_color?: string | null
          is_own_club?: boolean
          created_at?: string
        };
        Update: {
          coach_name?: string | null
          past_wins?: number
          past_draws?: number
          past_losses?: number
          id?: string
          name?: string
          short_name?: string
          slug?: string
          crest_url?: string | null
          primary_color?: string | null
          secondary_color?: string | null
          is_own_club?: boolean
          created_at?: string
        };
        Relationships: [
        ];
      };
      venues: {
        Row: {
          id: string
          name: string
          address: string | null
          latitude: number | null
          longitude: number | null
          maps_url: string | null
          created_at: string
        };
        Insert: {
          id?: string
          name: string
          address?: string | null
          latitude?: number | null
          longitude?: number | null
          maps_url?: string | null
          created_at?: string
        };
        Update: {
          id?: string
          name?: string
          address?: string | null
          latitude?: number | null
          longitude?: number | null
          maps_url?: string | null
          created_at?: string
        };
        Relationships: [
        ];
      };
    };
    Views: {
      player_season_stats: {
        Row: {
          player_id: string | null
          team_id: string | null
          nickname: string | null
          photo_url: string | null
          shirt_number: number | null
          position: Database["public"]["Enums"]["player_position"] | null
          season: number | null
          matches_played: number | null
          goals: number | null
          assists: number | null
          yellow_cards: number | null
          red_cards: number | null
        };
        Relationships: [
        ];
      };
      standings_view: {
        Row: {
          competition_id: string | null
          team_id: string | null
          played: number | null
          wins: number | null
          draws: number | null
          losses: number | null
          goals_for: number | null
          goals_against: number | null
          goal_difference: number | null
          points: number | null
          performance: number | null
          updated_at: string | null
          team_name: string | null
          short_name: string | null
          crest_url: string | null
          is_own_club: boolean | null
          position: number | null
          group_name: string | null
          group_position: number | null
          total: number | null
          format: string | null
          zone: string | null
        };
        Relationships: [
        ];
      };
    };
    Functions: {
      admin_list_staff: { Args: Record<never, never>; Returns: { user_id: string; email: string; role: Database["public"]["Enums"]["user_role"] }[] };
      admin_set_role: { Args: { p_email: string; p_role: Database["public"]["Enums"]["user_role"] }; Returns: undefined };
      has_role: { Args: { roles: Database["public"]["Enums"]["user_role"][] }; Returns: boolean };
      register_stat: { Args: { p_match: string; p_team: string; p_stat: string; p_delta?: number }; Returns: undefined };
      submit_prediction: { Args: { p_match: string; p_home: number; p_away: number }; Returns: undefined };
      submit_rating: { Args: { p_match: string; p_player: string; p_score: number }; Returns: undefined };
      get_match_ratings: { Args: { p_match: string }; Returns: { player_id: string; average: number; votes: number; is_best: boolean }[] };
      vote_best_player: { Args: { p_match: string; p_player: string }; Returns: undefined };
      get_best_player_votes: { Args: { p_match: string }; Returns: { player_id: string; votes: number }[] };
      toggle_favorite: { Args: { p_player: string }; Returns: boolean };
      get_favorite_partial: { Args: Record<PropertyKey, never>; Returns: { player_id: string; fans: number }[] };
      close_fan_season: { Args: Record<PropertyKey, never>; Returns: number };
      get_favorite_results: { Args: Record<PropertyKey, never>; Returns: { season: number; player_id: string; fans: number }[] };
      pom_window: { Args: { p_month: string }; Returns: { opens: string; closes: string }[] };
      get_pom_candidates: { Args: { p_month: string }; Returns: { player_id: string; games: number; goals: number }[] };
      vote_player_of_month: { Args: { p_month: string; p_player: string }; Returns: undefined };
      get_pom_votes: { Args: { p_month: string }; Returns: { player_id: string; votes: number }[] };
      get_pom_winners: { Args: Record<PropertyKey, never>; Returns: { month: string; player_id: string; votes: number }[] };
      queue_pom_notice: { Args: Record<PropertyKey, never>; Returns: number };
      get_craque_awards: { Args: Record<PropertyKey, never>; Returns: { competition_id: string; player_id: string; awards: number }[] };
      get_exact_ranking: { Args: { p_limit?: number }; Returns: { user_id: string; nickname: string; exact_hits: number; guesses: number }[] };
      get_fan_ranking: { Args: { p_limit?: number }; Returns: { user_id: string; nickname: string; total_points: number; exact_hits: number; guesses: number }[] };
      get_head_to_head: {
        Args: { p_team_a: string; p_team_b: string; p_limit?: number };
        Returns: Database["public"]["Tables"]["matches"]["Row"][];
      };
    };
    Enums: {
      absence_reason: "lesao" | "suspensao" | "outro";
      event_type: "gol" | "gol_penalti" | "gol_contra" | "penalti_perdido" | "cartao_amarelo" | "segundo_amarelo" | "cartao_vermelho" | "substituicao" | "lance_importante" | "disputa_penalti_gol" | "disputa_penalti_erro";
      lineup_role: "titular" | "reserva";
      match_status: "pre_jogo" | "primeiro_tempo" | "intervalo" | "segundo_tempo" | "acrescimos" | "penaltis" | "encerrado" | "adiado";
      news_category: "pre_jogo" | "pos_jogo" | "reforcos" | "base_peneira" | "comunicado_oficial";
      player_position: "goleiro" | "zagueiro" | "lateral" | "volante" | "meia" | "atacante";
      user_role: "torcedor" | "redator" | "mesario" | "admin";
    };
    CompositeTypes: Record<never, never>;
  };
};

type PublicSchema = Database["public"];
export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type Views<T extends keyof PublicSchema["Views"]> = PublicSchema["Views"][T]["Row"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];
