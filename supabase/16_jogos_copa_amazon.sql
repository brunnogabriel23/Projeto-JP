-- Jogos da Copa Amazon antes da final, com gols, cartões e quem jogou (copafacil.com).
-- Rodar depois do 15 (pode rodar mais de uma vez).
begin;

insert into public.teams (name, short_name, slug, crest_url) values
  ('Amazon FC', 'AMZ', 'amazon-fc', '/amazon-fc.png'),
  ('Estância Free', 'EST', 'estancia-free', '/estancia-free.png'),
  ('Só Canelas', 'SCA', 'so-canelas', '/so-canelas.png'),
  ('Ceilândinha F.C', 'CEI', 'ceilandinha', '/ceilandinha.png'),
  ('Nova Geração', 'NGE', 'nova-geracao', '/nova-geracao.png'),
  ('Juventude', 'JUV', 'juventude', '/juventude.png')
on conflict (slug) do nothing;

create temp table jogo (slug text, kickoff timestamptz, home boolean, stage text) on commit drop;
insert into jogo values
  ('amazon-fc', '2026-10-27 21:40-03'::timestamptz, false, null),
  ('estancia-free', '2026-11-02 20:30-03'::timestamptz, true, null),
  ('so-canelas', '2026-11-10 19:45-03'::timestamptz, false, null),
  ('ceilandinha', '2026-11-16 21:35-03'::timestamptz, true, null),
  ('nova-geracao', '2026-11-25 20:00-03'::timestamptz, false, 'Quartas de final'),
  ('juventude', '2026-12-02 21:00-03'::timestamptz, false, 'Semifinal');

-- só os jogos que ainda não existem; os lances abaixo entram apenas para eles
create temp table novo (slug text, id uuid, ours uuid, theirs uuid) on commit drop;
with inserted as (
  insert into public.matches (competition_id, home_team_id, away_team_id, kickoff_at, stage, status, counts_for_standings)
  select c.id, case when j.home then us.id else them.id end, case when j.home then them.id else us.id end,
         j.kickoff, j.stage, 'encerrado', false
    from jogo j
    join public.competitions c on c.slug = 'copa-amazon-2026'
    join public.teams us on us.is_own_club
    join public.teams them on them.slug = j.slug
   where not exists (select 1 from public.matches m where m.competition_id = c.id and m.kickoff_at = j.kickoff)
  returning id, kickoff_at, home_team_id, away_team_id
)
insert into novo
select j.slug, i.id, case when j.home then i.home_team_id else i.away_team_id end,
       case when j.home then i.away_team_id else i.home_team_id end
  from inserted i join jogo j on j.kickoff = i.kickoff_at;

-- o placar é calculado a partir dos gols
insert into public.match_events (match_id, team_id, type, player_id, player_label)
select n.id, case when e.ours then n.ours else n.theirs end, e.type::public.event_type, p.id, e.label
  from (values
  ('amazon-fc', true, 'gol', 'Pedro Henrique de Araújo', null),
  ('amazon-fc', false, 'gol', null, 'Winderson Thaynan'),
  ('amazon-fc', true, 'cartao_vermelho', 'Eder Junior Pertronilio da Silva', null),
  ('amazon-fc', true, 'cartao_amarelo', 'Pedro Henrique de Araújo', null),
  ('estancia-free', true, 'gol', 'Davi Gabriel Ponte Soares', null),
  ('estancia-free', true, 'gol', 'Davi Gabriel Ponte Soares', null),
  ('estancia-free', true, 'gol', 'Eliseu Custódio', null),
  ('estancia-free', true, 'gol', 'Eliseu Custódio', null),
  ('estancia-free', true, 'gol', 'Eliseu Custódio', null),
  ('estancia-free', false, 'gol', null, 'Arthur Bertunes'),
  ('estancia-free', false, 'gol', null, 'Arthur Bertunes'),
  ('estancia-free', false, 'gol', null, 'Rodney Magno'),
  ('estancia-free', true, 'cartao_amarelo', 'Eliseu Custódio', null),
  ('so-canelas', true, 'gol', 'Eder Junior Pertronilio da Silva', null),
  ('so-canelas', true, 'gol', 'Eder Junior Pertronilio da Silva', null),
  ('so-canelas', false, 'gol', null, 'Michel Rayan'),
  ('so-canelas', false, 'gol', null, 'Michel Rayan'),
  ('ceilandinha', true, 'gol', 'David Rodrigues da Silva', null),
  ('ceilandinha', true, 'gol', 'David Rodrigues da Silva', null),
  ('ceilandinha', true, 'gol', 'David Rodrigues da Silva', null),
  ('ceilandinha', true, 'gol', 'Eliseu Custódio', null),
  ('ceilandinha', true, 'gol', 'Eliseu Custódio', null),
  ('ceilandinha', true, 'gol', 'Eliseu Custódio', null),
  ('ceilandinha', true, 'gol', 'Eliseu Custódio', null),
  ('ceilandinha', true, 'gol', 'Kalil Alves Pereira', null),
  ('ceilandinha', true, 'gol', 'Kalil Alves Pereira', null),
  ('ceilandinha', true, 'gol', 'Pedro Henrique de Araújo', null),
  ('ceilandinha', true, 'gol', 'Yan Vitor Paiva', null),
  ('ceilandinha', false, 'gol', null, 'José Alexandre'),
  ('ceilandinha', false, 'gol', null, 'Ryan Matheus'),
  ('nova-geracao', true, 'gol', 'Eliseu Custódio', null),
  ('nova-geracao', true, 'gol', 'Patrick Rodrigues', null),
  ('nova-geracao', true, 'gol', 'Pedro Henrique de Araújo', null),
  ('nova-geracao', true, 'gol', 'Pedro Henrique de Araújo', null),
  ('nova-geracao', true, 'gol', 'Pedro Henrique de Araújo', null),
  ('nova-geracao', true, 'gol', 'Pedro Henrique de Araújo', null),
  ('nova-geracao', false, 'gol', null, 'Jorge Hugo'),
  ('nova-geracao', false, 'gol', null, 'Adryan Alves'),
  ('juventude', true, 'gol', 'Eliseu Custódio', null),
  ('juventude', true, 'gol', 'Eliseu Custódio', null),
  ('juventude', true, 'gol', 'Kalil Alves Pereira', null),
  ('juventude', true, 'gol', 'Kalil Alves Pereira', null),
  ('juventude', false, 'gol', null, 'Alexandre Ribeiro'),
  ('juventude', false, 'gol', null, 'Francisco Islan')
  ) as e(slug, ours, type, athlete, label)
  join novo n on n.slug = e.slug
  left join public.players p on p.team_id = n.ours and e.ours
       and lower(p.full_name) in (lower(e.athlete), lower(case e.athlete
             when 'Eder Junior Pertronilio da Silva' then 'Eder Junio Petronilio da Silva'
             when 'Yan Vitor Paiva' then 'Yan Vitor Paiva da Slva' end));

insert into public.match_lineups (match_id, team_id, player_id, role)
select n.id, n.ours, p.id, 'titular'
  from (values
  ('amazon-fc', 'Davi Gabriel Ponte Soares'),
  ('amazon-fc', 'Eder Junior Pertronilio da Silva'),
  ('amazon-fc', 'Eliseu Custódio'),
  ('amazon-fc', 'Gabriel Soares Pereira'),
  ('amazon-fc', 'Jordan Araujo'),
  ('amazon-fc', 'Luis Henrique Oliveira de Castro'),
  ('amazon-fc', 'Marcos Paulo Campos Barreto'),
  ('amazon-fc', 'Micael de Araújo'),
  ('amazon-fc', 'Pedro Lucas Borges Carvalho'),
  ('amazon-fc', 'Pedro Henrique de Araújo'),
  ('amazon-fc', 'Yan Vitor Paiva'),
  ('estancia-free', 'Davi Gabriel Ponte Soares'),
  ('estancia-free', 'David Rodrigues da Silva'),
  ('estancia-free', 'Eliseu Custódio'),
  ('estancia-free', 'Luís Guilherme Souza Silva'),
  ('estancia-free', 'Marcos Paulo Campos Barreto'),
  ('estancia-free', 'Micael de Araújo'),
  ('estancia-free', 'Patrick Rodrigues'),
  ('estancia-free', 'Pedro Lucas Borges Carvalho'),
  ('estancia-free', 'Pedro Henrique de Araújo'),
  ('estancia-free', 'Yan Vitor Paiva'),
  ('so-canelas', 'David Rodrigues da Silva'),
  ('so-canelas', 'Eder Junior Pertronilio da Silva'),
  ('so-canelas', 'Gabriel Ribeiro de Souza'),
  ('so-canelas', 'Marcos Paulo Campos Barreto'),
  ('so-canelas', 'Micael de Araújo'),
  ('so-canelas', 'Patrick Rodrigues'),
  ('so-canelas', 'Pedro Lucas Borges Carvalho'),
  ('so-canelas', 'Yan Vitor Paiva'),
  ('ceilandinha', 'Davi Gabriel Ponte Soares'),
  ('ceilandinha', 'David Rodrigues da Silva'),
  ('ceilandinha', 'Eder Junior Pertronilio da Silva'),
  ('ceilandinha', 'Eliseu Custódio'),
  ('ceilandinha', 'Gabriel Soares Pereira'),
  ('ceilandinha', 'Kalil Alves Pereira'),
  ('ceilandinha', 'Luís Guilherme Souza Silva'),
  ('ceilandinha', 'Patrick Rodrigues'),
  ('ceilandinha', 'Pedro Henrique de Araújo'),
  ('ceilandinha', 'Yan Vitor Paiva'),
  ('nova-geracao', 'Davi Gabriel Ponte Soares'),
  ('nova-geracao', 'David Rodrigues da Silva'),
  ('nova-geracao', 'Eder Junior Pertronilio da Silva'),
  ('nova-geracao', 'Eliseu Custódio'),
  ('nova-geracao', 'Jordan Araujo'),
  ('nova-geracao', 'Kalil Alves Pereira'),
  ('nova-geracao', 'Marcos Paulo Campos Barreto'),
  ('nova-geracao', 'Micael de Araújo'),
  ('nova-geracao', 'Patrick Rodrigues'),
  ('nova-geracao', 'Pedro Henrique de Araújo'),
  ('nova-geracao', 'Yan Vitor Paiva'),
  ('juventude', 'Eliseu Custódio'),
  ('juventude', 'Kalil Alves Pereira')
  ) as l(slug, athlete)
  join novo n on n.slug = l.slug
  join public.players p on p.team_id = n.ours
       and lower(p.full_name) in (lower(l.athlete), lower(case l.athlete
             when 'Eder Junior Pertronilio da Silva' then 'Eder Junio Petronilio da Silva'
             when 'Yan Vitor Paiva' then 'Yan Vitor Paiva da Slva' end));

-- gols e jogos agora vêm das partidas: zera os totais para não contar em dobro
update public.competition_players cp set past_goals = 0, past_games = 0
  from public.competitions c where c.id = cp.competition_id and c.slug = 'copa-amazon-2026'
   and exists (select 1 from novo);

commit;
