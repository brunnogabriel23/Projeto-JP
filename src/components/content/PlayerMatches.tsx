import Link from "next/link";
import { Crest } from "@/components/ui/Crest";
import type { MatchSummary } from "@/lib/data/matches";
import { formatShortDate } from "@/lib/utils/dates";

export type PlayerEvent = { match_id: string; type: string; player_id: string | null; assist_player_id: string | null };

/** Partidas em que o atleta jogou, da mais recente para a mais antiga, com o que ele fez em cada uma. */
export function PlayerMatches({ matches, events, playerId, teamId }: { matches: MatchSummary[]; events: PlayerEvent[]; playerId: string; teamId: string }) {
  return (
    <ul className="divide-y divide-line">
      {matches.map((m) => {
        const home = m.home_team_id === teamId;
        const rival = home ? m.away : m.home;
        const mine = home ? m.home_score : m.away_score;
        const theirs = home ? m.away_score : m.home_score;
        const result = mine > theirs ? { letter: "V", cls: "bg-green-600 text-white" } : mine < theirs ? { letter: "D", cls: "bg-red-600 text-white" } : { letter: "E", cls: "bg-neutral-500 text-white" };
        const mineEvents = events.filter((e) => e.match_id === m.id);
        const count = (test: (e: PlayerEvent) => boolean) => mineEvents.filter(test).length;
        const goals = count((e) => e.player_id === playerId && (e.type === "gol" || e.type === "gol_penalti"));
        const assists = count((e) => e.assist_player_id === playerId && e.type === "gol");
        const yellow = count((e) => e.player_id === playerId && (e.type === "cartao_amarelo" || e.type === "segundo_amarelo"));
        const red = count((e) => e.player_id === playerId && (e.type === "cartao_vermelho" || e.type === "segundo_amarelo"));
        const marks = [
          goals ? `${goals} ${goals > 1 ? "gols" : "gol"}` : "",
          assists ? `${assists} assist.` : "",
          yellow ? "Amarelo" : "",
          red ? "Vermelho" : "",
        ].filter(Boolean);
        return (
          <li key={m.id}>
            <Link href={`/jogos/${m.id}`} className="flex min-h-14 items-center gap-3 py-2">
              <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-black ${result.cls}`} aria-label={result.letter === "V" ? "Vitória" : result.letter === "D" ? "Derrota" : "Empate"}>{result.letter}</span>
              <Crest team={rival} size={32} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{rival.name}</span>
                <span className="block truncate text-xs text-muted">{formatShortDate(m.kickoff_at)}{m.competition ? ` · ${m.competition.name}` : ""}</span>
                {marks.length > 0 && <span className="mt-0.5 flex flex-wrap gap-1 text-[11px] font-black">{marks.map((t) => <span key={t} className="rounded-full bg-surface-2 px-2 py-0.5">{t}</span>)}</span>}
              </span>
              <span className="text-lg font-black">{mine} - {theirs}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
