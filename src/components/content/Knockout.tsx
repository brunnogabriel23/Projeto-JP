import Link from "next/link";
import { Crest } from "@/components/ui/Crest";
import type { MatchSummary } from "@/lib/data/matches";

/** Jogos de mata-mata (os que não contam para a tabela), separados por fase. */
export function Knockout({ matches }: { matches: MatchSummary[] }) {
  const sorted = [...matches].sort((a, b) => a.kickoff_at.localeCompare(b.kickoff_at));
  const stages = [...new Set(sorted.map((m) => m.stage ?? "Mata-mata"))];
  return (
    <div className="space-y-4">
      {stages.map((stage) => (
        <section key={stage} className="overflow-hidden rounded-2xl border border-line bg-surface">
          <h2 className="bg-surface-2 px-3 py-2 text-sm font-black uppercase">{stage}</h2>
          {sorted.filter((m) => (m.stage ?? "Mata-mata") === stage).map((m) => {
            const played = m.status !== "pre_jogo" && m.status !== "adiado";
            const pens = m.home_penalties != null && m.away_penalties != null;
            const side = (team: MatchSummary["home"], won: boolean) => (
              <span className={`flex min-w-0 items-center gap-2 ${won ? "font-black" : "font-semibold"} ${team.is_own_club ? "text-accent" : ""}`}>
                <Crest team={team} size={28} />
                <span className="truncate">{team.name}</span>
              </span>
            );
            const homeWon = m.status === "encerrado" && (m.home_score > m.away_score || (m.home_score === m.away_score && pens && m.home_penalties! > m.away_penalties!));
            const awayWon = m.status === "encerrado" && (m.away_score > m.home_score || (m.home_score === m.away_score && pens && m.away_penalties! > m.home_penalties!));
            return (
              <Link key={m.id} href={`/jogos/${m.id}`} className="grid grid-cols-[1fr_auto] items-center gap-3 border-t border-line px-3 py-2">
                <span className="grid min-w-0 gap-2">
                  {side(m.home, homeWon)}
                  {side(m.away, awayWon)}
                </span>
                <span className="grid gap-2 text-right font-black tabular-nums">
                  {played ? (
                    <>
                      <span>{m.home_score}{pens && <span className="text-xs text-muted"> ({m.home_penalties})</span>}</span>
                      <span>{m.away_score}{pens && <span className="text-xs text-muted"> ({m.away_penalties})</span>}</span>
                    </>
                  ) : (
                    <span className="row-span-2 text-sm text-muted">{new Date(m.kickoff_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" })}</span>
                  )}
                </span>
              </Link>
            );
          })}
        </section>
      ))}
    </div>
  );
}
