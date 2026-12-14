import { Card, EmptyState } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import type { MatchData } from "@/lib/data/matches";
import { formations } from "@/lib/utils/formations";
import { MarksLegend, PlayerMarks } from "./MatchIcons";

const reason = { lesao: "Lesão", suspensao: "Suspensão", outro: "Fora" } as const;

/** Nosso time primeiro; o adversário aparece quando a escalação dele estiver cadastrada. */
export function Lineups({ data }: { data: MatchData }) {
  const { match, lineups } = data;
  const [club, rival] = match.away.is_own_club ? [match.away, match.home] : [match.home, match.away];
  if (!lineups.some((l) => l.team_id === rival.id)) return <TeamLineup data={data} club={club} />;

  return (
    <Tabs
      tabs={[club, rival].map((team) => ({ id: team.id, label: team.name, content: <TeamLineup data={data} club={team} /> }))}
    />
  );
}

function TeamLineup({ data, club }: { data: MatchData; club: MatchData["match"]["home"] }) {
  const { match, lineups, players, events, absences } = data;
  const formation = (club.id === match.home_team_id ? match.home_formation : match.away_formation) ?? "4-3-3";
  const mine = lineups.filter((l) => l.team_id === club.id);
  const player = (id: string) => players.find((p) => p.id === id);
  const starters = mine.filter((l) => l.role === "titular").sort((a, b) => (a.formation_slot ?? 99) - (b.formation_slot ?? 99));
  const bench = mine.filter((l) => l.role === "reserva");
  const out = absences.filter((a) => a.player.team_id === club.id);

  if (!mine.length) return <EmptyState title="Escalação ainda não saiu" text="Ela aparece aqui assim que for confirmada." />;

  // jogo antigo: sabemos quem jogou, não as posições
  if (match.status === "encerrado" && starters.every((l) => l.formation_slot === null && l.pos_x === null)) {
    return (
      <Card>
        <h3 className="font-black">{club.name}: quem jogou</h3>
        <ul className="mt-2 divide-y divide-line">
          {mine.map((l) => <li key={l.player_id} className="flex items-center gap-2 py-2">{player(l.player_id)?.nickname}<PlayerMarks playerId={l.player_id} events={events} /></li>)}
        </ul>
      </Card>
    );
  }

  return (
    <>
      <p className="text-center font-bold">{club.name} · {formation}</p>
      <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border-2 border-white/60 bg-green-800">
        <div aria-hidden className="absolute inset-x-0 top-1/2 border-t-2 border-white/50" />
        <div aria-hidden className="absolute left-1/2 top-1/2 size-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/50" />
        <div aria-hidden className="absolute left-1/4 top-0 h-[14%] w-1/2 border-2 border-t-0 border-white/50" />
        <div aria-hidden className="absolute bottom-0 left-1/4 h-[14%] w-1/2 border-2 border-b-0 border-white/50" />
        <ul>
          {starters.map((l, i) => {
            const p = player(l.player_id);
            const [fx, fy] = formations[formation]?.[(l.formation_slot ?? i + 1) - 1] ?? [50, 50];
            const x = l.pos_x ?? fx;
            const y = l.pos_y ?? fy;
            const left = events.some((e) => e.type === "substituicao" && e.player_out_id === l.player_id);
            return (
              <li key={l.player_id} className="absolute flex w-20 -translate-x-1/2 translate-y-1/2 flex-col items-center" style={{ left: `${x}%`, bottom: `${y}%` }}>
                <span className="relative">
                  {p?.photo_url ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.photo_url} alt={p.nickname} loading="lazy" className={`size-11 rounded-full border-2 bg-neutral-800 object-cover ${club.is_own_club ? "border-primary" : "border-white"}`} />
                      {p.shirt_number != null && (
                        <span className="absolute -bottom-1 -left-1.5 flex min-w-5 items-center justify-center rounded-full border border-black bg-black px-1 text-[11px] font-black leading-5 text-white">{p.shirt_number}</span>
                      )}
                    </>
                  ) : (
                    <span className={`flex size-10 items-center justify-center rounded-full border-2 border-black text-base font-black text-black ${club.is_own_club ? "bg-primary" : "bg-white"}`}>{p?.shirt_number}</span>
                  )}
                  <PlayerMarks playerId={l.player_id} events={events} className="absolute -top-2 left-[72%] z-10 w-16 flex-wrap" />
                </span>
                <span className="mt-0.5 max-w-full truncate rounded bg-black/80 px-1 text-xs font-bold">
                  {p?.nickname}{l.is_captain ? " (C)" : ""}{left ? " ↓" : ""}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <MarksLegend />
      {club.is_own_club && match.coach_name && <Card><p><span className="text-muted">Técnico:</span> <strong>{match.coach_name}</strong></p></Card>}
      {bench.length > 0 && (
        <Card>
          <h3 className="mb-2 font-black">Reservas</h3>
          <ul className="grid grid-cols-2 gap-2 text-sm">
            {bench.map((l) => {
              const p = player(l.player_id);
              const entered = events.some((e) => e.type === "substituicao" && e.player_in_id === l.player_id);
              return <li key={l.player_id}><span className="flex items-center gap-1.5"><strong className="text-accent">{p?.shirt_number}</strong> {p?.nickname}{entered && <span className="text-win">↑</span>}<PlayerMarks playerId={l.player_id} events={events} /></span></li>;
            })}
          </ul>
        </Card>
      )}
      {out.length > 0 && (
        <Card>
          <h3 className="mb-2 font-black">Desfalques</h3>
          <ul className="space-y-1 text-sm">
            {out.map((a) => <li key={a.id}>{player(a.player_id)?.nickname} <span className="text-muted">· {reason[a.reason]}</span></li>)}
          </ul>
        </Card>
      )}
    </>
  );
}
