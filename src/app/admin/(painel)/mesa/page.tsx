import Link from "next/link";
import { EmptyState, PageTitle } from "@/components/ui";
import { getClubMatches, getOwnTeam } from "@/lib/data/matches";
import { requireRole } from "@/lib/data/staff";
import { createClient } from "@/lib/supabase/server";
import { isLive, statusLabel } from "@/lib/utils/clock";
import { formatKickoff } from "@/lib/utils/dates";

export default async function MesaPage() {
  await requireRole("admin", "mesario");
  const db = await createClient();
  const team = await getOwnTeam(db);
  const matches = team ? await getClubMatches(db, team.id) : [];
  const rank = (m: (typeof matches)[number]) => (isLive(m.status) ? 0 : m.status === "pre_jogo" ? 1 : 2);
  const sorted = [...matches].sort((a, b) => rank(a) - rank(b) || (rank(a) === 1 ? a.kickoff_at.localeCompare(b.kickoff_at) : b.kickoff_at.localeCompare(a.kickoff_at)));

  return (
    <>
      <PageTitle>Escolha o jogo</PageTitle>
      {!sorted.length && <EmptyState title="Nenhum jogo" text="Cadastre uma partida em Cadastros." />}
      <ul className="space-y-3">
        {sorted.map((m) => (
          <li key={m.id}>
            <Link href={`/admin/mesa/${m.id}`} className="block rounded-2xl border border-line bg-surface p-4">
              <p className={`text-xs font-black uppercase ${isLive(m.status) ? "text-live" : "text-accent"}`}>{statusLabel[m.status]} · {formatKickoff(m.kickoff_at)}</p>
              <p className="text-lg font-black">{m.home.name} {m.status === "pre_jogo" ? "×" : `${m.home_score}-${m.away_score}`} {m.away.name}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
