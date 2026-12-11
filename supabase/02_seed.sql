-- =====================================================================
-- JOVEM PLAN — DADOS DE EXEMPLO (rodar depois do 01_schema.sql)
-- Jogadores, adversários, campos e resultados são FICTÍCIOS.
-- =====================================================================
begin;

insert into public.teams (name, short_name, slug, primary_color, secondary_color, is_own_club) values
  ('Jovem Plan',            'JPL', 'jovem-plan',  '#FF4500', '#000000', true),
  ('Exemplo Unidos',        'UNI', 'unidos',      '#C62828', '#FFFFFF', false),
  ('Exemplo Atlético Vale', 'ATV', 'atletico',    '#2E7D32', '#FFFFFF', false),
  ('Exemplo Real Norte',    'RNO', 'real-norte',  '#6A1B9A', '#FFFFFF', false),
  ('Exemplo Cerrado FC',    'CER', 'cerrado',     '#EF6C00', '#000000', false),
  ('Exemplo Estrela',       'EST', 'estrela',     '#000000', '#FFD700', false);

update public.teams set crest_url = '/escudo.png' where is_own_club;

-- Coordenadas aproximadas: troque pelas do campo real
insert into public.venues (name, address, latitude, longitude) values
  ('Campo de Exemplo — Casa',      'Planaltina-DF', -15.620000, -47.650000),
  ('Campo de Exemplo — Visitante', 'Planaltina-DF', -15.610000, -47.660000);

insert into public.competitions (name, season, slug) values
  ('Campeonato Amador de Exemplo', 2026, 'amador-exemplo-2026');

insert into public.competition_teams (competition_id, team_id)
select c.id, t.id from public.competitions c cross join public.teams t
 where c.slug = 'amador-exemplo-2026';

insert into public.players (team_id, full_name, nickname, position, shirt_number)
select t.id, 'Jogador Exemplo ' || v.n, v.nick, v.pos::public.player_position, v.n
  from public.teams t,
  (values (1,'Goleiro 1','goleiro'),  (2,'Lateral 2','lateral'),  (3,'Zagueiro 3','zagueiro'),
          (4,'Zagueiro 4','zagueiro'),(6,'Lateral 6','lateral'),  (5,'Volante 5','volante'),
          (8,'Meia 8','meia'),        (10,'Meia 10','meia'),      (7,'Ponta 7','atacante'),
          (9,'Centroavante 9','atacante'), (11,'Ponta 11','atacante'),
          (12,'Goleiro 12','goleiro'),(14,'Zagueiro 14','zagueiro'),
          (16,'Meia 16','meia'),      (18,'Atacante 18','atacante'),
          (19,'Atacante 19','atacante')) as v(n, nick, pos)
 where t.slug = 'jovem-plan';

-- Partidas (todas nascem em pré-jogo)
insert into public.matches (competition_id, round, home_team_id, away_team_id, venue_id,
                            kickoff_at, home_formation, coach_name)
select c.id, v.rnd, h.id, a.id,
       (select id from public.venues
         where name = case when h.is_own_club then 'Campo de Exemplo — Casa'
                           else 'Campo de Exemplo — Visitante' end),
       v.kickoff::timestamptz,
       '4-3-3', 'Técnico Exemplo'
  from public.competitions c,
  (values (1,'jovem-plan','unidos',    '2026-11-22 15:00-03'),
          (1,'atletico',  'real-norte','2026-11-22 17:00-03'),
          (1,'cerrado',   'estrela',   '2026-11-22 09:00-03'),
          (2,'atletico',  'jovem-plan','2026-11-29 15:00-03'),
          (2,'unidos',    'cerrado',   '2026-11-29 17:00-03'),
          (2,'estrela',   'real-norte','2026-11-29 09:00-03'),
          (3,'jovem-plan','real-norte','2027-01-10 15:00-03')) as v(rnd, home, away, kickoff)
  join public.teams h on h.slug = v.home
  join public.teams a on a.slug = v.away
 where c.slug = 'amador-exemplo-2026';

-- Escalação do Jovem Plan (4-3-3) nas três partidas dele
insert into public.match_lineups (match_id, team_id, player_id, role, formation_slot, pos_x, pos_y, is_captain)
select m.id, t.id, p.id,
       case when v.slot is null then 'reserva' else 'titular' end::public.lineup_role,
       v.slot, v.x, v.y, p.shirt_number = 10
  from public.teams t
  join public.matches m on t.id in (m.home_team_id, m.away_team_id)
  join public.players p on p.team_id = t.id
  join (values (1,1,50,5),   (2,2,85,25),  (3,3,62,20),  (4,4,38,20),  (6,5,15,25),
               (5,6,50,42),  (8,7,70,55),  (10,8,30,55), (7,9,82,78),  (9,10,50,85),
               (11,11,18,78),(12,null,null,null),(14,null,null,null),(16,null,null,null),
               (18,null,null,null),(19,null,null,null)) as v(n, slot, x, y)
    on v.n = p.shirt_number
 where t.slug = 'jovem-plan';

-- Lances da rodada 1: Jovem Plan 2 x 1 Unidos
insert into public.match_events (match_id, team_id, type, player_id, player_label,
                                 assist_player_id, player_in_id, player_out_id, period, minute)
select m.id, t.id, v.type::public.event_type, p.id, v.label, a.id, pin.id, pout.id,
       v.period::public.match_status, v.minute
  from (values
    ('jovem-plan','gol',            9,    null::text,       10,   null::int, null::int, 'primeiro_tempo', 17),
    ('unidos',    'gol',            null, 'Camisa 9 (UNI)', null, null,      null,      'primeiro_tempo', 38),
    ('jovem-plan','cartao_amarelo', 5,    null,             null, null,      null,      'segundo_tempo',  52),
    ('jovem-plan','substituicao',   null, null,             null, 18,        11,        'segundo_tempo',  63),
    ('jovem-plan','gol',            18,   null,             8,    null,      null,      'segundo_tempo',  81)
  ) as v(team, type, n, label, assist, n_in, n_out, period, minute)
  join public.teams t on t.slug = v.team
  join public.teams jp on jp.slug = 'jovem-plan'
  join public.teams uni on uni.slug = 'unidos'
  join public.matches m on m.home_team_id = jp.id and m.away_team_id = uni.id
  left join public.players p    on p.team_id = jp.id    and p.shirt_number = v.n
  left join public.players a    on a.team_id = jp.id    and a.shirt_number = v.assist
  left join public.players pin  on pin.team_id = jp.id  and pin.shirt_number = v.n_in
  left join public.players pout on pout.team_id = jp.id and pout.shirt_number = v.n_out;

-- Rodada 2: Atlético Vale 1 x 1 Jovem Plan
insert into public.match_events (match_id, team_id, type, player_id, player_label, period, minute)
select m.id, t.id, 'gol', p.id, v.label, v.period::public.match_status, v.minute
  from (values ('atletico',   null::int, 'Camisa 10 (ATV)', 'primeiro_tempo', 29),
               ('jovem-plan', 10,        null,              'segundo_tempo',  70)
       ) as v(team, n, label, period, minute)
  join public.teams t on t.slug = v.team
  join public.teams jp on jp.slug = 'jovem-plan'
  join public.teams atv on atv.slug = 'atletico'
  join public.matches m on m.home_team_id = atv.id and m.away_team_id = jp.id
  left join public.players p on p.team_id = t.id and p.shirt_number = v.n;

-- Estatísticas e momento do jogo da rodada 1
insert into public.match_stats (match_id, team_id, shots, shots_on_target, corners, fouls, offsides, possession)
select m.id, t.id,
       case when t.is_own_club then 12 else 8 end,
       case when t.is_own_club then 6  else 3 end,
       case when t.is_own_club then 5  else 4 end,
       case when t.is_own_club then 11 else 14 end,
       case when t.is_own_club then 2  else 1 end,
       case when t.is_own_club then 56 else 44 end
  from public.matches m
  join public.teams t on t.id in (m.home_team_id, m.away_team_id)
  join public.teams h on h.id = m.home_team_id and h.slug = 'jovem-plan'
  join public.teams a on a.id = m.away_team_id and a.slug = 'unidos';

insert into public.match_momentum (match_id, half, bucket_start, home_pressure, away_pressure)
select m.id, case when g < 45 then 1 else 2 end, g, (g * 7) % 9, (g * 3) % 7
  from public.matches m
  join public.teams h on h.id = m.home_team_id and h.slug = 'jovem-plan'
  join public.teams a on a.id = m.away_team_id and a.slug = 'unidos'
  cross join generate_series(0, 85, 5) g;

-- Resultados dos outros jogos (sem lance a lance)
update public.matches m set home_score = v.hs, away_score = v.aws
  from (values ('atletico','real-norte',3,0), ('cerrado','estrela',1,1),
               ('unidos','cerrado',2,0),      ('estrela','real-norte',2,1)) as v(h, a, hs, aws),
       public.teams h, public.teams a
 where h.slug = v.h and a.slug = v.a and m.home_team_id = h.id and m.away_team_id = a.id;

-- Encerra as rodadas 1 e 2 -> a classificação é calculada sozinha
update public.matches set status = 'encerrado' where round in (1,2);

-- O encerramento acima não deve disparar alertas antigos
delete from public.notification_outbox;

-- Notícias
insert into public.news (title, slug, category, summary, content, published) values
  ('Jovem Plan vence na estreia (exemplo)', 'exemplo-estreia', 'pos_jogo',
   'Notícia de demonstração.', 'Texto de demonstração. Substitua pelo conteúdo real.', true),
  ('Peneira da base (exemplo)', 'exemplo-peneira', 'base_peneira',
   'Notícia de demonstração.', 'Texto de demonstração. Substitua pelo conteúdo real.', true);

commit;

-- Conferência
select position, team_name, points, played, wins, draws, losses,
       goals_for, goals_against, goal_difference, performance, zone
  from public.standings_view order by position;

-- =====================================================================
-- DEPOIS: crie seu usuário em Authentication > Users e vire admin com:
-- update public.profiles set role = 'admin'
--  where id = (select id from auth.users where email = 'SEU_EMAIL');
-- =====================================================================
