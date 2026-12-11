"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Enums } from "@/types/database";

const roles: [Enums<"user_role">, string][] = [["mesario", "Mesário"], ["redator", "Redator"], ["admin", "Admin"], ["torcedor", "Remover acesso"]];

export function Team() {
  const [staff, setStaff] = useState<{ user_id: string; email: string; role: Enums<"user_role"> }[]>([]);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await createClient().rpc("admin_list_staff");
    if (error) return setMessage("Rode o arquivo supabase/03_equipe.sql no Supabase.");
    setStaff(data);
  }, []);
  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const { error } = await createClient().rpc("admin_set_role", { p_email: String(form.get("email")), p_role: form.get("role") as Enums<"user_role"> });
    setMessage(error ? error.message : "Acesso atualizado.");
    await load();
  }

  const input = "min-h-12 w-full rounded-xl border border-line bg-surface px-3";
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Crie o usuário em Supabase &gt; Authentication &gt; Users e defina o papel aqui.</p>
      <form onSubmit={submit} className="space-y-2">
        <input name="email" type="email" required placeholder="E-mail do usuário" aria-label="E-mail" className={input} />
        <select name="role" aria-label="Papel" className={input}>{roles.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <button className="min-h-12 w-full rounded-xl bg-primary font-black text-black">Aplicar</button>
      </form>
      {message && <p role="status" className="font-bold">{message}</p>}
      <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
        {staff.map((s) => <li key={s.user_id} className="flex justify-between gap-2 p-3 text-sm"><span className="truncate">{s.email}</span><strong>{roles.find(([v]) => v === s.role)?.[1]}</strong></li>)}
      </ul>
    </div>
  );
}
