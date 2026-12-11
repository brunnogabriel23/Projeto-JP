import type { Views } from "@/types/database";

export function StandingsTable({ rows }: { rows: Views<"standings_view">[] }) {
  const head = ["J", "V", "E", "D", "GP", "GC", "SG", "%"];
  const zone = { classificacao: "border-l-win", rebaixamento: "border-l-live" } as Record<string, string>;
  return (
    <>
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="text-xs text-muted">
              <th className="sticky left-0 bg-surface p-2 text-left">Time</th>
              <th className="p-2 text-fg">P</th>
              {head.map((h) => <th key={h} className="p-2">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.team_id} className="border-t border-line text-center">
                <th scope="row" className={`sticky left-0 border-l-4 bg-surface p-2 text-left ${zone[r.zone ?? ""] ?? "border-l-transparent"}`}>
                  <span className="mr-2 inline-block w-5 text-muted">{r.position}</span>
                  <span className={r.is_own_club ? "font-black text-accent" : "font-semibold"}>
                    <span className="max-[480px]:hidden">{r.team_name}</span>
                    <span className="min-[481px]:hidden">{r.short_name}</span>
                  </span>
                </th>
                <td className="p-2 font-black">{r.points}</td>
                {[r.played, r.wins, r.draws, r.losses, r.goals_for, r.goals_against, r.goal_difference, r.performance].map((v, i) => <td key={i} className="p-2">{v}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 flex gap-4 text-xs text-muted">
        <span><span className="mr-1 inline-block size-2 bg-win" />Classificação</span>
        <span><span className="mr-1 inline-block size-2 bg-live" />Rebaixamento</span>
      </p>
    </>
  );
}
