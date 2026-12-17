/** Aparece na hora ao trocar de aba, enquanto os dados chegam. */
export default function Loading() {
  return (
    <div role="status" aria-label="Carregando" className="space-y-4 motion-safe:animate-pulse">
      <div className="h-9 w-40 rounded-lg bg-surface-2" />
      <div className="flex gap-2">
        {[0, 1, 2].map((i) => <div key={i} className="h-11 w-24 rounded-full bg-surface-2" />)}
      </div>
      {[0, 1, 2].map((i) => <div key={i} className="h-36 rounded-2xl border border-line bg-surface" />)}
    </div>
  );
}
