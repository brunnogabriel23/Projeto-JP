import { Card, EmptyState } from "@/components/ui";

export type ExactRow = { user_id: string; nickname: string; exact_hits: number; guesses: number };

export function ExactRanking({ rows }: { rows: ExactRow[] }) {
  if (!rows.length) return <EmptyState title="Ninguém cravou um placar ainda" text="Dê seu palpite na página do próximo jogo." />;
  return (
    <Card className="p-0">
      <h2 className="p-3 font-black">Quem acertou mais placares</h2>
      <ol className="divide-y divide-line border-t border-line">
        {rows.map((r, i) => (
          <li key={r.user_id} className="flex items-center gap-3 p-3">
            <span className="w-8 font-black text-accent">{i + 1}º</span>
            <span className="min-w-0 flex-1">
              <strong className="block truncate">{r.nickname}</strong>
              <span className="text-sm text-muted">{r.guesses} {r.guesses === 1 ? "palpite" : "palpites"}</span>
            </span>
            <span className="text-right">
              <strong className="block text-xl tabular-nums">{r.exact_hits}</strong>
              <span className="text-xs text-muted">{r.exact_hits === 1 ? "placar" : "placares"}</span>
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
