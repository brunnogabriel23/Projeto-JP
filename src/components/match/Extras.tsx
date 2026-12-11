import { ExternalLink } from "lucide-react";
import { Card } from "@/components/ui";
import type { MatchData } from "@/lib/data/matches";
import { formatDate } from "@/lib/utils/dates";
import { instagramLink, youtubeEmbed } from "@/lib/utils/media";

export function Broadcast({ data }: { data: MatchData }) {
  const youtube = youtubeEmbed(data.match.youtube_url);
  const instagram = instagramLink(data.match.instagram_url);
  if (!youtube && !instagram) return null;
  return (
    <div className="space-y-3">
      {youtube && <iframe src={youtube} title="Transmissão do jogo" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="aspect-video w-full rounded-2xl border border-line" />}
      {instagram && (
        <a href={instagram} target="_blank" rel="noreferrer" className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line bg-surface font-bold">
          Live no Instagram <ExternalLink aria-hidden className="size-4" />
        </a>
      )}
    </div>
  );
}

export function HeadToHead({ data }: { data: MatchData }) {
  const { match, h2h } = data;
  const short = (id: string) => (id === match.home.id ? match.home.short_name : match.away.short_name);
  return (
    <Card>
      <h3 className="mb-2 font-black">Confronto direto</h3>
      {h2h.length === 0 ? (
        <p className="text-sm text-muted">Primeiro encontro registrado entre os dois.</p>
      ) : (
        <ul className="divide-y divide-line">
          {h2h.map((m) => (
            <li key={m.id} className="grid grid-cols-[1fr_auto] py-2 text-sm">
              <span className="text-muted">{formatDate(m.kickoff_at)}</span>
              <strong>{short(m.home_team_id)} {m.home_score} - {m.away_score} {short(m.away_team_id)}</strong>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function Gallery({ items }: { items: { id: string; url: string; caption: string | null }[] }) {
  if (!items.length) return null;
  return (
    <ul className="grid grid-cols-2 gap-2">
      {items.map((m) => (
        <li key={m.id}>
          <a href={m.url} target="_blank" rel="noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.url} alt={m.caption ?? "Foto"} loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
          </a>
        </li>
      ))}
    </ul>
  );
}
