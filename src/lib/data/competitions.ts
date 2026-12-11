import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type Athlete = { id: string; nickname: string; goals: number; games: number };

/** Atletas do clube por campeonato: números de antes do app somados aos lances registrados nele. */
export async function getCompetitionAthletes(db: SupabaseClient<Database>, teamId: string) {
  const [enrolled, events, starters] = await Promise.all([
    db.from("competition_players").select("competition_id, past_goals, past_games, player:players!inner(id, nickname, team_id)").eq("player.team_id", teamId),
    db.from("match_events").select("type, player_id, player_in_id, match_id, match:matches!inner(competition_id)").eq("team_id", teamId).in("type", ["gol", "gol_penalti", "substituicao"]),
    db.from("match_lineups").select("player_id, match_id, match:matches!inner(competition_id, status)").eq("team_id", teamId).eq("role", "titular"),
  ]);
  const failed = enrolled.error ?? events.error ?? starters.error;
  if (failed) throw failed;
  const players = await db.from("players").select("id, nickname").eq("team_id", teamId);
  if (players.error) throw players.error;
  const name = new Map(players.data.map((p) => [p.id, p.nickname]));

  const result = new Map<string, Map<string, Athlete & { played: Set<string> }>>();
  function athlete(competition: string | null, id: string | null) {
    if (!competition || !id || !name.has(id)) return null;
    const squad = result.get(competition) ?? new Map();
    result.set(competition, squad);
    const found = squad.get(id) ?? { id, nickname: name.get(id)!, goals: 0, games: 0, played: new Set<string>() };
    squad.set(id, found);
    return found;
  }

  for (const r of enrolled.data ?? []) {
    const a = athlete(r.competition_id, r.player.id);
    if (a) {
      a.goals += r.past_goals;
      a.games += r.past_games;
    }
  }
  for (const l of starters.data ?? []) {
    if (l.match.status === "encerrado") athlete(l.match.competition_id, l.player_id)?.played.add(l.match_id);
  }
  for (const e of events.data ?? []) {
    if (e.type === "substituicao") athlete(e.match.competition_id, e.player_in_id)?.played.add(e.match_id);
    else {
      const a = athlete(e.match.competition_id, e.player_id);
      if (a) a.goals += 1;
    }
  }

  return new Map(
    [...result].map(([competition, squad]) => [
      competition,
      [...squad.values()].map(({ played, ...a }): Athlete => ({ ...a, games: a.games + played.size })),
    ]),
  );
}
