"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SharePrediction } from "@/components/fan/PredictionCard";
import { Card } from "@/components/ui";
import { useNow } from "@/hooks/useNow";
import type { MatchData } from "@/lib/data/matches";
import { ensureFan } from "@/lib/fan/session";
import { createClient } from "@/lib/supabase/client";

export function Prediction({ data }: { data: MatchData }) {
  const { match } = data;
  const [nickname, setNickname] = useState("");
  const [score, setScore] = useState<[number, number]>([0, 0]);
  const [saved, setSaved] = useState<[number, number] | null>(null);
  const [points, setPoints] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const now = useNow();
  const open = match.status === "pre_jogo" && now !== null && now < Date.parse(match.kickoff_at);

  useEffect(() => {
    const db = createClient();
    void (async () => {
      const { data: { session } } = await db.auth.getSession();
      if (!session) return;
      const [profile, mine] = await Promise.all([
        db.from("profiles").select("nickname").eq("id", session.user.id).maybeSingle(),
        db.from("predictions").select("*").eq("match_id", match.id).eq("user_id", session.user.id).maybeSingle(),
      ]);
      if (profile.data?.nickname) setNickname(profile.data.nickname);
      if (mine.data) {
        setScore([mine.data.home_goals, mine.data.away_goals]);
        setSaved([mine.data.home_goals, mine.data.away_goals]);
        setPoints(mine.data.points);
      }
    })();
  }, [match.id, match.status]);

  async function save() {
    setBusy(true);
    setMessage("");
    try {
      const { db } = await ensureFan(nickname.trim());
      const { error } = await db.rpc("submit_prediction", { p_match: match.id, p_home: score[0], p_away: score[1] });
      if (error) throw new Error(error.message);
      setSaved(score);
      setMessage("Palpite salvo!");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não deu para salvar.");
    } finally {
      setBusy(false);
    }
  }

  const stepper = (i: 0 | 1, team: string) => (
    <div className="flex flex-col items-center gap-2">
      <span className="text-sm font-bold">{team}</span>
      <button type="button" aria-label={`Mais um gol ${team}`} onClick={() => setScore((s) => (i ? [s[0], Math.min(s[1] + 1, 30)] : [Math.min(s[0] + 1, 30), s[1]]))} className="size-12 rounded-xl bg-surface-2 text-2xl font-black">+</button>
      <span className="text-4xl font-black tabular-nums">{score[i]}</span>
      <button type="button" aria-label={`Menos um gol ${team}`} onClick={() => setScore((s) => (i ? [s[0], Math.max(s[1] - 1, 0)] : [Math.max(s[0] - 1, 0), s[1]]))} className="size-12 rounded-xl bg-surface-2 text-2xl font-black">−</button>
    </div>
  );

  return (
    <Card>
      <h3 className="font-black">Bolão da torcida</h3>
      {open ? (
        <>
          <div className="my-3 flex justify-around">{stepper(0, match.home.short_name)}{stepper(1, match.away.short_name)}</div>
          <input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={30} placeholder="Seu apelido" aria-label="Seu apelido" className="mb-3 min-h-12 w-full rounded-xl border border-line bg-bg px-3" />
          <button type="button" onClick={save} disabled={busy || nickname.trim().length < 2} className="min-h-12 w-full rounded-xl bg-primary font-black text-black disabled:opacity-50">
            {saved ? "Atualizar palpite" : "Cravar placar"}
          </button>
        </>
      ) : saved ? (
        <p className="mt-2">Seu palpite: <strong>{saved[0]} x {saved[1]}</strong>{points !== null && <span className="text-accent"> · {points} pontos</span>}</p>
      ) : (
        <p className="mt-2 text-muted">Palpites encerrados.</p>
      )}
      {message && <p role="status" className="mt-2 text-sm font-bold">{message}</p>}
      {saved && match.status === "pre_jogo" && <SharePrediction match={match} nickname={nickname.trim()} score={saved} />}
      <Link href="/bolao" className="mt-3 block text-sm font-bold text-accent underline">Ver ranking</Link>
    </Card>
  );
}
