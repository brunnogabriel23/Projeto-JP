import { MapPin, Navigation } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui";
import { Crest } from "@/components/ui/Crest";
import type { MatchSummary } from "@/lib/data/matches";
import { isLive, statusLabel } from "@/lib/utils/clock";
import { formatKickoff } from "@/lib/utils/dates";
import { mapsUrl, wazeUrl } from "@/lib/utils/links";

export function MatchCard({ match }: { match: MatchSummary }) {
  const { home, away, venue, status } = match;
  const started = status !== "pre_jogo" && status !== "adiado";
  const button = "flex min-h-12 items-center justify-center gap-2 rounded-xl font-bold";

  return (
    <Card>
      <Link href={`/jogos/${match.id}`} className="block text-center">
        <p className={`text-sm font-bold uppercase ${isLive(status) ? "text-live" : "text-accent"}`}>
          {isLive(status) ? `● Ao vivo · ${statusLabel[status]}` : statusLabel[status]}
          {match.stage ? ` · ${match.stage}` : match.round ? ` · Rodada ${match.round}` : ""}
        </p>
        <div className="my-4 grid grid-cols-[1fr_auto_1fr] items-start gap-3">
          <div className="flex flex-col items-center gap-2">
            <Crest team={home} size={64} />
            <span className="font-bold leading-tight">{home.name}</span>
          </div>
          <span className="mt-4 text-3xl font-black tabular-nums">
            {started ? `${match.home_score} - ${match.away_score}` : "×"}
          </span>
          <div className="flex flex-col items-center gap-2">
            <Crest team={away} size={64} />
            <span className="font-bold leading-tight">{away.name}</span>
          </div>
        </div>
        <p className="font-semibold">{formatKickoff(match.kickoff_at)}</p>
        {venue && <p className="text-muted">{venue.name}</p>}
      </Link>
      {venue && status === "pre_jogo" && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <a href={mapsUrl(venue)} target="_blank" rel="noreferrer" className={`${button} bg-primary text-black`}>
            <MapPin aria-hidden className="size-5" /> Maps
          </a>
          <a href={wazeUrl(venue)} target="_blank" rel="noreferrer" className={`${button} border border-line bg-surface-2`}>
            <Navigation aria-hidden className="size-5" /> Waze
          </a>
        </div>
      )}
    </Card>
  );
}
