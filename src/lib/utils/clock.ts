import type { Enums, Tables } from "@/types/database";

export type MatchStatus = Enums<"match_status">;

export const statusLabel: Record<MatchStatus, string> = {
  pre_jogo: "Pré-jogo",
  primeiro_tempo: "1º Tempo",
  intervalo: "Intervalo",
  segundo_tempo: "2º Tempo",
  acrescimos: "Acréscimos",
  penaltis: "Pênaltis",
  encerrado: "Encerrado",
  adiado: "Adiado",
};

export const isLive = (s: MatchStatus) => !["pre_jogo", "encerrado", "adiado"].includes(s);

type ClockFields = Pick<Tables<"matches">, "status" | "period_started_at" | "clock_base_minute">;

/** Mesma conta que o banco faz em prepare_match_event. */
export function currentMinute(match: ClockFields, halfMinutes: number, now = Date.now()) {
  if (!match.period_started_at) return null;
  const elapsed = match.clock_base_minute + Math.max(Math.floor((now - Date.parse(match.period_started_at)) / 60000), 0) + 1;
  const limit = match.status === "primeiro_tempo" ? halfMinutes : halfMinutes * 2;
  return { minute: Math.min(elapsed, limit), stoppage: elapsed > limit ? elapsed - limit : null };
}

export const minuteText = (minute: number | null, stoppage: number | null) =>
  minute === null ? "" : `${minute}${stoppage ? `+${stoppage}` : ""}'`;
