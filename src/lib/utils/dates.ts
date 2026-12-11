const TZ = "America/Sao_Paulo";

export function formatKickoff(iso: string) {
  const date = new Date(iso);
  const day = new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, weekday: "short", day: "2-digit", month: "2-digit" }).format(date);
  const time = new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(date);
  return `${day} · ${time}`;
}

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));

/** Dias de calendário (horário de Brasília) até o jogo. */
export function countdownLabel(iso: string, now = new Date()) {
  const day = (d: Date) => Date.parse(new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d));
  const days = Math.round((day(new Date(iso)) - day(now)) / 86400000);
  if (days < 0) return "A confirmar";
  return days === 0 ? "Hoje" : days === 1 ? "Amanhã" : `Em ${days} dias`;
}

export const formatShortDate = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "2-digit" }).format(new Date(iso));

export const formatTime = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
