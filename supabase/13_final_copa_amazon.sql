-- Final da Copa Amazon: Jovem Plan x Tadalafire, 11/12/2026 às 20:00.
-- Rodar depois do 01 e do 05 (pode rodar mais de uma vez).
begin;

alter table public.matches add column if not exists stage text;  -- "Final", "Semifinal"...

insert into public.teams (name, short_name, slug, crest_url)
values ('Tadalafire', 'TDF', 'tadalafire', '/tadalafire.png')
on conflict (slug) do nothing;

insert into public.competitions (name, season, slug) values ('Copa Amazon', 2026, 'copa-amazon-2026')
on conflict (slug) do nothing;

insert into public.competition_teams (competition_id, team_id)
select c.id, t.id from public.competitions c join public.teams t on t.is_own_club or t.slug = 'tadalafire'
 where c.slug = 'copa-amazon-2026'
on conflict do nothing;

insert into public.matches (competition_id, home_team_id, away_team_id, kickoff_at, stage, counts_for_standings)
select c.id, h.id, a.id, '2026-12-11 20:00-03', 'Final', false
  from public.competitions c
  join public.teams h on h.is_own_club
  join public.teams a on a.slug = 'tadalafire'
 where c.slug = 'copa-amazon-2026'
   and not exists (select 1 from public.matches m where m.competition_id = c.id and m.away_team_id = a.id);

commit;
