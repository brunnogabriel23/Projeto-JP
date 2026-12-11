import { Card, EmptyState } from "@/components/ui";
import type { MatchData } from "@/lib/data/matches";

const rows = [
  ["possession", "Posse de bola (%)"],
  ["shots", "Finalizações"],
  ["shots_on_target", "Chutes no gol"],
  ["corners", "Escanteios"],
  ["fouls", "Faltas"],
  ["offsides", "Impedimentos"],
] as const;

export function Stats({ data }: { data: MatchData }) {
  const { match, stats, momentum } = data;
  const home = stats.find((s) => s.team_id === match.home_team_id);
  const away = stats.find((s) => s.team_id === match.away_team_id);
  if (!home && !away && !momentum.length) return <EmptyState title="Sem estatísticas ainda" text="Elas aparecem durante o jogo." />;

  const color = (own: boolean) => (own ? "bg-primary" : "bg-white");
  const homeColor = color(match.home.is_own_club);
  const awayColor = color(match.away.is_own_club);
  const peak = Math.max(1, ...momentum.flatMap((m) => [m.home_pressure, m.away_pressure]));

  return (
    <>
      {momentum.length > 0 && (
        <Card>
          <h3 className="font-black">Momento do jogo</h3>
          <p className="mb-3 text-xs text-muted">Em cima: {match.home.name}. Embaixo: {match.away.name}.</p>
          <ol className="flex gap-0.5">
            {momentum.map((m, i) => (
              <li
                key={`${m.half}-${m.bucket_start}`}
                className={`flex flex-1 flex-col ${i > 0 && momentum[i - 1].half !== m.half ? "ml-2" : ""}`}
                aria-label={`${m.half}º tempo, minuto ${m.bucket_start}: ${m.home_pressure} a ${m.away_pressure}`}
              >
                <div className="flex h-14 items-end border-b border-muted">
                  <div className={`w-full rounded-t-sm ${homeColor}`} style={{ height: `${(m.home_pressure / peak) * 100}%` }} />
                </div>
                <div className="h-14">
                  <div className={`w-full rounded-b-sm ${awayColor}`} style={{ height: `${(m.away_pressure / peak) * 100}%` }} />
                </div>
              </li>
            ))}
          </ol>
        </Card>
      )}
      <Card className="space-y-4">
        {rows.map(([key, label]) => {
          const h = home?.[key] ?? (key === "possession" ? 50 : 0);
          const a = away?.[key] ?? (key === "possession" ? 50 : 0);
          const total = h + a || 1;
          return (
            <div key={key}>
              <div className="flex justify-between text-sm"><strong>{h}</strong><span className="text-muted">{label}</span><strong>{a}</strong></div>
              <div className="mt-1 grid grid-cols-2 gap-1" aria-hidden>
                <div className="flex h-2 justify-end rounded-full bg-surface-2"><div className={`rounded-full ${homeColor}`} style={{ width: `${(h / total) * 100}%` }} /></div>
                <div className="h-2 rounded-full bg-surface-2"><div className={`h-full rounded-full ${awayColor}`} style={{ width: `${(a / total) * 100}%` }} /></div>
              </div>
            </div>
          );
        })}
      </Card>
    </>
  );
}
