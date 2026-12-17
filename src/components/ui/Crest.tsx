import { Photo } from "./Photo";

type Props = {
  team: { short_name: string; is_own_club: boolean; crest_url: string | null };
  size?: number;
};

export function crestSrc(team: Props["team"]) {
  return team.crest_url ?? (team.is_own_club ? "/escudo.png" : null);
}

export function Crest({ team, size = 80 }: Props) {
  const src = crestSrc(team);
  const style = { width: size, height: size };
  return src ? (
    <Photo src={src} alt="" width={size} eager style={style} className="shrink-0 object-contain" />
  ) : (
    <span style={{ ...style, fontSize: size * 0.24 }} className="flex shrink-0 items-center justify-center rounded-full border-2 border-line bg-surface-2 font-black">
      {team.short_name}
    </span>
  );
}
