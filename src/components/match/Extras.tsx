import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui";
import { Photo } from "@/components/ui/Photo";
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

const chip = { V: "bg-win text-black", E: "bg-neutral-400 text-black", D: "bg-live text-black" };

/** Aba "Confrontos": retrospecto entre os dois times deste jogo e lista dos jogos anteriores. */
export function Confrontos({ data }: { data: MatchData }) {
  const { match, h2h } = data;
  // Ponto de vista do Jovem Plan; se o jogo não for do clube, do time da casa.
  const me = match.away.is_own_club ? match.away : match.home;
  const other = me.id === match.home.id ? match.away : match.home;
  const short = (id: string) => (id === match.home.id ? match.home.short_name : match.away.short_name);
  let wins = 0, draws = 0, losses = 0, goalsFor = 0, goalsAgainst = 0;
  const rows = h2h.map((m) => {
    const home = m.home_team_id === me.id;
    const ours = home ? m.home_score : m.away_score;
    const theirs = home ? m.away_score : m.home_score;
    goalsFor += ours;
    goalsAgainst += theirs;
    const r: "V" | "E" | "D" = ours > theirs ? "V" : ours < theirs ? "D" : "E";
    if (r === "V") wins += 1; else if (r === "D") losses += 1; else draws += 1;
    return { m, r };
  });
  const played = rows.length;
  const pct = (n: number) => (played ? `${(n / played) * 100}%` : "0%");
  const rate = played ? Math.round(((wins * 3 + draws) / (played * 3)) * 100) : 0;
  return (
    <div className="space-y-4">
      <Card>
        <h3 className="mb-3 font-black">Retrospecto: {me.short_name} x {other.short_name}</h3>
        {played ? (
          <>
            <div className="flex h-3 overflow-hidden rounded-full" aria-hidden>
              <span className="bg-win" style={{ width: pct(wins) }} />
              <span className="bg-neutral-400" style={{ width: pct(draws) }} />
              <span className="bg-live" style={{ width: pct(losses) }} />
            </div>
            <div className="mt-3 grid grid-cols-3 text-center">
              <div><strong className="block text-2xl text-win">{wins}</strong><span className="text-sm text-muted">{wins === 1 ? "vitória" : "vitórias"}</span></div>
              <div><strong className="block text-2xl">{draws}</strong><span className="text-sm text-muted">{draws === 1 ? "empate" : "empates"}</span></div>
              <div><strong className="block text-2xl text-live">{losses}</strong><span className="text-sm text-muted">{losses === 1 ? "derrota" : "derrotas"}</span></div>
            </div>
            <p className="mt-3 text-center text-sm text-muted">
              {played} {played === 1 ? "jogo" : "jogos"} · {goalsFor} gols marcados · {goalsAgainst} sofridos · {rate}% de aproveitamento
            </p>
          </>
        ) : (
          <p className="text-sm text-muted">Primeiro encontro registrado entre os dois.</p>
        )}
      </Card>
      {played > 0 && (
        <Card>
          <h3 className="mb-1 font-black">Jogos anteriores</h3>
          <ul className="divide-y divide-line">
            {rows.map(({ m, r }) => (
              <li key={m.id}>
                <Link href={`/jogos/${m.id}`} className="flex min-h-14 items-center gap-3 py-2">
                  <span className={`w-8 rounded-lg py-1 text-center text-sm font-black ${chip[r]}`}>{r}</span>
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate">{short(m.home_team_id)} {m.home_score} - {m.away_score} {short(m.away_team_id)}</strong>
                    <span className="text-sm text-muted">{formatDate(m.kickoff_at)}{m.stage ? ` · ${m.stage}` : ""}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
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
          {h2h.slice(0, 5).map((m) => (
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
            <Photo src={m.url} alt={m.caption ?? "Foto"} width={320} sizes="(max-width: 36rem) 50vw, 17rem" className="aspect-square w-full rounded-xl object-cover" />
          </a>
        </li>
      ))}
    </ul>
  );
}
