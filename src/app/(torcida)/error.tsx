"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="py-10 text-center">
      <p className="text-lg font-bold">Não deu para carregar</p>
      <p className="mb-4 text-muted">Confira a conexão e tente de novo.</p>
      <button type="button" onClick={reset} className="min-h-12 rounded-xl bg-primary px-6 font-black text-black">Tentar de novo</button>
    </div>
  );
}
