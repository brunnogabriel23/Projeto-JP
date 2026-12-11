-- JOGO DE EXEMPLO: Jovem Plan x Vila Nova EC (substitui o "Adversário Teste").
-- Rodar depois do 05_elenco_e_jogo_teste.sql. Pode rodar mais de uma vez.
-- Números do Vila Nova = ordem da lista (provisórios). Quem veio sem posição entrou como 'meia'.
begin;

delete from public.matches where away_team_id in (select id from public.teams where slug = 'adversario-teste');
delete from public.teams where slug = 'adversario-teste';

insert into public.teams (name, short_name, slug, crest_url, primary_color, secondary_color)
values ('Vila Nova', 'VNO', 'vila-nova', '/vila-nova.png', '#D92229', '#FFFFFF')
on conflict (slug) do nothing;

insert into public.players (team_id, shirt_number, full_name, nickname, position)
select t.id, v.n, v.name, v.name, v.pos::public.player_position
  from public.teams t,
  (values
  (1, 'Fabricio', 'goleiro'),
  (2, 'Igor Rafael', 'goleiro'),
  (3, 'Elvis', 'goleiro'),
  (4, 'Denilson', 'zagueiro'),
  (5, 'Diego', 'zagueiro'),
  (6, 'Erick', 'zagueiro'),
  (7, 'Igor Fernando', 'zagueiro'),
  (8, 'Mayke', 'zagueiro'),
  (9, 'Dhef', 'volante'),
  (10, 'João Pedro', 'volante'),
  (11, 'Rodrigo', 'volante'),
  (12, 'Daniel Sá', 'meia'),
  (13, 'Daniel', 'meia'),
  (14, 'Guilherme', 'meia'),
  (15, 'Gustavo Augusto', 'meia'),
  (16, 'Paulo Sergio', 'meia'),
  (17, 'Cuca', 'meia'),
  (18, 'Davi Gabriel', 'atacante'),
  (19, 'Marquinhos', 'atacante'),
  (20, 'PH', 'atacante'),
  (21, 'Vinicius', 'atacante'),
  (22, 'Daniel', 'meia'),
  (23, 'Diego', 'meia'),
  (24, 'Madruga', 'meia'),
  (25, 'Guilherme Correia', 'meia'),
  (26, 'Lucas Santana', 'meia'),
  (27, 'Marquinho', 'meia'),
  (28, 'Matheus', 'meia'),
  (29, 'Thiago Faimisson', 'meia'),
  (30, 'Buiu', 'meia')
  ) as v(n, name, pos)
 where t.slug = 'vila-nova'
   and not exists (select 1 from public.players p where p.team_id = t.id);

insert into public.matches (home_team_id, away_team_id, kickoff_at, home_formation, away_formation)
select jp.id, vn.id, '2026-12-13 15:00-03', '4-3-3', '4-3-3'
  from public.teams jp, public.teams vn
 where jp.is_own_club and vn.slug = 'vila-nova'
   and not exists (select 1 from public.matches m where m.home_team_id = jp.id and m.away_team_id = vn.id);

-- Escalações de exemplo dos dois times
with game as (
  select m.id, m.home_team_id, m.away_team_id
    from public.matches m join public.teams vn on vn.id = m.away_team_id and vn.slug = 'vila-nova'
   order by m.kickoff_at desc limit 1
)
insert into public.match_lineups (match_id, team_id, player_id, role, formation_slot)
select g.id, p.team_id, p.id, v.role::public.lineup_role, v.slot
  from game g
 cross join (values
  (1, 'titular', 1),
  (4, 'titular', 2),
  (5, 'titular', 3),
  (6, 'titular', 4),
  (7, 'titular', 5),
  (9, 'titular', 6),
  (12, 'titular', 7),
  (14, 'titular', 8),
  (18, 'titular', 9),
  (19, 'titular', 10),
  (20, 'titular', 11),
  (2, 'reserva', null::int),
  (8, 'reserva', null::int),
  (10, 'reserva', null::int),
  (11, 'reserva', null::int),
  (16, 'reserva', null::int),
  (17, 'reserva', null::int),
  (21, 'reserva', null::int)
  ) as v(n, role, slot)
  join public.players p on p.shirt_number = v.n and p.active
 where p.team_id = g.away_team_id
on conflict do nothing;

with game as (
  select m.id, m.home_team_id from public.matches m
    join public.teams vn on vn.id = m.away_team_id and vn.slug = 'vila-nova'
   order by m.kickoff_at desc limit 1
)
insert into public.match_lineups (match_id, team_id, player_id, role, formation_slot)
select g.id, p.team_id, p.id, v.role::public.lineup_role, v.slot
  from game g
 cross join (values
  (19,'titular',1),(6,'titular',2),(1,'titular',3),(8,'titular',4),(9,'titular',5),(4,'titular',6),(3,'titular',7),
  (14,'titular',8),(2,'titular',9),(5,'titular',10),(7,'titular',11),(28,'reserva',null::int),(12,'reserva',null),
  (17,'reserva',null),(22,'reserva',null),(24,'reserva',null),(10,'reserva',null),(11,'reserva',null)
  ) as v(n, role, slot)
  join public.players p on p.team_id = g.home_team_id and p.shirt_number = v.n and p.active
on conflict do nothing;

commit;
