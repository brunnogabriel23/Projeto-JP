"use client";

import { Check, Trophy } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Avatar } from "@/components/content/PlayerList";
import { Card } from "@/components/ui";
import { ensureFan } from "@/lib/fan/session";
import { createClient } from "@/lib/supabase/client";

type Player = { id: string; nickname: string; photo_url: string | null; shirt_number: number | null };
type Candidate = Player & { games: number; goals: number };
type State =
  | { kind: "open"; candidates: Candidate[]; mine: string | null; partial: { player_id: string; votes: number }[] }
  | { kind: "winner"; month: string; winners: Player[] }
  | null;

const TZ = "America/Sao_Paulo";
const monthName = (month: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "long" }).format(new Date(`${month}T12:00:00Z`));

/** Hoje em Brasília e o 1º dia do mês anterior (o mês votado). */
function calendar() {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date()); // 2026-12-18
  const [y, m, d] = today.split("-").map(Number);
  const prev = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 10);
  return { day: d, prev };
}

/** Votação do Jogador do mês (dias 1 a 5) e, depois, o vencedor até o dia 20. */
export function PlayerOfMonth() {
  const [state, setState] = useState<State>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [{ day, prev }] = useState(calendar);

  const load = useCallback(async () => {
    const db = createClient();
    try {
      if (day <= 5) {
        const candidates = await db.rpc("get_pom_candidates", { p_month: prev });
        if (candidates.error) throw candidates.error;
        if (!candidates.data?.length) return setState(null);
        const [players, partial, session] = await Promise.all([
          db.from("players").select("id, nickname, photo_url, shirt_number").in("id", candidates.data.map((c) => c.player_id)),
          db.rpc("get_pom_votes", { p_month: prev }),
          db.auth.getSession(),
        ]);
        if (players.error) throw players.error;
        let mine: string | null = null;
        const user = session.data.session?.user.id;
        if (user) {
          const vote = await db.from("player_of_month_votes").select("player_id").eq("month", prev).eq("user_id", user).maybeSingle();
          mine = vote.data?.player_id ?? null;
        }
        const list = candidates.data
          .flatMap((c) => {
            const p = players.data.find((x) => x.id === c.player_id);
            return p ? [{ ...p, games: Number(c.games), goals: Number(c.goals) }] : [];
          })
          .sort((a, b) => b.goals - a.goals || b.games - a.games || a.nickname.localeCompare(b.nickname));
        setState({ kind: "open", candidates: list, mine, partial: partial.data ?? [] });
        setSelected((s) => s ?? mine);
      } else if (day <= 20) {
        const winners = await db.rpc("get_pom_winners");
        if (winners.error) throw winners.error;
        const last = (winners.data ?? []).filter((w) => w.month === prev);
        if (!last.length) return setState(null);
        const players = await db.from("players").select("id, nickname, photo_url, shirt_number").in("id", last.map((w) => w.player_id));
        if (players.error) throw players.error;
        const chosen = players.data.filter((p) => last.some((w) => w.player_id === p.id));
        setState(chosen.length ? { kind: "winner", month: prev, winners: chosen } : null);
      }
    } catch (error) {
      console.error(error);
      setState(null);
    }
  }, [day, prev]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    return () => clearTimeout(first);
  }, [load]);

  async function vote() {
    if (!selected) return;
    setBusy(true);
    setMessage("");
    try {
      const { db } = await ensureFan();
      const { error } = await db.rpc("vote_player_of_month", { p_month: prev, p_player: selected });
      if (error) throw new Error(error.message === "Votação fechada" ? "A votação já fechou." : "Não deu para votar. Tente de novo.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não deu para votar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  if (!state) return null;

  if (state.kind === "winner") {
    return (
      <Card>
        <p className="flex items-center gap-2 font-black">
          <Trophy aria-hidden className="size-5 text-accent" /> Jogador do mês · {monthName(state.month)}
        </p>
        <ul className="mt-3 space-y-2">
          {state.winners.map((p) => (
            <li key={p.id}>
              <Link href={`/elenco/${p.id}`} className="flex min-h-14 items-center gap-3 rounded-xl bg-surface-2 px-3">
                <Avatar url={p.photo_url} number={p.shirt_number} size={44} />
                <span className="flex-1 text-lg font-black">{p.nickname}</span>
                <Trophy aria-hidden className="size-6 text-accent" />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    );
  }

  const mine = state.candidates.find((p) => p.id === state.mine);
  const votes = (id: string) => Number(state.partial.find((v) => v.player_id === id)?.votes ?? 0);
  return (
    <Card>
      <p className="flex items-center gap-2 font-black">
        <Trophy aria-hidden className="size-5 text-accent" /> Jogador do mês · {monthName(prev)}
      </p>
      <p className="mb-3 mt-1 text-sm text-muted">{mine ? `Seu voto: ${mine.nickname} — você pode trocar até o dia 5` : "Vote até o dia 5"}</p>
      {state.partial.length > 0 && <p className="mb-2 text-xs font-black uppercase text-accent">Parcial (só admin)</p>}
      {message && <p role="alert" className="mb-3 text-sm font-bold text-live">{message}</p>}
      <ul className="space-y-2">
        {state.candidates.map((p) => (
          <li key={p.id}>
            <button type="button" disabled={busy} aria-pressed={selected === p.id} onClick={() => setSelected(p.id)} className={`flex min-h-14 w-full items-center gap-3 rounded-xl border px-3 text-left ${selected === p.id ? "border-primary" : "border-line"} bg-surface-2`}>
              <Avatar url={p.photo_url} number={p.shirt_number} size={40} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{p.nickname}</span>
                <span className="block text-xs text-muted">{p.games} {p.games === 1 ? "jogo" : "jogos"} · {p.goals} {p.goals === 1 ? "gol" : "gols"}</span>
              </span>
              {state.partial.length > 0 && <span className="font-black tabular-nums">{votes(p.id)}</span>}
              {state.mine === p.id && <Check aria-hidden className="size-5 text-accent" />}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" disabled={busy || !selected || selected === state.mine} onClick={vote} className="mt-3 min-h-12 w-full rounded-xl bg-primary font-black text-black disabled:opacity-50">
        {busy ? "Enviando..." : "Votar"}
      </button>
    </Card>
  );
}
