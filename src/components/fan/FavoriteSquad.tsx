"use client";

import { Star } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/content/PlayerList";
import { Card, EmptyState } from "@/components/ui";
import { ensureFan } from "@/lib/fan/session";
import { createClient } from "@/lib/supabase/client";
import { positionLabel } from "@/lib/utils/labels";
import type { Tables } from "@/types/database";

const order = ["atacante", "meia", "volante", "lateral", "zagueiro", "goleiro"] as const;
const group = { atacante: "Atacantes", meia: "Meias", volante: "Volantes", lateral: "Laterais", zagueiro: "Zagueiros", goleiro: "Goleiros" };

/** Elenco por posição, com a estrela de favorito. */
export function FavoriteSquad({ players }: { players: Tables<"players">[] }) {
  const [mine, setMine] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const db = createClient();
    void (async () => {
      const { data: { session } } = await db.auth.getSession();
      if (!session) return;
      const [open, rows] = await Promise.all([
        db.from("fan_seasons").select("season").is("closed_at", null).maybeSingle(),
        db.from("player_favorites").select("season, player_id").eq("user_id", session.user.id),
      ]);
      setMine(new Set((rows.data ?? []).filter((r) => r.season === open.data?.season).map((r) => r.player_id)));
    })();
  }, []);

  async function toggle(id: string) {
    setBusy(id);
    setMessage("");
    try {
      const { db } = await ensureFan();
      const { data: on, error } = await db.rpc("toggle_favorite", { p_player: id });
      if (error) throw new Error(error.message);
      setMine((current) => {
        const next = new Set(current);
        if (on) next.add(id);
        else next.delete(id);
        return next;
      });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não deu para favoritar.");
    } finally {
      setBusy("");
    }
  }

  if (!players.length) return <EmptyState title="Elenco não cadastrado" text="Os jogadores aparecem aqui." />;

  return (
    <>
      <p className="text-center text-sm text-muted">Toque na estrela dos seus favoritos. O resultado da torcida sai no fim da temporada.</p>
      {message && <p role="alert" className="text-center text-sm font-bold text-live">{message}</p>}
      {[...order, null].map((position) => {
        const list = players.filter((p) => p.position === position);
        if (!list.length) return null;
        return (
          <Card key={position ?? "outros"}>
            <h2 className="mb-1 font-black">{position ? group[position] : "Outros jogadores"}</h2>
            <ul className="divide-y divide-line">
              {list.map((p) => (
                <li key={p.id} className="flex items-center gap-2">
                  <Link href={`/elenco/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3 py-3">
                    <Avatar url={p.photo_url} number={p.shirt_number} size={52} />
                    <span className="min-w-0">
                      <span className="block truncate text-lg">{p.nickname}</span>
                      <span className="text-sm text-muted">{p.shirt_number} · {p.position ? positionLabel[p.position] : "Jogador"}</span>
                    </span>
                  </Link>
                  <button type="button" onClick={() => toggle(p.id)} disabled={busy === p.id} aria-pressed={mine.has(p.id)} aria-label={`Favoritar ${p.nickname}`} className="flex size-12 shrink-0 items-center justify-center">
                    <Star aria-hidden className={`size-7 ${mine.has(p.id) ? "fill-amber-400 text-amber-400" : "text-muted"}`} />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
    </>
  );
}
