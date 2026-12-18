"use client";

import { useState } from "react";
import type { MatchData } from "@/lib/data/matches";
import { createClient } from "@/lib/supabase/client";
import { formations } from "@/lib/utils/formations";

export function LineupEditor({ data, clubId, onDone }: { data: MatchData; clubId: string; onDone: () => void }) {
  const { match, lineups, players } = data;
  const home = clubId === match.home_team_id;
  const saved = lineups.filter((l) => l.team_id === clubId);
  const [formation, setFormation] = useState((home ? match.home_formation : match.away_formation) ?? "4-3-3");
  const [slots, setSlots] = useState<string[]>(() => Array.from({ length: 11 }, (_, i) => saved.find((l) => l.formation_slot === i + 1)?.player_id ?? ""));
  const [bench, setBench] = useState<string[]>(() => saved.filter((l) => l.role === "reserva").map((l) => l.player_id));
  const [captain, setCaptain] = useState(saved.find((l) => l.is_captain)?.player_id ?? "");
  const [coach, setCoach] = useState(match.coach_name ?? "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  // 11 vagas, ou 9 nos esquemas de Fut 9
  const count = formations[formation]?.length ?? 11;
  const visible = slots.slice(0, count);
  const squad = players.filter((p) => p.team_id === clubId && (p.active || saved.some((l) => l.player_id === p.id)));
  const label = (id: string) => {
    const p = squad.find((x) => x.id === id);
    return p ? `${p.shirt_number ?? "-"} · ${p.nickname}` : "";
  };

  async function save() {
    setBusy(true);
    setMessage("");
    const db = createClient();
    const starters = visible.flatMap((id, i) => (id ? [{ match_id: match.id, team_id: clubId, player_id: id, role: "titular" as const, formation_slot: i + 1, is_captain: id === captain }] : []));
    const reserves = bench.filter((id) => !visible.includes(id)).map((id) => ({ match_id: match.id, team_id: clubId, player_id: id, role: "reserva" as const, formation_slot: null, is_captain: false }));
    const details = home ? { home_formation: formation, coach_name: coach || null } : { away_formation: formation, coach_name: coach || null };

    const removed = await db.from("match_lineups").delete().eq("match_id", match.id).eq("team_id", clubId);
    const added = removed.error || !(starters.length + reserves.length) ? removed : await db.from("match_lineups").insert([...starters, ...reserves]);
    const updated = added.error ? added : await db.from("matches").update(details).eq("id", match.id);
    setBusy(false);
    if (updated.error) return setMessage(`Não salvou: ${updated.error.message}`);
    onDone();
  }

  function changeFormation(next: string) {
    const size = formations[next]?.length ?? 11;
    setFormation(next);
    // vagas além do esquema ficam vazias e quem estava nelas volta para os reservas
    setSlots((s) => s.map((v, i) => (i < size ? v : "")));
    if (captain && !slots.slice(0, size).includes(captain)) setCaptain("");
  }

  const select = "min-h-12 w-full rounded-xl border border-line bg-bg px-3";
  return (
    <div className="space-y-3">
      <label className="block text-sm font-bold">Esquema
        <select value={formation} onChange={(e) => changeFormation(e.target.value)} className={select}>
          {Object.entries(formations).map(([f, spots]) => <option key={f} value={f}>{spots.length === 9 ? `${f} · Fut 9` : f}</option>)}
        </select>
      </label>
      <label className="block text-sm font-bold">Técnico
        <input value={coach} onChange={(e) => setCoach(e.target.value)} className={select} />
      </label>
      <p className="text-sm text-muted">Titulares: vaga 1 é o goleiro, depois da defesa para o ataque, da esquerda para a direita.</p>
      {visible.map((value, i) => (
        <label key={i} className="grid grid-cols-[2rem_1fr] items-center gap-2 font-black">
          {i + 1}
          <select value={value} onChange={(e) => setSlots((s) => s.map((v, j) => (j === i ? e.target.value : v === e.target.value ? "" : v)))} className={select}>
            <option value="">— vazio —</option>
            {squad.map((p) => <option key={p.id} value={p.id}>{label(p.id)}</option>)}
          </select>
        </label>
      ))}
      <label className="block text-sm font-bold">Capitão
        <select value={captain} onChange={(e) => setCaptain(e.target.value)} className={select}>
          <option value="">—</option>
          {visible.filter(Boolean).map((id) => <option key={id} value={id}>{label(id)}</option>)}
        </select>
      </label>
      <fieldset>
        <legend className="mb-2 text-sm font-bold">Reservas</legend>
        <div className="grid grid-cols-2 gap-2">
          {squad.filter((p) => !visible.includes(p.id)).map((p) => (
            <label key={p.id} className="flex min-h-12 items-center gap-2 rounded-xl border border-line px-2 text-sm">
              <input type="checkbox" className="size-5 accent-primary" checked={bench.includes(p.id)} onChange={(e) => setBench((b) => (e.target.checked ? [...b, p.id] : b.filter((x) => x !== p.id)))} />
              {label(p.id)}
            </label>
          ))}
        </div>
      </fieldset>
      {message && <p role="alert" className="font-bold text-live">{message}</p>}
      <button type="button" disabled={busy} onClick={save} className="min-h-14 w-full rounded-xl bg-primary font-black text-black disabled:opacity-50">Salvar escalação</button>
    </div>
  );
}
