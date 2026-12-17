"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { changeMode, readMode, type Mode } from "@/lib/theme";

const options: [Mode, string][] = [
  ["auto", "Automático"],
  ["light", "Claro"],
  ["dark", "Escuro"],
];

export function ThemeSelector() {
  const [mode, setMode] = useState<Mode | null>(null);
  useEffect(() => setMode(readMode()), []);

  return (
    <div role="group" aria-label="Tema" className="grid grid-cols-3 gap-2">
      {options.map(([m, label]) => (
        <button
          key={m}
          type="button"
          aria-pressed={mode === m}
          onClick={() => mode !== m && void changeMode(m, () => flushSync(() => setMode(m)))}
          className={`min-h-11 rounded-full px-2 text-sm font-bold ${mode === m ? "bg-primary text-black" : "border border-line bg-surface-2 text-muted"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
