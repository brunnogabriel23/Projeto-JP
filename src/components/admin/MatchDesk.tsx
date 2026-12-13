"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { eventLabel } from "@/components/match/Timeline";
import { useEventQueue, type NewEvent } from "@/hooks/useEventQueue";
import { useLiveMatch } from "@/hooks/useLiveMatch";
import { useNow } from "@/hooks/useNow";
import { type MatchData, sortEvents } from "@/lib/data/matches";
import { createClient } from "@/lib/supabase/client";
import { currentMinute, isLive, minuteText, statusLabel, type MatchStatus } from "@/lib/utils/clock";
import type { Database, Tables } from "@/types/database";
import { LineupEditor } from "./LineupEditor";
import { Sheet } from "./Sheet";

type Flow =
  | { kind: "gol"; scorer?: string }
  | { kind: "gol_adv" | "lance" | "encerrar" | "escalacao" | "midia" }
  | { kind: "card"; type: Tables<"match_events">["type"] }
  | { kind: "jogador"; type: Tables<"match_events">["type"] }
  | { kind: "sub"; out?: string };

type Stat = "shots" | "shots_on_target" | "corners" | "fouls" | "offsides";

const stats: [Stat, string][] = [
  ["shots_on_target", "Chute no gol"],
  ["shots", "Chute pra fora"],
  ["corners", "Escanteio"],
  ["fouls", "Falta"],
  ["offsides", "Impedimento"],
];

const big = "min-h-16 rounded-2xl px-3 text-base font-black leading-tight disabled:opacity-40";

export function MatchDesk({ initial }: { initial: MatchData }) {
  const { data, connected, refresh } = useLiveMatch(initial);
  const { match, lineups, events, players } = data;
  const club = match.away.is_own_club ? match.away : match.home;
  const rival = club.id === match.home.id ? match.away : match.home;
  const half = match.competition?.half_minutes ?? 45;
  const [flow, setFlow] = useState<Flow | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const now = useNow(1000);
  const clock = now ? currentMinute(match, half, now) : null;

  const notify = useCallback(() => {
    // o servidor decide o que há para enviar; falha aqui não afeta o jogo
    void fetch("/api/push/dispatch", { method: "POST" }).catch(() => {});
  }, []);
  const sent = useCallback(() => {
    void refresh();
    notify();
  }, [refresh, notify]);
  const queue = useEventQueue(match.id, sent, setError);

  // quem está em campo agora
  const out = new Set(events.filter((e) => e.type === "substituicao").map((e) => e.player_out_id));
  const sentOff = new Set(events.filter((e) => e.type === "cartao_vermelho" || e.type === "segundo_amarelo").map((e) => e.player_id));
  const entered = new Set(events.filter((e) => e.type === "substituicao").map((e) => e.player_in_id));
  const mine = lineups.filter((l) => l.team_id === club.id);
  const squad = players.filter((p) => p.team_id === club.id);
  const inLineup = (id: string) => mine.some((l) => l.player_id === id);
  const onPitch = squad.filter((p) => !out.has(p.id) && !sentOff.has(p.id) && (entered.has(p.id) || mine.some((l) => l.player_id === p.id && l.role === "titular")));
  const bench = squad.filter((p) => !entered.has(p.id) && !out.has(p.id) && mine.some((l) => l.player_id === p.id && l.role === "reserva"));
  const anyone = squad.filter((p) => p.active || inLineup(p.id));
  // quem já saiu (substituído) continua no banco e pode levar cartão
  const gone = squad.filter((p) => out.has(p.id) && !sentOff.has(p.id));

  function record(event: Omit<NewEvent, "match_id">, message: string) {
    setError("");
    queue.add({ match_id: match.id, period: match.status, ...event }, clock);
    setFlow(null);
    setToast(message);
    navigator.vibrate?.(60);
    setTimeout(() => setToast(""), 2500);
  }

  async function update(changes: Database["public"]["Tables"]["matches"]["Update"]) {
    setError("");
    const { error: failure } = await createClient().from("matches").update(changes).eq("id", match.id);
    if (failure) return setError(`Não salvou: ${failure.message || "sem conexão"}`);
    setFlow(null);
    sent();
  }
  const setStatus = (status: MatchStatus) => update({ status });

  async function stat(teamId: string, key: Stat, delta: 1 | -1) {
    setError("");
    const db = createClient();
    const call = (p_stat: string) => db.rpc("register_stat", { p_match: match.id, p_team: teamId, p_stat, p_delta: delta });
    let result = await call(key);
    if (!result.error && key === "shots_on_target") result = await call("shots"); // chute no gol também é finalização
    if (result.error) return setError("Estatística não salva. Confira o sinal.");
    navigator.vibrate?.(30);
    void refresh();
  }

  async function possession(value: number) {
    const { error: failure } = await createClient().from("match_stats").upsert([
      { match_id: match.id, team_id: match.home_team_id, possession: value },
      { match_id: match.id, team_id: match.away_team_id, possession: 100 - value },
    ]);
    if (failure) setError("Posse não salva.");
    else void refresh();
  }

  async function remove(id: string) {
    const { error: failure } = await createClient().from("match_events").delete().eq("id", id);
    if (failure) setError("Não deu para apagar.");
    else void refresh();
  }

  const picker = (list: typeof squad, onPick: (id: string) => void, none?: { label: string; onPick: () => void }) => {
    const shown = list.length ? list : anyone;
    return (
      <>
        {none && <button type="button" onClick={none.onPick} className={`${big} mb-2 w-full bg-white text-black`}>{none.label}</button>}
        <div className="grid grid-cols-2 gap-2">
          {shown.map((p) => (
            <button key={p.id} type="button" onClick={() => onPick(p.id)} className={`${big} flex items-center gap-2 bg-surface-2 text-left`}>
              <span className="w-8 shrink-0 text-xl text-accent">{p.shirt_number}</span>{p.nickname}
            </button>
          ))}
        </div>
      </>
    );
  };

  // "chute pra fora" é o total de finalizações menos as que foram no gol
  const count = (teamId: string, key: Stat) => {
    const row = data.stats.find((s) => s.team_id === teamId);
    return key === "shots" ? (row?.shots ?? 0) - (row?.shots_on_target ?? 0) : (row?.[key] ?? 0);
  };

  const live = isLive(match.status);
  const firstHalf = match.status === "primeiro_tempo";
  const secondHalf = match.status === "segundo_tempo" || match.status === "acrescimos";
  const shootout = match.status === "penaltis";
  const homeStat = data.stats.find((s) => s.team_id === match.home_team_id);

  return (
    <div className="space-y-4">
      <section className="sticky top-0 z-30 rounded-2xl border border-line bg-surface p-3 text-center">
        <p className={`text-sm font-black uppercase ${live ? "text-live" : "text-accent"}`}>
          {statusLabel[match.status]} {clock && minuteText(clock.minute, clock.stoppage)}
        </p>
        <p className="text-3xl font-black tabular-nums">{match.home.short_name} {match.home_score} - {match.away_score} {match.away.short_name}</p>
        {shootout && <p className="font-bold">Pênaltis {match.home_penalties ?? 0} - {match.away_penalties ?? 0}</p>}
        {!connected && <p className="text-xs font-bold text-accent">Sem tempo real: reconectando</p>}
        {queue.pending > 0 && (
          <button type="button" onClick={() => queue.flush()} className="mt-1 w-full rounded-lg bg-yellow-400 py-2 text-sm font-black text-black">
            {queue.pending} lance(s) aguardando sinal. Tocar para reenviar
          </button>
        )}
      </section>

      {error && <p role="alert" className="rounded-xl bg-live p-3 font-bold text-black">{error}</p>}
      {toast && <p role="status" className="fixed inset-x-3 bottom-4 z-40 rounded-xl bg-white p-4 text-center font-black text-black">{toast}</p>}

      <section className="grid grid-cols-2 gap-2">
        {(match.status === "pre_jogo" || match.status === "adiado") && (
          <>
            <button type="button" onClick={() => setFlow({ kind: "escalacao" })} className={`${big} border border-line bg-surface`}>Escalação{mine.length ? ` (${mine.length})` : ""}</button>
            <button type="button" onClick={() => setStatus("primeiro_tempo")} className={`${big} bg-primary text-black`}>Iniciar 1º Tempo</button>
          </>
        )}
        {firstHalf && <button type="button" onClick={() => setStatus("intervalo")} className={`${big} col-span-2 bg-white text-black`}>Intervalo</button>}
        {match.status === "intervalo" && <button type="button" onClick={() => setStatus("segundo_tempo")} className={`${big} col-span-2 bg-primary text-black`}>Iniciar 2º Tempo</button>}
        {(firstHalf || secondHalf) && (
          <div className="col-span-2 flex items-center gap-1">
            <span className="text-sm font-bold">Acréscimos</span>
            {[1, 2, 3, 4, 5, 6].map((n) => {
              const on = (firstHalf ? match.first_half_stoppage : match.second_half_stoppage) === n;
              return (
                <button key={n} type="button" onClick={() => update(firstHalf ? { first_half_stoppage: n } : { second_half_stoppage: n, status: "acrescimos" })} className={`min-h-12 flex-1 rounded-xl font-black ${on ? "bg-primary text-black" : "bg-surface-2"}`}>+{n}</button>
              );
            })}
          </div>
        )}
        {(secondHalf || shootout) && (
          <>
            {secondHalf && <button type="button" onClick={() => setStatus("penaltis")} className={`${big} border border-line bg-surface`}>Disputa de pênaltis</button>}
            <button type="button" onClick={() => setFlow({ kind: "encerrar" })} className={`${big} bg-live text-black ${shootout ? "col-span-2" : ""}`}>Encerrar Partida</button>
          </>
        )}
      </section>

      {shootout && (
        <section className="grid grid-cols-2 gap-2">
          {[club, rival].map((team) =>
            (["disputa_penalti_gol", "disputa_penalti_erro"] as const).map((type) => (
              <button key={team.id + type} type="button" onClick={() => record({ team_id: team.id, type }, "Cobrança registrada")} className={`${big} ${type === "disputa_penalti_gol" ? "bg-win text-black" : "bg-surface-2"}`}>
                {team.short_name}: {type === "disputa_penalti_gol" ? "converteu" : "perdeu"}
              </button>
            )),
          )}
        </section>
      )}

      {match.status !== "pre_jogo" && match.status !== "adiado" && (
        <>
          <section className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setFlow({ kind: "gol" })} className={`${big} col-span-2 min-h-24 bg-primary text-2xl text-black`}>+ GOL JOVEM PLAN</button>
            <button type="button" onClick={() => setFlow({ kind: "gol_adv" })} className={`${big} col-span-2 bg-white text-black`}>+ Gol {rival.short_name}</button>
            <button type="button" onClick={() => setFlow({ kind: "card", type: "cartao_amarelo" })} className={`${big} bg-yellow-400 text-black`}>Amarelo</button>
            <button type="button" onClick={() => setFlow({ kind: "card", type: "cartao_vermelho" })} className={`${big} bg-red-600`}>Vermelho</button>
            <button type="button" onClick={() => setFlow({ kind: "sub" })} className={`${big} bg-surface-2`}>Substituição</button>
            <button type="button" onClick={() => setFlow({ kind: "lance" })} className={`${big} bg-surface-2`}>Outro lance</button>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-3">
            <h2 className="mb-2 font-black">Estatísticas (1 toque)</h2>
            {stats.map(([key, name]) => (
              <div key={key} className="mb-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                {[club, null, rival].map((team) =>
                  team ? (
                    <div key={team.id} className="flex gap-1">
                      <button type="button" onClick={() => stat(team.id, key, 1)} className={`min-h-12 flex-1 whitespace-nowrap rounded-xl text-sm font-black ${team.id === club.id ? "bg-primary text-black" : "bg-white text-black"}`}>
                        {team.short_name} +1 ({count(team.id, key)})
                      </button>
                      <button type="button" aria-label={`Corrigir ${name} ${team.short_name}`} onClick={() => stat(team.id, key, -1)} className="min-h-12 w-9 rounded-xl bg-surface-2">−</button>
                    </div>
                  ) : (
                    <span key="n" className="w-20 text-center text-xs font-bold text-muted">{name}</span>
                  ),
                )}
              </div>
            ))}
            <label className="mt-3 block text-sm font-bold">
              Posse: {match.home.short_name} {homeStat?.possession ?? 50}% · {match.away.short_name} {100 - (homeStat?.possession ?? 50)}%
              <input
                key={homeStat?.possession ?? 50}
                type="range" min={0} max={100} step={5} defaultValue={homeStat?.possession ?? 50}
                onPointerUp={(e) => possession(Number(e.currentTarget.value))}
                onKeyUp={(e) => possession(Number(e.currentTarget.value))}
                className="h-10 w-full accent-primary"
              />
            </label>
          </section>
        </>
      )}

      {events.length > 0 && (
        <section className="rounded-2xl border border-line bg-surface p-3">
          <h2 className="mb-1 font-black">Lances registrados</h2>
          <ul className="divide-y divide-line">
            {sortEvents(events).reverse().map((e) => (
              <li key={e.id} className="flex items-center gap-2 py-1">
                <span className="w-12 text-sm font-black">{minuteText(e.minute, e.stoppage_minute)}</span>
                <span className="flex-1 text-sm">{eventLabel[e.type]} {players.find((p) => p.id === (e.player_id ?? e.player_in_id))?.nickname ?? e.description}</span>
                <button type="button" aria-label="Apagar lance" onClick={() => remove(e.id)} className="flex size-12 items-center justify-center text-live"><Trash2 className="size-5" /></button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setFlow({ kind: "midia" })} className={`${big} border border-line bg-surface`}>Transmissão</button>
        <Link href={`/jogos/${match.id}`} className={`${big} flex items-center justify-center border border-line bg-surface`}>Ver como torcedor</Link>
        {match.status === "encerrado" && <button type="button" onClick={() => setStatus("segundo_tempo")} className={`${big} col-span-2 border border-line`}>Reabrir (encerrei por engano)</button>}
      </div>

      {flow?.kind === "gol" && !flow.scorer && (
        <Sheet title="Quem fez o gol?" onClose={() => setFlow(null)}>
          {picker(onPitch, (scorer) => setFlow({ kind: "gol", scorer }))}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setFlow({ kind: "jogador", type: "gol_penalti" })} className={`${big} border border-line`}>Foi de pênalti</button>
            <button type="button" onClick={() => record({ team_id: rival.id, type: "gol_contra" }, "Gol contra do adversário: gol nosso!")} className={`${big} border border-line`}>Contra (deles)</button>
          </div>
          {players.some((p) => p.team_id === rival.id) && (
            <>
              <p className="mb-2 mt-4 font-bold">Ou toque em quem fez:</p>
              <div className="grid grid-cols-2 gap-2">
                {players.filter((p) => p.team_id === rival.id && p.active).sort((x, y) => y.past_goals - x.past_goals).map((p) => (
                  <button key={p.id} type="button" onClick={() => record({ team_id: rival.id, type: "gol", player_id: p.id }, `Gol de ${p.nickname}`)} className={`${big} bg-surface-2 text-left`}>{p.nickname}</button>
                ))}
              </div>
            </>
          )}
        </Sheet>
      )}
      {flow?.kind === "gol" && flow.scorer && (
        <Sheet title="Assistência? (registra o gol)" onClose={() => setFlow(null)}>
          {picker(
            onPitch.filter((p) => p.id !== flow.scorer),
            (assist) => record({ team_id: club.id, type: "gol", player_id: flow.scorer, assist_player_id: assist }, "GOL registrado!"),
            { label: "SEM ASSISTÊNCIA", onPick: () => record({ team_id: club.id, type: "gol", player_id: flow.scorer }, "GOL registrado!") },
          )}
        </Sheet>
      )}
      {flow?.kind === "jogador" && (
        <Sheet title={`${eventLabel[flow.type]}: quem?`} onClose={() => setFlow(null)}>
          {picker(onPitch, (id) => record({ team_id: club.id, type: flow.type, player_id: id }, `${eventLabel[flow.type]} registrado`))}
        </Sheet>
      )}
      {flow?.kind === "gol_adv" && (
        <Sheet title={`Gol do ${rival.name}`} onClose={() => setFlow(null)}>
          <div className="grid gap-2">
            <button type="button" onClick={() => record({ team_id: rival.id, type: "gol" }, "Gol do adversário")} className={`${big} bg-white text-black`}>Confirmar gol</button>
            <button type="button" onClick={() => record({ team_id: rival.id, type: "gol_penalti" }, "Gol do adversário")} className={`${big} bg-surface-2`}>Foi de pênalti</button>
            <button type="button" onClick={() => setFlow({ kind: "jogador", type: "gol_contra" })} className={`${big} bg-surface-2`}>Gol contra nosso</button>
          </div>
        </Sheet>
      )}
      {flow?.kind === "card" && (
        <Sheet title={`${eventLabel[flow.type]} para quem?`} onClose={() => setFlow(null)}>
          {picker(
            [...onPitch, ...bench, ...gone],
            (id) => {
              const second = flow.type === "cartao_amarelo" && events.some((e) => e.type === "cartao_amarelo" && e.player_id === id);
              record({ team_id: club.id, type: second ? "segundo_amarelo" : flow.type, player_id: id }, second ? "2º amarelo: expulso" : "Cartão registrado");
            },
            { label: `Jogador do ${rival.name}`, onPick: () => record({ team_id: rival.id, type: flow.type }, "Cartão do adversário") },
          )}
        </Sheet>
      )}
      {flow?.kind === "sub" && (
        <Sheet title={flow.out ? "Quem entra?" : "Quem sai?"} onClose={() => setFlow(null)}>
          {flow.out
            ? picker(bench.length ? bench : anyone.filter((p) => !onPitch.includes(p)), (id) => record({ team_id: club.id, type: "substituicao", player_in_id: id, player_out_id: flow.out }, "Substituição registrada"))
            : picker(onPitch, (id) => setFlow({ kind: "sub", out: id }))}
        </Sheet>
      )}
      {flow?.kind === "lance" && (
        <Sheet title="Outro lance" onClose={() => setFlow(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const description = String(new FormData(e.currentTarget).get("texto")).trim();
              if (description) record({ type: "lance_importante", description }, "Lance registrado");
            }}
          >
            <div className="mb-2 grid grid-cols-2 gap-2">
              {["Bola na trave!", "Grande defesa!", "Quase o gol!", "Jogo parado"].map((t) => (
                <button key={t} type="button" onClick={() => record({ type: "lance_importante", description: t }, "Lance registrado")} className={`${big} bg-surface-2`}>{t}</button>
              ))}
            </div>
            <input name="texto" maxLength={200} placeholder="Ou escreva o lance" aria-label="Descrição do lance" className="mb-2 min-h-12 w-full rounded-xl border border-line bg-bg px-3" />
            <button className={`${big} w-full bg-primary text-black`}>Publicar</button>
            <button type="button" onClick={() => setFlow({ kind: "jogador", type: "penalti_perdido" })} className={`${big} mt-2 w-full border border-line`}>Pênalti perdido (nosso)</button>
          </form>
        </Sheet>
      )}
      {flow?.kind === "encerrar" && (
        <Sheet title="Encerrar a partida?" onClose={() => setFlow(null)}>
          <p className="mb-3">Placar final: <strong>{match.home.name} {match.home_score} - {match.away_score} {match.away.name}</strong>. A tabela e o bolão serão atualizados.</p>
          <button type="button" onClick={() => setStatus("encerrado")} className={`${big} w-full bg-live text-black`}>Sim, encerrar</button>
        </Sheet>
      )}
      {flow?.kind === "escalacao" && (
        <Sheet title="Escalação" onClose={() => setFlow(null)}>
          <LineupEditor data={data} clubId={club.id} onDone={() => { setFlow(null); void refresh(); }} />
        </Sheet>
      )}
      {flow?.kind === "midia" && (
        <Sheet title="Transmissão" onClose={() => setFlow(null)}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              void update({ youtube_url: String(form.get("youtube")).trim() || null, instagram_url: String(form.get("instagram")).trim() || null });
            }}
          >
            <input name="youtube" type="url" defaultValue={match.youtube_url ?? ""} placeholder="Link da live no YouTube" aria-label="YouTube" className="min-h-12 w-full rounded-xl border border-line bg-bg px-3" />
            <input name="instagram" type="url" defaultValue={match.instagram_url ?? ""} placeholder="Link da live no Instagram" aria-label="Instagram" className="min-h-12 w-full rounded-xl border border-line bg-bg px-3" />
            <button className={`${big} w-full bg-primary text-black`}>Salvar</button>
          </form>
        </Sheet>
      )}
    </div>
  );
}
