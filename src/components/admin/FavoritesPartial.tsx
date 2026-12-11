"use client";

import { useCallback, useEffect, useState } from "react";
import { Avatar } from "@/components/content/PlayerList";
import { Card, EmptyState } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/types/database";
import { Sheet } from "./Sheet";

type Row = { player_id: string; fans: number };

export function FavoritesPartial() {
  const [rows, setRows] = useState<Row[]>([]);
  const [players, setPlayers] = useState<Tables<"players">[]>([]);
  const [season, setSeason] = useState<number | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const db = createClient();
    const [partial, open, squad] = await Promise.all([
      db.rpc("get_favorite_partial"),
      db.from("fan_seasons").select("season").is("closed_at", null).maybeSingle(),
      db.from("players").select("*"),
    ]);
    const failed = partial.error ?? open.error ?? squad.error;
    if (failed) return setMessage(failed.message);
    setRows(partial.data ?? []);
    setSeason(open.data?.season ?? null);
    setPlayers(squad.data ?? []);
  }, []);

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  async function close() {
    const { data, error } = await createClient().rpc("close_fan_season");
    setConfirm(false);
    setMessage(error ? error.message : `Temporada ${data} encerrada. O resultado já está no Elenco.`);
    await load();
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Temporada {season ?? "—"} · só o administrador vê esta parcial.</p>
      {message && <p role="status" className="rounded-xl border border-line bg-surface p-3 font-bold">{message}</p>}
      {rows.length ? (
        <Card>
          <ol className="divide-y divide-line">
            {rows.map((r, i) => {
              const p = players.find((x) => x.id === r.player_id);
              return (
                <li key={r.player_id} className="flex items-center gap-3 py-2">
                  <span className="w-6 font-black text-accent">{i + 1}</span>
                  <Avatar url={p?.photo_url ?? null} number={p?.shirt_number ?? null} />
                  <span className="flex-1 font-bold">{p?.nickname}</span>
                  <span className="tabular-nums"><strong className="text-xl">{r.fans}</strong> <span className="text-xs text-muted">torcedor(es)</span></span>
                </li>
              );
            })}
          </ol>
        </Card>
      ) : (
        <EmptyState title="Ninguém favoritou ainda" text="A parcial aparece aqui." />
      )}
      <button type="button" onClick={() => setConfirm(true)} className="min-h-14 w-full rounded-2xl bg-primary font-black text-black">
        Encerrar temporada e divulgar
      </button>
      {confirm && (
        <Sheet title={`Encerrar a temporada ${season}?`} onClose={() => setConfirm(false)}>
          <p className="mb-3">A torcida passa a ver os preferidos de {season}, e as estrelas começam do zero. Não dá para desfazer pelo app.</p>
          <button type="button" onClick={close} className="min-h-14 w-full rounded-2xl bg-live font-black text-black">Sim, encerrar e divulgar</button>
        </Sheet>
      )}
    </div>
  );
}
