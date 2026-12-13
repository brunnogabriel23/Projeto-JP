"use client";

import { ImageDown, MessageCircle } from "lucide-react";
import { BestPlayerVote } from "@/components/fan/BestPlayerVote";
import { Prediction } from "@/components/fan/Prediction";
import { Ratings } from "@/components/fan/Ratings";
import { ShareCardButton } from "@/components/match/ShareCard";
import { Tabs } from "@/components/ui/Tabs";
import { useLiveMatch } from "@/hooks/useLiveMatch";
import type { MatchData } from "@/lib/data/matches";
import { statusLabel } from "@/lib/utils/clock";
import { whatsappUrl } from "@/lib/utils/links";
import { Broadcast, Confrontos, Gallery, HeadToHead } from "./Extras";
import { GoalCelebration } from "./GoalCelebration";
import { SoundToggle } from "./SoundToggle";
import { Lineups } from "./Lineups";
import { Scoreboard } from "./Scoreboard";
import { Stats } from "./Stats";
import { Timeline } from "./Timeline";

export function MatchCenter({ initial }: { initial: MatchData }) {
  const { data, connected } = useLiveMatch(initial);
  const { match } = data;

  function share() {
    const score = match.status === "pre_jogo" ? "x" : `${match.home_score} x ${match.away_score}`;
    const text = `*${match.home.name} ${score} ${match.away.name}*\n${statusLabel[match.status]}\nAcompanhe: ${window.location.href}`;
    window.open(whatsappUrl(text), "_blank", "noopener");
  }

  return (
    <div className="space-y-4">
      <GoalCelebration data={data} />
      <Scoreboard data={data} connected={connected} />
      <div className="grid gap-2">
        <button type="button" onClick={share} className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line bg-surface font-bold">
          <MessageCircle aria-hidden className="size-5" /> Enviar no WhatsApp
        </button>
        {match.status !== "encerrado" && <SoundToggle />}
        {match.status === "encerrado" && (
          <ShareCardButton data={data}><ImageDown aria-hidden className="size-5" /> Card para Stories</ShareCardButton>
        )}
      </div>
      <BestPlayerVote data={data} />
      <Broadcast data={data} />
      <Tabs
        tabs={[
          { id: "lances", label: "Lances", content: <Timeline data={data} /> },
          { id: "escalacao", label: "Escalação", content: <Lineups data={data} /> },
          { id: "numeros", label: "Estatísticas", content: <><Stats data={data} /><HeadToHead data={data} /></> },
          {
            id: "torcida",
            label: "Bolão",
            content: <><Prediction data={data} /><Ratings data={data} /><Gallery items={data.media} /></>,
          },
          { id: "confrontos", label: "Confrontos", content: <Confrontos data={data} /> },
        ]}
      />
    </div>
  );
}
