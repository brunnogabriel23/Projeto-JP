"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import { playGoalSound, setSoundPreference, soundPreference, unlockSound } from "@/lib/utils/goalSound";

export function SoundToggle() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (!soundPreference()) return;
    const timer = setTimeout(() => setOn(true), 0);
    // quem já tinha ligado: o áudio destrava no primeiro toque em qualquer lugar
    const unlock = () => void unlockSound();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", unlock);
    };
  }, []);

  async function toggle() {
    const next = !on;
    setOn(next);
    setSoundPreference(next);
    if (!next) return;
    await unlockSound();
    playGoalSound(); // prévia, para o torcedor conferir o volume
  }

  const Icon = on ? Volume2 : VolumeX;
  return (
    <button type="button" aria-pressed={on} onClick={toggle} className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line bg-surface font-bold">
      <Icon aria-hidden className={`size-5 ${on ? "text-accent" : "text-muted"}`} />
      {on ? "Som do gol ligado" : "Ligar som do gol"}
    </button>
  );
}
