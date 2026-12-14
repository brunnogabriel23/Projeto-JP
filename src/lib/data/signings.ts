import { createClient } from "@/lib/supabase/server";

export type Signing = {
  id: string;
  player_name: string;
  position: string | null;
  photo_url: string | null;
  note: string | null;
  signed_at: string;
  competition: { name: string; logo_url: string | null } | null;
};

/** Contratações dos últimos 7 dias, da mais nova para a mais antiga. */
export async function listSignings(): Promise<Signing[]> {
  const since = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
  const { data, error } = await (await createClient())
    .from("signings")
    .select("id, player_name, position, photo_url, note, signed_at, competition:competitions(name, logo_url)")
    .eq("published", true)
    .gte("signed_at", since)
    .order("signed_at", { ascending: false })
    .limit(20);
  // se a tabela ainda não existir (SQL 20 não rodado), a faixa simplesmente não aparece
  if (error) return [];
  return (data ?? []) as unknown as Signing[];
}
