"use client";

import { useEffect, useState } from "react";

/** Relógio que só existe no navegador (null no servidor, para não divergir na hidratação). */
export function useNow(interval = 5000) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, interval);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [interval]);
  return now;
}
