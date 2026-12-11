"use client";

import { useCallback, useEffect, useState } from "react";
import { Card } from "@/components/ui";
import { useNow } from "@/hooks/useNow";
import type { MatchData } from "@/lib/data/matches";
import { ensureFan } from "@/lib/fan/session";
import { createClient } from "@/lib/supabase/client";

type Average = { player_id: string; average: number; votes: number; is_best: boolean };

export function Ratings({ data }: { data: MatchData }) {
  const { match, lineups, events, players } = data;
  const [averages, setAverages] = useState<Average[]>([]);
  const [mine, setMine] = useState<Record<string, number>>({});
  const [message, setMessage] = useState("");
  const now = useNow(60000);
  const open = !!match.finished_at && now !== null && now < Date.parse(match.finished_at) + 48 * 3600000;

  const club = match.away.is_own_club ? match.away : match.home;
  const played = new Set([
    ...lineups.filter((l) => l.team_id === club.id && l.role === "titular").map((l) => l.player_id),
    ...events.filter((e) => e.type === "substituicao" && e.team_id === club.id).map((e) => e.player_in_id),
  ]);

  const load = useCallback(async () => {
    const db = createClient();
    const { data: result } = await db.rpc("get_match_ratings", { p_match: match.id });
    setAverages(result ?? []);
    const { data: { session } } = await db.auth.getSession();
    if (!session) return;
    const { data: votes } = await db.from("player_ratings").select("player_id, score").eq("match_id", match.id).eq("user_id", session.user.id);
    setMine(Object.fromEntries((votes ?? []).map((v) => [v.player_id, v.score])));
  }, [match.id]);

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  async function vote(playerId: string, score: number) {
    setMessage("");
    try {
      const { db } = await ensureFan();
      const { error } = await db.rpc("submit_rating", { p_match: match.id, p_player: playerId, p_score: score });
      if (error) throw new Error(error.message);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não deu para votar.");
    }
  }

  if (match.status !== "encerrado" || !played.size) return null;

  return (
    <Card>
      <h3 className="font-black">Notas da torcida</h3>
      <p className="mb-2 text-sm text-muted">{open ? "Dê de 0 a 10 para quem atuou." : "Notas encerradas."}</p>
      {message && <p role="alert" className="mb-2 text-sm font-bold text-live">{message}</p>}
      <ul className="divide-y divide-line">
        {players.filter((p) => played.has(p.id)).map((p) => {
          const avg = averages.find((a) => a.player_id === p.id);
          return (
            <li key={p.id} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{p.nickname}</p>
              </div>
              <span className="w-16 text-right text-sm">
                <strong className="text-lg">{avg ? Number(avg.average).toFixed(1) : "–"}</strong>
                <span className="block text-xs text-muted">{avg?.votes ?? 0} votos</span>
              </span>
              {open && (
                <select aria-label={`Sua nota para ${p.nickname}`} value={mine[p.id] ?? ""} onChange={(e) => e.target.value !== "" && vote(p.id, Number(e.target.value))} className="min-h-11 rounded-xl border border-line bg-bg px-2 font-bold">
                  <option value="">Nota</option>
                  {Array.from({ length: 11 }, (_, n) => <option key={n} value={n}>{n}</option>)}
                </select>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
