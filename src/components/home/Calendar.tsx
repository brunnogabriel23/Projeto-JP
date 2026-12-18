"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { MatchSummary } from "@/lib/data/matches";
import { Crest } from "@/components/ui/Crest";

const TZ = "America/Sao_Paulo";
const dayKey = (d: Date | string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(d)); // 2026-12-18
const weekdays = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];
const monthName = (y: number, m: number) => {
  const text = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(Date.UTC(y, m, 1)));
  return text.charAt(0).toUpperCase() + text.slice(1);
};
const pad = (n: number) => String(n).padStart(2, "0");

export function Calendar({ matches, teamId }: { matches: MatchSummary[]; teamId: string }) {
  const today = dayKey(new Date());
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const [month, setMonth] = useState(Number(today.slice(5, 7)) - 1); // 0 a 11

  const byDay = new Map<string, MatchSummary[]>();
  for (const m of matches) {
    const key = dayKey(m.kickoff_at);
    byDay.set(key, [...(byDay.get(key) ?? []), m].sort((a, b) => a.kickoff_at.localeCompare(b.kickoff_at)));
  }

  const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells = [...Array.from({ length: first }, () => 0), ...Array.from({ length: days }, (_, i) => i + 1)];
  const go = (delta: number) => {
    const d = new Date(Date.UTC(year, month + delta, 1));
    setYear(d.getUTCFullYear());
    setMonth(d.getUTCMonth());
  };

  return (
    <section aria-label="Calendário de jogos" className="rounded-2xl border border-line bg-surface p-3">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" onClick={() => go(-1)} aria-label="Mês anterior" className="flex size-11 items-center justify-center rounded-full border border-line"><ChevronLeft aria-hidden /></button>
        <h2 className="text-lg font-black">{monthName(year, month)}</h2>
        <button type="button" onClick={() => go(1)} aria-label="Próximo mês" className="flex size-11 items-center justify-center rounded-full border border-line"><ChevronRight aria-hidden /></button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-black text-muted">
        {weekdays.map((w) => <span key={w}>{w}</span>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (!day) return <span key={`v${i}`} aria-hidden />;
          const key = `${year}-${pad(month + 1)}-${pad(day)}`;
          const games = byDay.get(key) ?? [];
          const base = `relative flex aspect-[3/4] flex-col items-center rounded-lg border px-0.5 pt-1 ${key === today ? "border-fg" : "border-line"} bg-bg`;
          const inner = (
            <>
              <span className="self-start pl-1 text-xs font-black leading-none">{day}</span>
              <span className="flex flex-1 flex-col items-center justify-center gap-0.5">
                {games.slice(0, 2).map((g) => {
                  const rival = g.home_team_id === teamId ? g.away : g.home;
                  const mine = g.home_team_id === teamId ? g.home_score : g.away_score;
                  const theirs = g.home_team_id === teamId ? g.away_score : g.home_score;
                  return (
                    <span key={g.id} className="flex flex-col items-center leading-none">
                      <Crest team={rival} size={games.length > 1 ? 22 : 30} />
                      {g.status === "encerrado" && <span className="mt-0.5 text-[10px] font-black">{mine}-{theirs}</span>}
                    </span>
                  );
                })}
              </span>
            </>
          );
          const label = games.length ? `${day}: ${games.map((g) => `${g.home.name} x ${g.away.name}`).join(", ")}` : String(day);
          return games.length ? (
            <Link key={key} href={`/jogos/${games[0].id}`} aria-label={label} className={base}>{inner}</Link>
          ) : (
            <div key={key} aria-label={label} className={base}>{inner}</div>
          );
        })}
      </div>
    </section>
  );
}
