"use client";

import { Handshake, Trophy, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Photo as Picture } from "@/components/ui/Photo";
import type { Signing } from "@/lib/data/signings";

const SEEN_KEY = "jp-signings-seen";

function readSeen(): string[] {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
  } catch {
    return [];
  }
}

/** Escudo da Jovem Plan + aperto de mão + logo do campeonato. */
function Pill({ signing, big = false }: { signing: Signing; big?: boolean }) {
  const logo = signing.competition?.logo_url;
  const box = big ? "size-9" : "size-6";
  return (
    <span className={`flex items-center justify-center gap-2 rounded-full bg-black/70 ${big ? "px-3 py-1.5" : "px-2.5 py-1"}`}>
      <Picture src="/escudo.png" alt="Jovem Plan" width={36} eager className={`${box} object-contain`} />
      <Handshake aria-hidden className={`${big ? "size-6" : "size-4"} text-win`} />
      {logo ? (
        <Picture src={logo} alt={signing.competition?.name ?? "Campeonato"} width={36} eager className={`${box} object-contain`} />
      ) : (
        <Trophy aria-hidden className={`${big ? "size-6" : "size-4"} text-accent`} />
      )}
    </span>
  );
}

function Photo({ signing, className, full = false }: { signing: Signing; className: string; full?: boolean }) {
  return signing.photo_url ? (
    <Picture src={signing.photo_url} alt={signing.player_name} width={full ? 640 : 76} sizes={full ? "100vw" : undefined} eager className={`${className} object-cover object-top`} />
  ) : (
    <span className={`${className} flex items-center justify-center bg-surface-2 text-2xl font-black text-muted`}>
      {signing.player_name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function Signings({ items }: { items: Signing[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  useEffect(() => setSeen(readSeen()), []);

  const markSeen = useCallback((id: string) => {
    setSeen((old) => {
      if (old.includes(id)) return old;
      const next = [...old, id];
      try {
        localStorage.setItem(SEEN_KEY, JSON.stringify(next.slice(-60)));
      } catch {
        /* sem armazenamento: só não lembra o que já foi visto */
      }
      return next;
    });
  }, []);

  const close = () => setOpen(null);
  const go = useCallback(
    (delta: number) =>
      setOpen((i) => {
        if (i === null) return i;
        const n = i + delta;
        return n < 0 ? 0 : n >= items.length ? null : n;
      }),
    [items.length],
  );

  // marca como visto e aceita as setas e o Esc (o avanço automático vem da barra de progresso)
  useEffect(() => {
    if (open === null) return;
    markSeen(items[open].id);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, items, go, markSeen]);

  // segurar o dedo pausa (como no Instagram); soltar continua; toque rápido troca de contratação
  const holdStart = () => {
    held.current = false;
    holdTimer.current = setTimeout(() => {
      held.current = true;
      setPaused(true);
    }, 200);
  };
  const holdEnd = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setPaused(false);
  };
  const tap = (delta: number) => {
    if (held.current) {
      held.current = false;
      return;
    }
    go(delta);
  };
  const holdProps = {
    onPointerDown: holdStart,
    onPointerUp: holdEnd,
    onPointerLeave: holdEnd,
    onPointerCancel: holdEnd,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  };

  if (!items.length) return null;
  const current = open === null ? null : items[open];

  return (
    <section aria-label="Novas contratações" className="mb-4">
      <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
        {items.map((s, i) => (
          <li key={s.id} className="shrink-0">
            <button type="button" onClick={() => setOpen(i)} aria-label={`Contratação: ${s.player_name}`} className="flex w-24 flex-col items-center gap-1.5">
              <span className={`rounded-full border-[3px] p-0.5 ${seen.includes(s.id) ? "border-line" : "border-accent"}`}>
                <Photo signing={s} className="size-[76px] rounded-full" />
              </span>
              <Pill signing={s} />
            </button>
          </li>
        ))}
      </ul>

      {current && open !== null && (
        <div role="dialog" aria-modal="true" aria-label={`Contratação: ${current.player_name}`} className="fixed inset-0 z-[60] flex flex-col bg-black text-white">
          <div className="absolute inset-x-0 top-0 z-10 flex gap-1 p-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
            {items.map((s, i) => (
              <span key={s.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
                <span
                  className={`block h-full bg-white ${i < open ? "w-full" : i === open ? "jp-story-bar" : "w-0"}`}
                  style={i === open ? { animationPlayState: paused ? "paused" : "running" } : undefined}
                  onAnimationEnd={i === open ? () => go(1) : undefined}
                />
              </span>
            ))}
          </div>
          <button type="button" onClick={() => { holdEnd(); close(); }} aria-label="Fechar" className="absolute right-3 top-[calc(1.5rem+env(safe-area-inset-top))] z-20 flex size-11 items-center justify-center rounded-full bg-black/60">
            <X aria-hidden />
          </button>
          <Photo key={current.id} full signing={current} className="absolute inset-0 size-full" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
          <button type="button" aria-label="Anterior" onClick={() => tap(-1)} {...holdProps} className="absolute inset-y-0 left-0 w-1/3 select-none [-webkit-touch-callout:none]" />
          <button type="button" aria-label="Próxima" onClick={() => tap(1)} {...holdProps} className="absolute inset-y-0 right-0 w-2/3 select-none [-webkit-touch-callout:none]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 space-y-3 p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
            <Pill signing={current} big />
            <p className="text-sm font-bold uppercase tracking-wide text-accent">Reforço {current.competition ? `· ${current.competition.name}` : ""}</p>
            <h2 className="text-3xl font-black leading-tight">{current.player_name}</h2>
            {current.position && <p className="text-lg text-[#c4c4c4]">{current.position}</p>}
            {current.note && <p className="text-base">{current.note}</p>}
          </div>
        </div>
      )}
    </section>
  );
}
