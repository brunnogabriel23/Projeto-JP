import type { Views } from "@/types/database";

type Row = Views<"standings_view">;

function Table({ rows, title, byGroup }: { rows: Row[]; title?: string; byGroup?: boolean }) {
  const head = ["J", "V", "E", "D", "GP", "GC", "SG", "%"];
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
      {title && <h2 className="bg-surface-2 px-3 py-2 text-sm font-black uppercase">{title}</h2>}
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
              {/* na tabela geral da Copa a faixa verde continua marcando quem passou no grupo */}
              <th scope="row" className={`sticky left-0 border-l-4 bg-surface p-2 text-left ${r.zone === "classificacao" ? "border-l-win" : "border-l-transparent"}`}>
                <span className="mr-2 inline-block w-5 text-muted">{byGroup ? r.group_position : r.position}</span>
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
  );
}

/** Liga: uma tabela. Copa: uma tabela por grupo e a tabela geral. */
export function StandingsTable({ rows }: { rows: Row[] }) {
  const copa = rows[0]?.format === "copa";
  const groups = [...new Set(rows.map((r) => r.group_name ?? ""))].sort();
  return (
    <div className="space-y-4">
      {copa ? (
        <>
          {groups.map((g) => (
            <Table key={g} title={g ? `Grupo ${g}` : "Sem grupo"} byGroup rows={rows.filter((r) => (r.group_name ?? "") === g).sort((a, b) => (a.group_position ?? 0) - (b.group_position ?? 0))} />
          ))}
          <Table title="Tabela geral" rows={[...rows].sort((a, b) => (a.position ?? 0) - (b.position ?? 0))} />
        </>
      ) : (
        <Table rows={rows} />
      )}
      <p className="flex gap-4 text-xs text-muted">
        <span><span className="mr-1 inline-block size-2 bg-win" />{copa ? "Classificados do grupo" : "Classificados ao mata-mata"}</span>
      </p>
    </div>
  );
}
