"use client";

import { useState } from "react";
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
            {a.mvp > 0 && <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-black text-accent" title="Prêmios de Craque do Jogo">⭐ {a.mvp}</span>}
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

type Metric = "goals" | "expected" | "assists" | "involvements" | "mvp";

const metrics: { id: Metric; label: string; hint: string }[] = [
  { id: "goals", label: "Gols", hint: "Total de gols marcados." },
  { id: "expected", label: "Gols esperados", hint: "Média de gols por jogo: quanto o atleta costuma marcar a cada partida." },
  { id: "assists", label: "Assistências", hint: "Passes que viraram gol." },
  { id: "involvements", label: "Participações", hint: "Gols + assistências." },
  { id: "mvp", label: "Craque do Jogo", hint: "Prêmios de melhor em campo, pelo voto da torcida. Cada jogo conta depois que a votação fecha." },
];

const fmt = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function value(a: Athlete, m: Metric) {
  if (m === "goals") return a.goals;
  if (m === "assists") return a.assists;
  if (m === "involvements") return a.goals + a.assists;
  if (m === "mvp") return a.mvp;
  return a.games > 0 ? a.goals / a.games : 0;
}

export function Leaders({ athletes }: { athletes: Athlete[] }) {
  const [metric, setMetric] = useState<Metric>("goals");
  const info = metrics.find((m) => m.id === metric)!;
  const list = athletes
    .filter((a) => value(a, metric) > 0)
    .sort((a, b) => value(b, metric) - value(a, metric) || b.goals - a.goals || a.games - b.games || a.nickname.localeCompare(b.nickname));
  const unit = (a: Athlete) => {
    const v = value(a, metric);
    if (metric === "expected") return `${fmt.format(v)} por jogo`;
    if (metric === "goals") return plural(v, "gol", "gols");
    if (metric === "assists") return plural(v, "assistência", "assistências");
    if (metric === "mvp") return plural(v, "prêmio", "prêmios");
    return plural(v, "participação", "participações");
  };
  const detail = (a: Athlete) =>
    metric === "expected"
      ? `${plural(a.goals, "gol", "gols")} em ${plural(a.games, "jogo", "jogos")}`
      : metric === "involvements"
        ? `${a.goals} ${a.goals === 1 ? "gol" : "gols"} + ${a.assists} ${a.assists === 1 ? "assistência" : "assistências"}`
        : plural(a.games, "jogo", "jogos");
  return (
    <>
      <div role="tablist" className="flex gap-2 overflow-x-auto pb-1">
        {metrics.map((m) => (
          <button key={m.id} role="tab" aria-selected={metric === m.id} onClick={() => setMetric(m.id)}
            className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-bold ${metric === m.id ? "bg-accent text-black" : "border border-line bg-surface text-muted"}`}>
            {m.label}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted">{info.hint}</p>
      {list.length ? (
        <Card>
          <ol className="divide-y divide-line">
            {list.map((a, i) => (
              <li key={a.id} className="flex items-center gap-3 py-3">
                <span className="w-8 font-black text-accent">{i + 1}º</span>
                <span className="min-w-0 flex-1">
                  <strong className="block truncate">{a.nickname}</strong>
                  <span className="text-sm text-muted">{detail(a)}</span>
                </span>
                <strong className="text-right">{unit(a)}</strong>
              </li>
            ))}
          </ol>
        </Card>
      ) : (
        <EmptyState title="Ainda sem números" text="Os destaques aparecem aqui quando houver lances registrados." />
      )}
    </>
  );
}
