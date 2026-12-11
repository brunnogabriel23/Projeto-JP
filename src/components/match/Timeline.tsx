import { ArrowDown, ArrowUp, CircleDot, Megaphone, XCircle } from "lucide-react";
import { Card, EmptyState } from "@/components/ui";
import { type MatchData, sortEvents } from "@/lib/data/matches";
import { minuteText } from "@/lib/utils/clock";
import type { Tables } from "@/types/database";

export const eventLabel: Record<Tables<"match_events">["type"], string> = {
  gol: "Gol",
  gol_penalti: "Gol de pênalti",
  gol_contra: "Gol contra",
  penalti_perdido: "Pênalti perdido",
  cartao_amarelo: "Cartão amarelo",
  segundo_amarelo: "2º amarelo (expulso)",
  cartao_vermelho: "Cartão vermelho",
  substituicao: "Substituição",
  lance_importante: "Lance importante",
  disputa_penalti_gol: "Disputa: converteu",
  disputa_penalti_erro: "Disputa: perdeu",
};

function Icon({ type }: { type: Tables<"match_events">["type"] }) {
  if (type === "cartao_amarelo") return <span className="block h-6 w-4 rounded-sm bg-yellow-400" />;
  if (type === "cartao_vermelho") return <span className="block h-6 w-4 rounded-sm bg-red-600" />;
  if (type === "segundo_amarelo") return <span className="block h-6 w-4 rounded-sm bg-gradient-to-br from-yellow-400 from-50% to-red-600 to-50%" />;
  if (type === "substituicao") return <span className="flex"><ArrowUp className="size-4 text-win" /><ArrowDown className="size-4 text-live" /></span>;
  if (type === "penalti_perdido" || type === "disputa_penalti_erro") return <XCircle className="size-6 text-live" />;
  if (type === "lance_importante") return <Megaphone className="size-5 text-accent" />;
  return <CircleDot className={`size-6 ${type === "gol_contra" ? "text-live" : "text-win"}`} />;
}

export function Timeline({ data }: { data: MatchData }) {
  const { events, players, match } = data;
  if (!events.length) return <EmptyState title="Nenhum lance ainda" text="O minuto a minuto aparece aqui." />;
  const name = (id: string | null) => players.find((p) => p.id === id)?.nickname;

  return (
    <Card className="p-0">
      <ol className="divide-y divide-line">
        {sortEvents(events).reverse().map((e) => {
          const team = [match.home, match.away].find((t) => t.id === e.team_id);
          const who = name(e.player_id) ?? e.player_label;
          return (
            <li key={e.id} className="grid grid-cols-[3.5rem_2rem_1fr] items-center gap-2 p-3">
              <span className="text-sm font-black tabular-nums">{minuteText(e.minute, e.stoppage_minute) || "–"}</span>
              <span className="flex justify-center" aria-hidden><Icon type={e.type} /></span>
              <div>
                <p className="font-bold leading-tight">
                  {eventLabel[e.type]}
                  {team && <span className="font-normal text-muted"> · {team.short_name}</span>}
                </p>
                {e.type === "substituicao" ? (
                  <p className="text-sm"><span className="text-win">Entra {name(e.player_in_id)}</span> · <span className="text-muted">sai {name(e.player_out_id)}</span></p>
                ) : (
                  who && <p className="text-sm">{who}</p>
                )}
                {e.assist_player_id && <p className="text-sm text-muted">Assistência: {name(e.assist_player_id)}</p>}
                {e.description && <p className="text-sm text-muted">{e.description}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
