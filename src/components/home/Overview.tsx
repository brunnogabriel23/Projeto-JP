import { ChevronRight, Trophy } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui";
import { Crest } from "@/components/ui/Crest";
import type { MatchSummary, Tournament } from "@/lib/data/matches";
import { countdownLabel, formatKickoff } from "@/lib/utils/dates";

export function NextMatch({ match }: { match: MatchSummary }) {
  const side = (team: MatchSummary["home"]) => (
    <div className="flex flex-col items-center gap-2">
      <Crest team={team} size={64} />
      <span className="text-sm font-bold leading-tight">{team.name}</span>
    </div>
  );
  return (
    <Link href={`/jogos/${match.id}`} className="block rounded-2xl border border-line bg-surface p-4 text-center">
      <p className="flex items-center justify-between gap-2 text-left text-sm">
        <span>
          {match.competition?.name ?? "Amistoso"}
          {match.stage ? `, ${match.stage}` : match.round ? `, Rodada ${match.round}` : ""}
        </span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-accent" />
      </p>
      <div className="mt-4 grid grid-cols-[1fr_1.3fr_1fr] items-start gap-2">
        {side(match.home)}
        <div className="pt-3">
          <p className="text-2xl font-black">{countdownLabel(match.kickoff_at)}</p>
          <p className="text-sm text-muted">{formatKickoff(match.kickoff_at)}</p>
        </div>
        {side(match.away)}
      </div>
    </Link>
  );
}

const tone = { V: ["bg-win text-black", "Vitória"], E: ["bg-neutral-400 text-black", "Empate"], D: ["bg-live text-black", "Derrota"] };

/** Últimos 5 jogos, do mais antigo para o mais recente. Os gols do clube vêm primeiro. */
export function RecentForm({ results, teamId }: { results: MatchSummary[]; teamId: string }) {
  const last = results.slice(0, 5).reverse();
  return (
    <Card>
      <h2 className="mb-3 text-center text-lg font-black">Forma recente</h2>
      {last.length ? (
        <ul className="grid grid-cols-5 gap-2">
          {last.map((m, i) => {
            const atHome = m.home_team_id === teamId;
            const ours = atHome ? m.home_score : m.away_score;
            const theirs = atHome ? m.away_score : m.home_score;
            const [style, word] = tone[ours > theirs ? "V" : ours < theirs ? "D" : "E"];
            const rival = atHome ? m.away : m.home;
            return (
              <li key={m.id}>
                <Link href={`/jogos/${m.id}`} aria-label={`${word}: ${ours} a ${theirs} contra ${rival.name}`} className="flex flex-col items-center gap-2">
                  <span className={`w-full rounded-lg py-1 text-center text-sm font-black tabular-nums ${style}`}>{ours} - {theirs}</span>
                  <Crest team={rival} size={36} />
                  {i === last.length - 1 && <span aria-hidden className="size-2 rounded-full bg-muted" />}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-center text-sm text-muted">Os resultados aparecem aqui depois do primeiro jogo.</p>
      )}
    </Card>
  );
}

export function Tournaments({ list }: { list: Tournament[] }) {
  if (!list.length) return null;
  return (
    <Card>
      <h2 className="mb-3 text-lg font-black">Torneios</h2>
      <ul className="space-y-2">
        {list.map((t) => (
          <li key={t.name} className={`flex items-center gap-3 rounded-xl p-3 ${t.champion ? "border-2 border-amber-400 shadow-[0_0_14px_rgb(251_191_36/0.35)]" : "border-2 border-transparent"}`}>
            {t.logo ? (
              // eslint-disable-next-line @next/next/no-img-element -- a URL vem do cadastro
              <img src={t.logo} alt="" className="size-10 shrink-0 object-contain" />
            ) : (
              <Trophy aria-hidden className={`size-10 shrink-0 p-1.5 ${t.champion ? "text-amber-400" : "text-muted"}`} />
            )}
            <span className="font-bold">
              {t.name}
              {t.champion && <span className="block text-xs font-black uppercase text-amber-400">Atual campeão</span>}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Todos os jogos: os cadastrados mais o total anterior ao app. Aproveitamento = pontos ganhos ÷ pontos disputados. */
export function Performance({ results, teamId, past }: { results: MatchSummary[]; teamId: string; past: { wins: number; draws: number; losses: number } }) {
  let { wins, draws, losses } = past;
  for (const m of results) {
    const diff = (m.home_score - m.away_score) * (m.home_team_id === teamId ? 1 : -1);
    if (diff > 0) wins++;
    else if (diff < 0) losses++;
    else draws++;
  }
  const games = wins + draws + losses;
  if (!games) return null;
  const parts = [
    ["bg-win", wins, "V"],
    ["bg-neutral-400", draws, "E"],
    ["bg-live", losses, "D"],
  ] as const;

  return (
    <Card>
      <h2 className="mb-3 text-lg font-black uppercase">Desempenho geral</h2>
      <div aria-hidden className="flex h-6 overflow-hidden rounded-full">
        {parts.map(([color, value, letter]) => <span key={letter} className={color} style={{ flex: value }} />)}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <ul className="flex gap-4">
          {parts.map(([color, value, letter]) => (
            <li key={letter} className="flex items-center gap-1.5">
              <span aria-hidden className={`size-3 rounded-full ${color}`} />
              {value}{letter}
            </li>
          ))}
        </ul>
        <p className="font-black">{Math.round(((wins * 3 + draws) * 100) / (games * 3))}% aproveitamento</p>
      </div>
    </Card>
  );
}
