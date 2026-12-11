"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database";

export type NewEvent = Database["public"]["Tables"]["match_events"]["Insert"];

const read = (key: string): NewEvent[] => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "[]");
  } catch {
    return [];
  }
};

/**
 * Fila de lances do mesário. Sem sinal, o lance fica no aparelho com o minuto do toque
 * e é reenviado depois; client_event_id impede duplicar.
 */
export function useEventQueue(matchId: string, onSent: () => void, onRejected: (message: string) => void) {
  const key = `jp-fila-${matchId}`;
  const [pending, setPending] = useState(0);
  const memory = useRef<NewEvent[] | null>(null);
  const sending = useRef(false);

  const save = useCallback((items: NewEvent[]) => {
    memory.current = items;
    setPending(items.length);
    try {
      localStorage.setItem(key, JSON.stringify(items));
    } catch {
      // sem armazenamento: a fila vale enquanto a tela estiver aberta
    }
  }, [key]);

  const flush = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    memory.current ??= read(key);
    try {
      while (memory.current.length) {
        const [next] = memory.current;
        const { error, status } = await createClient().from("match_events").insert(next);
        // 23505 = já tinha chegado. Sem resposta, 401 ou 5xx: tenta de novo depois.
        if (error && error.code !== "23505") {
          if (status === 0 || status === 401 || status >= 500) break;
          onRejected(error.message);
        }
        save(memory.current.slice(1));
        onSent();
      }
    } finally {
      sending.current = false;
      setPending(memory.current.length);
    }
  }, [key, save, onSent, onRejected]);

  const add = useCallback((event: NewEvent, tappedAt: { minute: number; stoppage: number | null } | null) => {
    memory.current ??= read(key);
    const queued = memory.current.length > 0 || !navigator.onLine;
    const stamp = queued && tappedAt ? { minute: tappedAt.minute, stoppage_minute: tappedAt.stoppage } : {};
    save([...memory.current, { ...event, ...stamp, client_event_id: crypto.randomUUID() }]);
    void flush().then(() => {
      // se não saiu agora, congela o minuto do toque
      const items = memory.current ?? [];
      if (tappedAt && items.length) {
        save(items.map((e, i) => (i === items.length - 1 && e.minute == null ? { ...e, minute: tappedAt.minute, stoppage_minute: tappedAt.stoppage } : e)));
      }
    });
  }, [key, save, flush]);

  useEffect(() => {
    const first = setTimeout(flush, 0);
    const timer = setInterval(flush, 8000);
    window.addEventListener("online", flush);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      window.removeEventListener("online", flush);
    };
  }, [flush]);

  return { add, pending, flush };
}
