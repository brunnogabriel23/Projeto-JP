"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getMatchData, type MatchData } from "@/lib/data/matches";
import { createClient } from "@/lib/supabase/client";

const TABLES = ["match_events", "match_stats", "match_momentum", "match_lineups"] as const;

/** Qualquer mudança no jogo recarrega os dados. Também recupera após queda de sinal. */
export function useLiveMatch(initial: MatchData) {
  const [data, setData] = useState(initial);
  const [connected, setConnected] = useState(false);
  const latest = useRef(0);
  const subscribed = useRef(false);
  const id = initial.match.id;

  const refresh = useCallback(async () => {
    const ticket = ++latest.current;
    try {
      const fresh = await getMatchData(createClient(), id);
      if (fresh && ticket === latest.current) setData(fresh);
    } catch (error) {
      console.error(error); // mantém o último placar conhecido
    }
  }, [id]);

  useEffect(() => {
    const db = createClient();
    let timer: ReturnType<typeof setTimeout>;
    const soon = () => {
      clearTimeout(timer);
      timer = setTimeout(refresh, 250);
    };

    const channel = db
      .channel(`match-${id}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "matches", filter: `id=eq.${id}` }, soon);
    for (const table of TABLES) {
      channel.on("postgres_changes", { event: "INSERT", schema: "public", table, filter: `match_id=eq.${id}` }, soon);
      channel.on("postgres_changes", { event: "UPDATE", schema: "public", table, filter: `match_id=eq.${id}` }, soon);
      // o Realtime não filtra exclusões
      channel.on("postgres_changes", { event: "DELETE", schema: "public", table }, soon);
    }
    channel.subscribe((status) => {
      subscribed.current = status === "SUBSCRIBED";
      setConnected(subscribed.current);
      if (status === "SUBSCRIBED") soon();
    });

    const onVisible = () => document.visibilityState === "visible" && soon();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", soon);
    // Sem tempo real (limite de conexões ou sinal ruim), consulta a cada 15 s; com ele, a cada 60 s por garantia
    let ticks = 0;
    const poll = setInterval(() => {
      ticks += 1;
      if (document.visibilityState === "visible" && (!subscribed.current || ticks % 4 === 0)) void refresh();
    }, 15000);

    return () => {
      clearTimeout(timer);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", soon);
      void db.removeChannel(channel);
    };
  }, [id, refresh]);

  return { data, connected, refresh };
}
