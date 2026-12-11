import { Avatar } from "@/components/content/PlayerList";
import { Card, EmptyState } from "@/components/ui";
import type { Tables } from "@/types/database";

/** Preferidos da torcida em cada temporada já encerrada. */
export function FavoriteResults({ rows, players }: { rows: { season: number; player_id: string; fans: number }[]; players: Tables<"players">[] }) {
  if (!rows.length) return <EmptyState title="Os preferidos saem no fim da temporada" text="Até lá, marque a estrela dos seus favoritos." />;
  return [...new Set(rows.map((r) => r.season))].map((season) => (
    <Card key={season}>
      <h2 className="mb-1 font-black">Preferidos da torcida · {season}</h2>
      <ol className="divide-y divide-line">
        {rows.filter((r) => r.season === season).map((r, i) => {
          const p = players.find((x) => x.id === r.player_id);
          return (
            <li key={r.player_id} className={`flex items-center gap-3 py-2 ${i === 0 ? "font-black text-amber-400" : ""}`}>
              <span className="w-6">{i + 1}º</span>
              <Avatar url={p?.photo_url ?? null} number={p?.shirt_number ?? null} />
              <span className="flex-1">{p?.nickname}</span>
              <span className="text-sm text-muted">{r.fans} torcedor(es)</span>
            </li>
          );
        })}
      </ol>
    </Card>
  ));
}
