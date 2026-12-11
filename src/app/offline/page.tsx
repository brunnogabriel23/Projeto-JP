import { WifiOff } from "lucide-react";

export const metadata = { title: "Sem conexão" };

// Sem JavaScript de propósito: precisa funcionar só com o HTML em cache.
export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <WifiOff aria-hidden className="size-12 text-accent" />
      <h1 className="text-2xl font-bold">Sem conexão</h1>
      <p className="text-muted">O sinal caiu. Quando voltar, tente de novo.</p>
      <a href="/" className="rounded-xl bg-primary px-6 py-3 font-bold text-black">Tentar de novo</a>
    </main>
  );
}
