-- Últimos resultados oficiais (lidespdf.com.br) e desempenho geral.
-- Rodar depois do 01, do 05 e do 09 (pode rodar mais de uma vez).
begin;

-- Jogos anteriores ao app, só em totais (somam com os jogos cadastrados)
alter table public.teams add column if not exists past_wins   int not null default 0 check (past_wins >= 0);
alter table public.teams add column if not exists past_draws  int not null default 0 check (past_draws >= 0);
alter table public.teams add column if not exists past_losses int not null default 0 check (past_losses >= 0);

-- Total na liga: 12V 9E 4D. Os 5 jogos abaixo somam 2V 3E, então o restante é 10V 6E 4D.
update public.teams set past_wins = 10, past_draws = 6, past_losses = 4 where is_own_club;

insert into public.teams (name, short_name, slug, crest_url) values
  ('GUSF', 'GUSF', 'gusf', '/gusf.png'),
  ('Santa Rita', 'SNTR', 'santa-rita', '/santa-rita.png'),
  ('Roma', 'ROM', 'roma', null)
on conflict (slug) do nothing;

insert into public.venues (name)
select v.name from (values ('Campo 03 Arena Abobrão'), ('Campo 02 Connan Campo')) as v(name)
 where not exists (select 1 from public.venues x where x.name = v.name);

-- Troque o nome em Cadastros > Campeonatos se a competição for outra
insert into public.competitions (name, season, slug) values ('LIDESP', 2026, 'lidesp-2026')
on conflict (slug) do nothing;

insert into public.matches (competition_id, home_team_id, away_team_id, venue_id, kickoff_at,
                            status, home_score, away_score, counts_for_standings)
select c.id, h.id, a.id, ve.id, g.kickoff::timestamptz, 'encerrado', g.hs, g.as_, false
  from (values
    ('2026-11-01 11:00-03', 'roma',       null,         'Campo 02 Connan Campo',  0, 1),
    ('2026-11-08 11:00-03', 'santa-rita', null,         'Campo 02 Connan Campo',  0, 1),
    ('2026-11-15 09:00-03', null,         'santa-rita', 'Campo 03 Arena Abobrão', 1, 1),
    ('2026-11-22 11:00-03', 'gusf',       null,         'Campo 03 Arena Abobrão', 0, 0),
    ('2026-11-29 09:00-03', null,         'gusf',       'Campo 03 Arena Abobrão', 1, 1)
  ) as g(kickoff, home, away, venue, hs, as_)      -- nulo = Jovem Plan
  join public.competitions c on c.slug = 'lidesp-2026'
  join public.teams h on (g.home is null and h.is_own_club) or h.slug = g.home
  join public.teams a on (g.away is null and a.is_own_club) or a.slug = g.away
  join public.venues ve on ve.name = g.venue
 where not exists (select 1 from public.matches m
                    where m.kickoff_at = g.kickoff::timestamptz and m.home_team_id = h.id and m.away_team_id = a.id);

commit;
