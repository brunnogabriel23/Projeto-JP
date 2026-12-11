"use client";

import { Crest } from "@/components/ui/Crest";
import { useNow } from "@/hooks/useNow";
import { type MatchData, sortEvents } from "@/lib/data/matches";
import { currentMinute, isLive, minuteText, statusLabel } from "@/lib/utils/clock";
import { formatKickoff } from "@/lib/utils/dates";

export function Scoreboard({ data, connected }: { data: MatchData; connected: boolean }) {
  const { match, events, players } = data;
  const now = useNow();
  const clock = now ? currentMinute(match, match.competition?.half_minutes ?? 45, now) : null;
  const live = isLive(match.status);
  const added = match.status === "primeiro_tempo" ? match.first_half_stoppage : match.second_half_stoppage;

  const scorers = (teamId: string) =>
    sortEvents(events)
      .filter((e) =>
        ["gol", "gol_penalti"].includes(e.type) ? e.team_id === teamId : e.type === "gol_contra" && e.team_id !== teamId,
      )
      .map((e) => {
        const name = players.find((p) => p.id === e.player_id)?.nickname ?? e.player_label ?? "Gol";
        const tag = e.type === "gol_contra" ? " (contra)" : e.type === "gol_penalti" ? " (pên.)" : "";
        return { id: e.id, text: `${name}${tag} ${minuteText(e.minute, e.stoppage_minute)}` };
      });

  return (
    <section className="rounded-2xl border border-line bg-surface p-4 text-center">
      <p aria-live="polite" className={`text-sm font-black uppercase ${live ? "text-live" : "text-accent"}`}>
        {live && "● "}
        {statusLabel[match.status]}
        {clock && ` · ${minuteText(clock.minute, clock.stoppage)}`}
        {live && clock && added > 0 && <span className="text-muted"> (+{added})</span>}
      </p>
      <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-start gap-2">
        {[match.home, null, match.away].map((team) =>
          team ? (
            <div key={team.id} className="flex flex-col items-center gap-2">
              <Crest team={team} size={72} />
              <h2 className="font-bold leading-tight">{team.name}</h2>
              <ul className="text-xs text-muted">
                {scorers(team.id).map((s) => <li key={s.id}>{s.text}</li>)}
              </ul>
            </div>
          ) : (
            <div key="score" className="mt-3">
              <p className="text-5xl font-black tabular-nums">
                {match.status === "pre_jogo" || match.status === "adiado" ? "×" : `${match.home_score}-${match.away_score}`}
              </p>
              {match.home_penalties !== null && (
                <p className="text-sm text-muted">pên. {match.home_penalties}-{match.away_penalties}</p>
              )}
            </div>
          ),
        )}
      </div>
      <p className="mt-3 text-sm text-muted">
        {formatKickoff(match.kickoff_at)}
        {match.venue ? ` · ${match.venue.name}` : ""}
      </p>
      {live && !connected && <p className="mt-2 text-sm font-bold text-accent">Reconectando…</p>}
    </section>
  );
}
