import type { MatchData } from "@/lib/data/matches";

type Ev = MatchData["events"][number];

const chip = "inline-flex size-[18px] shrink-0 items-center justify-center rounded-full bg-black/85 ring-1 ring-white/70";

function Ball({ color = "#fff" }: { color?: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-[14px]" aria-hidden>
      <circle cx="12" cy="12" r="10.5" fill={color} stroke="#000" strokeWidth="1.6" />
      <path d="M12 6.5l4.3 3.1-1.6 5h-5.4l-1.6-5z" fill="#000" />
    </svg>
  );
}

function PenaltyGoal() {
  return (
    <svg viewBox="0 0 24 24" className="size-[16px]" aria-hidden>
      <path d="M2.5 20V5.5h19V20" fill="none" stroke="#fff" strokeWidth="2" />
      <path d="M7 5.5V20M12 5.5V20M17 5.5V20M2.5 11h19M2.5 16h19" stroke="#fff" strokeOpacity=".35" strokeWidth="1" />
      <circle cx="12" cy="15.5" r="4.4" fill="#fff" stroke="#000" strokeWidth="1.4" />
      <path d="M12 12.9l2 1.5-.8 2.3h-2.4l-.8-2.3z" fill="#000" />
    </svg>
  );
}

function Boot() {
  return (
    <svg viewBox="0 0 24 24" className="size-[14px]" aria-hidden>
      <path d="M3 8.5c0-.6.4-1 1-1h3.2c.6 0 1 .4 1 1v2.2l7.2 2.6c1.7.6 3.1 1.6 3.6 3.2l.4 1.5H4a1 1 0 0 1-1-1z" fill="#fff" />
      <path d="M5 19.5v2M9 19.5v2M13 19.5v2M17 19.5v2" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

const Card = ({ color }: { color: string }) => <span className="block h-[13px] w-[9px] rounded-[2px] border border-black/60" style={{ background: color }} />;

function SecondYellow() {
  // amarelo atrás, vermelho na frente e em destaque
  return (
    <span className="relative inline-flex h-[20px] w-[20px] shrink-0 items-center justify-center" title="Expulso pelo segundo amarelo">
      <span className="absolute left-0 top-[3px] block h-[13px] w-[9px] -rotate-12 rounded-[2px] border border-black/60 bg-[#facc15]" />
      <span className="absolute right-0 top-0 block h-[17px] w-[12px] rotate-6 rounded-[2px] border-2 border-white bg-[#ef4444] shadow-[0_0_6px_2px_rgba(239,68,68,.9)]" />
    </span>
  );
}

function Count({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <span className="relative inline-flex">
      {children}
      {n > 1 && <b className="absolute -bottom-1 -right-1.5 rounded-full bg-black px-[3px] text-[9px] text-white leading-[11px] ring-1 ring-white/70">{n}</b>}
    </span>
  );
}

/** Gols, pênaltis, assistências e cartões de um atleta neste jogo. */
export function PlayerMarks({ playerId, events, className = "" }: { playerId: string; events: Ev[]; className?: string }) {
  const n = (f: (e: Ev) => boolean) => events.filter(f).length;
  const goals = n((e) => e.type === "gol" && e.player_id === playerId);
  const pens = n((e) => e.type === "gol_penalti" && e.player_id === playerId);
  const own = n((e) => e.type === "gol_contra" && e.player_id === playerId);
  const assists = n((e) => (e.type === "gol" || e.type === "gol_penalti") && e.assist_player_id === playerId);
  const yellow = n((e) => e.type === "cartao_amarelo" && e.player_id === playerId);
  const second = n((e) => e.type === "segundo_amarelo" && e.player_id === playerId) > 0;
  const red = n((e) => e.type === "cartao_vermelho" && e.player_id === playerId) > 0;
  if (!goals && !pens && !own && !assists && !yellow && !second && !red) return null;
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      {goals > 0 && <Count n={goals}><span className={chip} title="Gol"><Ball /></span></Count>}
      {pens > 0 && <Count n={pens}><span className={chip} title="Gol de pênalti"><PenaltyGoal /></span></Count>}
      {own > 0 && <Count n={own}><span className={chip} title="Gol contra"><Ball color="#ef4444" /></span></Count>}
      {assists > 0 && <Count n={assists}><span className={chip} title="Assistência"><Boot /></span></Count>}
      {second ? <SecondYellow /> : (
        <>
          {yellow > 0 && <span title="Cartão amarelo"><Card color="#facc15" /></span>}
          {red && <span title="Cartão vermelho" className="rounded-[3px] shadow-[0_0_6px_2px_rgba(239,68,68,.9)]"><Card color="#ef4444" /></span>}
        </>
      )}
    </span>
  );
}

export function MarksLegend() {
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-muted">
      <span className="inline-flex items-center gap-1"><span className={chip}><Ball /></span>gol</span>
      <span className="inline-flex items-center gap-1"><span className={chip}><PenaltyGoal /></span>pênalti</span>
      <span className="inline-flex items-center gap-1"><span className={chip}><Boot /></span>assistência</span>
      <span className="inline-flex items-center gap-1"><Card color="#facc15" />amarelo</span>
      <span className="inline-flex items-center gap-1"><Card color="#ef4444" />vermelho</span>
    </p>
  );
}
