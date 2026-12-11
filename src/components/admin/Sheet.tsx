"use client";

import { X } from "lucide-react";

/** Painel que sobe de baixo, ao alcance do polegar. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/80" role="dialog" aria-modal="true" aria-label={title}>
      <div className="mx-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border-t-4 border-primary bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-black">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Fechar" className="flex size-12 items-center justify-center rounded-xl bg-surface-2"><X /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
