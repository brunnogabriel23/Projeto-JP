"use client";

import { Check, Trophy } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Sheet } from "@/components/admin/Sheet";
import { Card } from "@/components/ui";
import { useNow } from "@/hooks/useNow";
import type { MatchData } from "@/lib/data/matches";
import { ensureFan } from "@/lib/fan/session";
import { createClient } from "@/lib/supabase/client";

type Tally = { player_id: string; votes: number };

/** Abre sozinha quando o jogo acaba; fica disponível por 48h e depois mostra o craque. */
export function BestPlayerVote({ data }: { data: MatchData }) {
  const { match, lineups, events, players } = data;
  const finished = match.status === "encerrado";
  const now = useNow(60000);
  const open = finished && !!match.finished_at && now !== null && now < Date.parse(match.finished_at) + 48 * 3600000;

  const [tally, setTally] = useState<Tally[]>([]);
  const [mine, setMine] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const key = `jp-craque-${match.id}`;

  const club = match.away.is_own_club ? match.away : match.home;
  const played = new Set([
    ...lineups.filter((l) => l.team_id === club.id && l.role === "titular").map((l) => l.player_id),
    ...events.filter((e) => e.type === "substituicao" && e.team_id === club.id).map((e) => e.player_in_id),
  ]);
  const candidates = players.filter((p) => played.has(p.id));

  const load = useCallback(async () => {
    const db = createClient();
    const { data: result, error } = await db.rpc("get_best_player_votes", { p_match: match.id });
    if (error) return console.error(error);
    setTally(result ?? []);
    const { data: { session } } = await db.auth.getSession();
    if (session) {
      const { data: vote } = await db.from("best_player_votes").select("player_id").eq("match_id", match.id).eq("user_id", session.user.id).maybeSingle();
      setMine(vote?.player_id ?? null);
    }
    setLoaded(true);
  }, [match.id]);

  useEffect(() => {
    if (!finished) return;
    const first = setTimeout(() => {
      try {
        setDismissed(localStorage.getItem(key) === "visto");
      } catch {}
      void load();
    }, 0);
    const timer = setInterval(load, 20000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [finished, key, load]);

  const popup = sheet || (open && loaded && !mine && !dismissed);

  function close() {
    setSheet(false);
    setDismissed(true);
    try {
      localStorage.setItem(key, "visto");
    } catch {}
  }

  async function vote(playerId: string) {
    setBusy(true);
    setMessage("");
    try {
      const { db } = await ensureFan();
      const { error } = await db.rpc("vote_best_player", { p_match: match.id, p_player: playerId });
      if (error) throw new Error(error.message);
      setMine(playerId);
      setSheet(true); // mostra a parcial
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não deu para votar.");
    } finally {
      setBusy(false);
    }
  }

  if (!finished || !loaded || !candidates.length) return null;

  const total = tally.reduce((sum, t) => sum + Number(t.votes), 0);
  const votesFor = (id: string) => Number(tally.find((t) => t.player_id === id)?.votes ?? 0);
  const top = Math.max(0, ...candidates.map((p) => votesFor(p.id)));
  const best = candidates.filter((p) => top > 0 && votesFor(p.id) === top).map((p) => p.nickname);
  const showResult = !!mine || !open;

  return (
    <>
      <Card>
        <p className="flex items-center gap-2 font-black">
          <Trophy aria-hidden className="size-5 text-accent" /> {open ? "Melhor jogador da partida" : "Craque do Jogo"}
        </p>
        <p className="mb-3 mt-1 text-sm text-muted">
          {open ? (mine ? `Seu voto: ${candidates.find((p) => p.id === mine)?.nickname}` : "A votação está aberta.") : best.length ? `${best.join(" e ")} · ${total} voto(s) no total` : "Ninguém votou neste jogo."}
        </p>
        {open && (
          <button type="button" onClick={() => setSheet(true)} className="min-h-12 w-full rounded-xl bg-primary font-black text-black">
            {mine ? "Ver parcial ou trocar voto" : "Votar agora"}
          </button>
        )}
      </Card>

      {popup && open && (
        <Sheet title="Quem foi o craque do jogo?" onClose={close}>
          <p className="mb-3 text-sm text-muted">{mine ? `Voto registrado! ${total} voto(s) até agora. Toque em outro nome para trocar.` : "Toque no nome para votar."}</p>
          {message && <p role="alert" className="mb-3 text-sm font-bold text-live">{message}</p>}
          <ul className="space-y-2">
            {candidates.map((p) => {
              const percent = total ? Math.round((votesFor(p.id) * 100) / total) : 0;
              return (
                <li key={p.id}>
                  <button type="button" disabled={busy} aria-pressed={mine === p.id} onClick={() => vote(p.id)} className={`relative flex min-h-12 w-full items-center gap-3 overflow-hidden rounded-xl border px-3 text-left font-bold ${mine === p.id ? "border-primary" : "border-line"} bg-surface-2`}>
                    {showResult && <span aria-hidden className="absolute inset-y-0 left-0 bg-primary/25" style={{ width: `${percent}%` }} />}
                    <span className="relative w-7 text-center text-accent">{p.shirt_number}</span>
                    <span className="relative flex-1">{p.nickname}</span>
                    {mine === p.id && <Check aria-hidden className="relative size-5 text-accent" />}
                    {showResult && <span className="relative tabular-nums">{percent}%</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </Sheet>
      )}
    </>
  );
}
