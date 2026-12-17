"use client";

import { House, Newspaper, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const tabs = [
  { href: "/", label: "Início", icon: House },
  { href: "/campeonatos", label: "Campeonatos", icon: Trophy },
  { href: "/noticias", label: "Notícias", icon: Newspaper },
  { href: "/elenco", label: "Elenco", icon: Users },
] as const;

const N = tabs.length;
const PAD_PX = 6; // p-1.5
const SNAP = "translate 300ms cubic-bezier(0.22, 1, 0.36, 1)"; // encaixe suave, sem quique
const SCALE = "scale 220ms cubic-bezier(0.22, 1, 0.36, 1)";
const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

/**
 * A pílula se move só com `translate` e `scale` (a placa de vídeo faz isso sem recalcular o layout),
 * e durante o arrasto a posição é escrita direto no elemento, colada no dedo, sem passar pelo React.
 */
export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const ul = useRef<HTMLUListElement>(null);
  const pill = useRef<HTMLSpanElement>(null);

  const found = tabs.findIndex(({ href }) => (href === "/" ? pathname === "/" || pathname.startsWith("/jogos") : pathname.startsWith(href)));
  const shown = useRef(0);
  const index = found >= 0 ? found : shown.current;

  const [ready, setReady] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [hover, setHover] = useState<number | null>(null); // aba sob o dedo
  const [pending, setPending] = useState<number | null>(null); // aba escolhida, esperando a página abrir

  const down = useRef(false);
  const moved = useRef(false);
  const startX = useRef(0);
  const curX = useRef(0); // posição atual da pílula (px, a partir da aba 1)
  const box = useRef({ left: 0, width: 0, slot: 0 });
  const speed = useRef({ x: 0, t: 0, v: 0 });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    shown.current = index;
    setPending(null);
  }, [index]);

  const rest = pending ?? index;
  // fora das 4 abas (ex.: Configurações) nenhuma fica marcada, porque a pílula some
  const lens = hover ?? (found >= 0 || pending !== null ? rest : -1);
  const restRef = useRef(rest);
  restRef.current = rest;

  const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function measure() {
    const r = ul.current!.getBoundingClientRect();
    box.current = { left: r.left, width: r.width, slot: (r.width - 2 * PAD_PX) / N };
  }
  const slotAt = (x: number) => clamp(Math.floor((x - box.current.left - PAD_PX) / box.current.slot), 0, N - 1);

  function place(x: number, transition: string) {
    const el = pill.current;
    if (!el) return;
    el.style.transition = `${transition}, ${SCALE}, box-shadow 160ms, opacity 150ms`;
    el.style.translate = `${x}px 0`;
    curX.current = x;
  }
  function look(lifted: boolean, stretch = 1) {
    const el = pill.current;
    if (!el) return;
    const s = lifted ? 1.08 : 1;
    el.style.scale = reduced() ? "1 1" : `${s * stretch} ${s}`;
    el.style.boxShadow = lifted ? "0 0 14px rgba(255,69,0,0.45)" : "none";
  }

  // posição de repouso: acompanha a aba ativa (e a largura da tela)
  useLayoutEffect(() => {
    if (down.current) return;
    measure();
    place(rest * box.current.slot, mounted.current && !reduced() ? SNAP : "translate 0s");
    look(false);
    mounted.current = true;
    setReady(true);
  }, [rest]);

  useEffect(() => {
    const observer = new ResizeObserver(() => {
      if (down.current) return;
      measure();
      place(restRef.current * box.current.slot, "translate 0s");
    });
    observer.observe(ul.current!);
    return () => observer.disconnect();
  }, []);

  function onPointerDown(e: React.PointerEvent) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    try {
      ul.current!.setPointerCapture(e.pointerId);
    } catch {
      /* sem captura, o gesto ainda funciona dentro da barra */
    }
    measure();
    down.current = true;
    moved.current = false;
    startX.current = e.clientX;
    speed.current = { x: e.clientX, t: performance.now(), v: 0 };
    const idx = slotAt(e.clientX);
    const slots = Math.abs(idx * box.current.slot - curX.current) / box.current.slot;
    setPressed(true);
    setHover(idx);
    place(idx * box.current.slot, SNAP);
    // a pílula estica na direção do salto e volta ao normal
    look(true, 1 + Math.min(slots, 2) * 0.12);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => look(true), 110);
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!down.current) return;
    if (!moved.current) {
      if (Math.abs(e.clientX - startX.current) <= 6) return;
      moved.current = true;
      if (timer.current) clearTimeout(timer.current);
    }
    const { left, slot } = box.current;
    const x = clamp(e.clientX - left - PAD_PX - slot / 2, 0, slot * (N - 1));
    place(x, "translate 0s"); // 1:1 com o dedo, sem atraso

    // quanto mais rápido o dedo, mais a pílula estica (efeito de gota)
    const now = performance.now();
    const s = speed.current;
    const dt = Math.max(now - s.t, 1);
    s.v += ((e.clientX - s.x) / dt - s.v) * 0.35;
    s.x = e.clientX;
    s.t = now;
    look(true, 1 + clamp(Math.abs(s.v) * 0.2, 0, 0.2));

    setHover(slotAt(e.clientX)); // só renderiza quando troca de aba
  }

  function release(e: React.PointerEvent, go: boolean) {
    if (!down.current) return;
    down.current = false;
    if (timer.current) clearTimeout(timer.current);
    const target = go ? slotAt(e.clientX) : restRef.current;
    setPressed(false);
    setHover(null);
    place(target * box.current.slot, reduced() ? "translate 0s" : SNAP);
    look(false);
    if (go && target !== restRef.current) {
      setPending(target);
      router.push(tabs[target].href);
    }
  }

  return (
    <nav aria-label="Principal" className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <ul
        ref={ul}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => release(e, true)}
        onPointerCancel={(e) => release(e, false)}
        onContextMenu={(e) => e.preventDefault()}
        className="pointer-events-auto relative mx-auto flex max-w-md touch-none select-none rounded-full border border-line bg-black p-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.5)] [-webkit-touch-callout:none]"
      >
        <span
          ref={pill}
          aria-hidden
          className="pointer-events-none absolute inset-y-1.5 left-1.5 rounded-full bg-primary will-change-transform"
          style={{ width: `calc((100% - 0.75rem) / ${N})`, opacity: ready && (found >= 0 || pressed || pending !== null) ? 1 : 0 }}
        />
        {tabs.map(({ href, label, icon: Icon }, i) => {
          const on = i === lens;
          return (
            <li key={href} className="relative z-10 flex-1">
              <Link
                href={href}
                draggable={false}
                aria-label={label}
                aria-current={i === found ? "page" : undefined}
                // toque e mouse navegam pelo gesto da barra; teclado e leitor de tela seguem o link normal
                onClick={(e) => {
                  if (e.detail > 0) e.preventDefault();
                }}
                className={`relative flex h-[3.25rem] items-center justify-center rounded-full transition-colors duration-150 ${on ? (pressed ? "text-white" : "text-black") : "text-[#c4c4c4]"}`}
              >
                <Icon aria-hidden className="size-6 transition-transform duration-200" style={{ transform: on ? "translateY(-8px)" : "none" }} strokeWidth={on ? 2.5 : 2} />
                <span
                  aria-hidden
                  className="absolute inset-x-0 bottom-[7px] text-center text-[11px] font-bold leading-none transition-[opacity,transform] duration-200"
                  style={{ opacity: on ? 1 : 0, transform: on ? "none" : "translateY(4px)" }}
                >
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
