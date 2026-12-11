import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import { supabaseKey, supabaseUrl } from "./env";

/** Para componentes "use client" (tempo real, votação, painel). */
export function createClient() {
  return createBrowserClient<Database>(supabaseUrl, supabaseKey);
}
