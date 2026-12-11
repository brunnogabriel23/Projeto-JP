"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Atualiza o placar da tela inicial perto da hora do jogo e durante ele.
 * Usa consulta periódica para não gastar as conexões em tempo real do plano.
 */
export function AutoRefresh({ live, kickoffs }: { live: boolean; kickoffs: string[] }) {
  const router = useRouter();
  const key = kickoffs.join();

  useEffect(() => {
    const near = () => live || key.split(",").some((k) => {
      const since = Date.now() - Date.parse(k);
      return since > -15 * 60000 && since < 4 * 3600000;
    });
    const refresh = () => {
      if (document.visibilityState === "visible" && near()) router.refresh();
    };
    const timer = setInterval(refresh, 20000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [live, key, router]);

  return null;
}
