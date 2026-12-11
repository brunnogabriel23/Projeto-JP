import { connection } from "next/server";
import { ExactRanking } from "@/components/fan/ExactRanking";
import { Card, EmptyState, PageTitle } from "@/components/ui";
import { NotConfigured } from "@/components/ui/NotConfigured";
import { Tabs } from "@/components/ui/Tabs";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Bolão" };

export default async function BolaoPage() {
  await connection();
  if (!isSupabaseConfigured) return <NotConfigured />;
  const db = await createClient();
  const [{ data, error }, exact] = await Promise.all([db.rpc("get_fan_ranking", { p_limit: 50 }), db.rpc("get_exact_ranking", { p_limit: 50 })]);
  if (error || exact.error) throw error ?? exact.error;

  return (
    <>
      <PageTitle>Ranking do bolão</PageTitle>
      <Tabs tabs={[
        { id: "placares", label: "Placares exatos", content: <ExactRanking rows={exact.data ?? []} /> },
        { id: "pontos", label: "Pontos", content: (
          <>
                  <p className="text-sm text-muted">Placar exato vale 10 pontos. Acertar quem venceu (ou o empate) vale 5.</p>
                  {data?.length ? (
                    <Card className="p-0">
                      <ol className="divide-y divide-line">
                        {data.map((r, i) => (
                          <li key={r.user_id} className="flex items-center gap-3 p-3">
                            <span className="w-8 font-black text-accent">{i + 1}º</span>
                            <span className="flex-1 font-bold">{r.nickname}</span>
                            <span className="text-sm text-muted">{r.exact_hits} cravadas</span>
                            <strong className="w-12 text-right">{r.total_points}</strong>
                          </li>
                        ))}
                      </ol>
                    </Card>
                  ) : (
                    <EmptyState title="Ninguém pontuou ainda" text="Dê seu palpite na página do próximo jogo." />
                  )}
          </>
        ) },
      ]} />
    </>
  );
}
