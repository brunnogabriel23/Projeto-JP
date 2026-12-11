import Link from "next/link";
import { Card, EmptyState } from "@/components/ui";
import type { Views } from "@/types/database";

export function Avatar({ url, number, size = 44 }: { url: string | null; number: number | null; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.38 };
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" loading="lazy" style={style} className="shrink-0 rounded-full object-cover" />
  ) : (
    <span style={style} className="flex shrink-0 items-center justify-center rounded-full bg-primary font-black text-black">{number}</span>
  );
}

export function Ranking({ rows, field, unit }: { rows: Views<"player_season_stats">[]; field: "goals" | "assists"; unit: string }) {
  const sorted = rows.filter((r) => (r[field] ?? 0) > 0).sort((a, b) => (b[field] ?? 0) - (a[field] ?? 0) || (a.matches_played ?? 0) - (b.matches_played ?? 0));
  if (!sorted.length) return <EmptyState title="Ranking vazio" text="Ele se forma conforme os jogos acontecem." />;
  return (
    <Card className="p-0">
      <ol className="divide-y divide-line">
        {sorted.map((r, i) => (
          <li key={r.player_id}>
            <Link href={`/elenco/${r.player_id}`} className="flex items-center gap-3 p-3">
              <span className="w-6 font-black text-accent">{i + 1}</span>
              <Avatar url={r.photo_url} number={r.shirt_number} />
              <span className="flex-1">
                <span className="block font-bold">{r.nickname}</span>
                <span className="text-xs text-muted">{r.matches_played} jogos</span>
              </span>
              <span className="text-right"><strong className="text-2xl">{r[field]}</strong><span className="block text-xs text-muted">{unit}</span></span>
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}
