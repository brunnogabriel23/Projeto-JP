"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isSupabaseConfigured) return setError("Falta conectar o Supabase.");
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const { error: failure } = await createClient().auth.signInWithPassword({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    setBusy(false);
    if (failure) return setError("E-mail ou senha incorretos.");
    router.replace("/admin");
    router.refresh();
  }

  const input = "min-h-12 w-full rounded-xl border border-line bg-surface px-3";
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-black">Área do clube</h1>
      <form onSubmit={submit} className="space-y-3">
        <input name="email" type="email" required autoComplete="username" placeholder="E-mail" aria-label="E-mail" className={input} />
        <input name="password" type="password" required autoComplete="current-password" placeholder="Senha" aria-label="Senha" className={input} />
        <button disabled={busy} className="min-h-12 w-full rounded-xl bg-primary font-black text-black disabled:opacity-50">Entrar</button>
      </form>
      {error && <p role="alert" className="font-bold text-live">{error}</p>}
    </main>
  );
}
