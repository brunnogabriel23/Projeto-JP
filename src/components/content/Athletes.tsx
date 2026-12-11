import { Card, EmptyState } from "@/components/ui";
import type { Athlete } from "@/lib/data/competitions";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function AthleteList({ athletes }: { athletes: Athlete[] }) {
  if (!athletes.length) return <EmptyState title="Sem atletas inscritos" text="A lista aparece aqui quando for cadastrada." />;
  return (
    <Card>
      <ul className="divide-y divide-line">
        {[...athletes].sort((a, b) => a.nickname.localeCompare(b.nickname)).map((a) => (
          <li key={a.id} className="flex items-center gap-3 py-3">
            <span className="min-w-0 flex-1 truncate font-bold">{a.nickname}</span>
            <span className="text-sm text-muted">{plural(a.games, "jogo", "jogos")}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function Scorers({ athletes }: { athletes: Athlete[] }) {
  const list = athletes.filter((a) => a.goals > 0).sort((a, b) => b.goals - a.goals || a.games - b.games || a.nickname.localeCompare(b.nickname));
  if (!list.length) return <EmptyState title="Sem gols registrados" text="Os artilheiros aparecem aqui." />;
  return (
    <Card>
      <ol className="divide-y divide-line">
        {list.map((a, i) => (
          <li key={a.id} className="flex items-center gap-3 py-3">
            <span className="w-8 font-black text-accent">{i + 1}º</span>
            <span className="min-w-0 flex-1">
              <strong className="block truncate">{a.nickname}</strong>
              <span className="text-sm text-muted">{plural(a.games, "jogo", "jogos")}</span>
            </span>
            <strong>{plural(a.goals, "gol", "gols")}</strong>
          </li>
        ))}
      </ol>
    </Card>
  );
}
