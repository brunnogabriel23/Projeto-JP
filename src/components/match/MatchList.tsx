"use client";

import { ChevronDown, Trophy } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { EmptyState } from "@/components/ui";
import { Crest } from "@/components/ui/Crest";
import type { MatchSummary } from "@/lib/data/matches";
import { isLive, statusLabel } from "@/lib/utils/clock";
import { formatShortDate, formatTime } from "@/lib/utils/dates";

const badge = { V: ["bg-win", "Vitória"], E: ["bg-neutral-400", "Empate"], D: ["bg-live", "Derrota"] };
const competitionName = (m: MatchSummary) => m.competition?.name ?? "Amistoso";

/** Todos os jogos em ordem de data, cada um com o seu campeonato. Abre no próximo jogo. */
export function MatchList({ matches, teamId }: { matches: MatchSummary[]; teamId: string }) {
  const [filter, setFilter] = useState("");
  const current = useRef<HTMLLIElement>(null);
  const names = [...new Set(matches.map(competitionName))].sort((a, b) => a.localeCompare(b));
  const list = matches
    .filter((m) => !filter || competitionName(m) === filter)
    .sort((a, b) => a.kickoff_at.localeCompare(b.kickoff_at));
  const anchor = list.find((m) => m.status !== "encerrado" && m.status !== "adiado") ?? list.at(-1);

  const goToToday = useCallback(() => current.current?.scrollIntoView({ block: "center" }), []);
  useEffect(() => {
    goToToday();
  }, [goToToday, filter]);

  if (!matches.length) return <EmptyState title="Nenhum jogo ainda" text="Assim que sair a tabela, os jogos aparecem aqui." />;

  return (
    <>
      <label className="relative block w-fit">
        <span className="sr-only">Competição</span>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="min-h-12 appearance-none rounded-xl border border-line bg-surface pl-4 pr-11 font-bold">
          <option value="">Todas as competições</option>
          {names.map((n) => <option key={n}>{n}</option>)}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-3.5 size-5" />
      </label>

      <ul className="space-y-3">
        {list.map((m) => {
          const started = m.status !== "pre_jogo" && m.status !== "adiado";
          const finished = m.status === "encerrado";
          const atHome = m.home_team_id === teamId;
          const ours = atHome ? m.home_score : m.away_score;
          const theirs = atHome ? m.away_score : m.home_score;
          const result = badge[ours > theirs ? "V" : ours < theirs ? "D" : "E"];
          const logo = m.competition?.logo_url;
          const rows = [
            { team: m.home, score: m.home_score, other: m.away_score, penalties: m.home_penalties },
            { team: m.away, score: m.away_score, other: m.home_score, penalties: m.away_penalties },
          ];
          return (
            <li key={m.id} ref={m.id === anchor?.id ? current : undefined}>
              <Link href={`/jogos/${m.id}`} className="block rounded-2xl border border-line bg-surface p-3">
                <div className="mb-3 flex items-center gap-3">
                  <span className="flex w-16 shrink-0 justify-center">
                    {logo ? (
                      // eslint-disable-next-line @next/next/no-img-element -- a URL vem do cadastro
                      <img src={logo} alt="" className="size-10 object-contain" />
                    ) : (
                      <Trophy aria-hidden className="size-9 text-accent" />
                    )}
                  </span>
                  <p className="font-bold leading-tight">
                    {competitionName(m)}
                    <span className="block text-sm font-normal text-muted">
                      {m.stage ?? (m.round ? `Rodada ${m.round}` : (m.venue?.name ?? "Planaltina-DF"))}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="w-16 shrink-0 text-center text-xs text-muted">
                    {formatShortDate(m.kickoff_at)}
                    <span className={`block ${isLive(m.status) ? "font-black text-live" : ""}`}>
                      {finished ? "Fim" : m.status === "pre_jogo" ? formatTime(m.kickoff_at) : statusLabel[m.status]}
                    </span>
                  </p>
                  <div className="min-w-0 flex-1">
                    {rows.map(({ team, score, other, penalties }) => {
                      const lost = finished && score < other;
                      return (
                        <p key={team.id} className={`flex items-center gap-2 py-0.5 ${lost ? "text-muted" : "font-bold"}`}>
                          <Crest team={team} size={24} />
                          <span className="flex-1 truncate">{team.name}</span>
                          {started && (
                            <span className="tabular-nums">
                              {score}
                              {penalties !== null && <span className="ml-1 text-xs">({penalties})</span>}
                            </span>
                          )}
                        </p>
                      );
                    })}
                  </div>
                  <span className="w-9 shrink-0">
                    {finished && (
                      <span aria-label={result[1]} className={`flex size-9 items-center justify-center rounded-full font-black text-black ${result[0]}`}>
                        {result[1][0]}
                      </span>
                    )}
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      <button type="button" onClick={goToToday} className="fixed bottom-20 left-1/2 z-10 min-h-11 -translate-x-1/2 rounded-full border-2 border-primary bg-bg px-6 font-black text-accent">
        HOJE
      </button>
    </>
  );
}
