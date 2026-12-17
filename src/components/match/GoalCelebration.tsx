"use client";

import { useEffect, useRef, useState } from "react";
import { Photo } from "@/components/ui/Photo";
import type { MatchData } from "@/lib/data/matches";
import { playGoalSound, soundPreference, stopGoalSound } from "@/lib/utils/goalSound";
import { minuteText } from "@/lib/utils/clock";

type Goal = { id: string; ours: boolean };

const RECENT = 2 * 60000;

/**
 * Comemoração na tela quando um gol chega ao vivo. Vive só na página do jogo.
 * Gols que já existiam ao abrir, ou que saíram com o app em segundo plano há tempo, não animam.
 */
export function GoalCelebration({ data }: { data: MatchData }) {
  const { match, events, players } = data;
  const club = match.away.is_own_club ? match.away : match.home;
  const seen = useRef<Set<string> | null>(null);
  const [goal, setGoal] = useState<Goal | null>(null);

  useEffect(() => {
    const goals = events.filter((e) => ["gol", "gol_penalti", "gol_contra"].includes(e.type));
    if (!seen.current) {
      seen.current = new Set(goals.map((e) => e.id));
      return;
    }
    const fresh = goals.filter((e) => !seen.current!.has(e.id));
    fresh.forEach((e) => seen.current!.add(e.id));
    const last = fresh.at(-1);
    if (!last || document.visibilityState !== "visible" || Date.now() - Date.parse(last.created_at) > RECENT) return;
    const ours = (last.team_id === club.id) !== (last.type === "gol_contra");
    setGoal({ id: last.id, ours });
    if (ours) {
      navigator.vibrate?.([200, 100, 200, 100, 500]);
      if (soundPreference()) playGoalSound();
    }
  }, [events, club.id]);

  useEffect(() => {
    if (!goal) return;
    const timer = setTimeout(() => setGoal(null), goal.ours ? 6000 : 4000);
    return () => clearTimeout(timer);
  }, [goal]);

  // se o mesário apagar o lance, a comemoração (e o som) somem junto
  const event = goal && events.find((e) => e.id === goal.id);
  const removed = Boolean(goal) && !event;
  useEffect(() => {
    if (removed) stopGoalSound();
  }, [removed]);
  useEffect(() => stopGoalSound, []); // saiu da página, para o som
  if (!goal || !event) return null;

  const scorer = players.find((p) => p.id === event.player_id);
  const name = event.type === "gol_contra" ? "Gol contra" : (scorer?.nickname ?? event.player_label);
  const score = `${match.home.short_name} ${match.home_score} - ${match.away_score} ${match.away.short_name}`;

  if (!goal.ours) {
    return (
      <p role="status" className="goal-banner fixed inset-x-3 top-[calc(4.5rem+env(safe-area-inset-top))] z-40 mx-auto max-w-xl rounded-xl border border-line bg-surface-2 p-3 text-center font-bold">
        Gol do adversário · {score}
      </p>
    );
  }

  return (
    <button type="button" onClick={() => { stopGoalSound(); setGoal(null); }} aria-label={`Gol do ${club.name}. Toque para fechar`} className="goal fixed inset-0 z-50 flex flex-col items-center text-white justify-center gap-3 overflow-hidden bg-black px-4">
      <span aria-hidden className="goal-rays" />
      <span aria-hidden>
        {Array.from({ length: 40 }, (_, i) => (
          <i key={i} className="confetti" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 10) * 0.12}s`, background: ["#ff4500", "#ffffff", "#f8b800"][i % 3] }} />
        ))}
      </span>
      <Photo src="/escudo.png" alt="" width={176} eager className="goal-crest relative size-44" />
      <span role="alert" className="goal-word relative text-[22vw] font-black italic leading-none text-primary sm:text-9xl">GOOOL!</span>
      <span className="goal-info relative text-center">
        <span className="block text-3xl font-black">{scorer?.shirt_number && event.type !== "gol_contra" ? `${scorer.shirt_number} · ` : ""}{name}</span>
        <span className="block text-lg text-[#c4c4c4]">{minuteText(event.minute, event.stoppage_minute)}</span>
        <span className="mt-3 block rounded-xl bg-primary px-5 py-2 text-2xl font-black text-black">{score}</span>
      </span>
    </button>
  );
}
