import { Card } from "@/components/ui";

type RivalPlayer = { id: string; nickname: string; past_goals: number; past_games: number };

/** Elenco com os números de antes do app (adversário ou nosso time num campeonato). */
export function Rival({ title, coach, players }: { title: string; coach: string | null; players: RivalPlayer[] }) {
  if (!players.length) return null;
  const sorted = [...players].sort((a, b) => b.past_goals - a.past_goals || a.nickname.localeCompare(b.nickname));
  const row = (p: RivalPlayer) => (
    <li key={p.id} className="flex items-center gap-3 border-t border-line py-2">
      <span className="min-w-0 flex-1 truncate font-bold">{p.nickname}</span>
      <span className="text-sm text-muted">{p.past_games} {p.past_games === 1 ? "jogo" : "jogos"}</span>
      <span className="w-14 text-right font-black">{p.past_goals} {p.past_goals === 1 ? "gol" : "gols"}</span>
    </li>
  );
  return (
    <Card>
      <h2 className="text-lg font-black">{title}</h2>
      {coach && <p className="mb-2 text-sm text-muted">Técnico: {coach}</p>}
      <ul>{sorted.slice(0, 5).map(row)}</ul>
      {sorted.length > 5 && (
        <details>
          <summary className="min-h-11 cursor-pointer border-t border-line py-2 font-bold text-accent">Ver os {sorted.length} jogadores</summary>
          <ul>{sorted.slice(5).map(row)}</ul>
        </details>
      )}
    </Card>
  );
}
