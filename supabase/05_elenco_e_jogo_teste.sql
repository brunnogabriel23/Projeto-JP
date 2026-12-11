-- ELENCO DO JOVEM PLAN (lista LIDESPDF) + AMISTOSO DE TESTE
-- Rodar depois do 01 e do 03. Pode rodar mesmo se já rodou o 02: os exemplos fictícios são apagados.
-- Números = ordem da lista (provisórios, NÃO são as camisas). Apelidos = primeiro nome.
-- Rode uma vez só.
begin;

delete from public.news where slug like 'exemplo-%';
delete from public.competitions where slug = 'amador-exemplo-2026';
delete from public.players where full_name like 'Jogador Exemplo %';
delete from public.teams where not is_own_club and name like 'Exemplo %';
delete from public.venues where name like 'Campo de Exemplo%';

insert into public.teams (name, short_name, slug, primary_color, secondary_color, is_own_club, crest_url)
select 'Jovem Plan', 'JPL', 'jovem-plan', '#FF4500', '#000000', true, '/escudo.png'
 where not exists (select 1 from public.teams where is_own_club);

insert into public.players (team_id, shirt_number, full_name, nickname, position)
select t.id, v.n, v.full_name, v.nickname, v.pos::public.player_position
  from public.teams t,
  (values
  (1, 'Anderson Pereira da Silva', 'Anderson', 'zagueiro'),
  (2, 'Antonio Carlos Soares Melo', 'Antonio', 'atacante'),
  (3, 'Briguel Borges Machado', 'Briguel', 'volante'),
  (4, 'Caio Felipe Martins Rodrigues', 'Caio Felipe', 'meia'),
  (5, 'Carlos Henrique Alves de Azevedo', 'Carlos', 'atacante'),
  (6, 'Davi Oliveira Viana', 'Davi', 'lateral'),
  (7, 'Eder Junio Petronilio da Silva', 'Eder', 'atacante'),
  (8, 'Fabio Guedes Pereria', 'Fabio', 'zagueiro'),
  (9, 'Fabricio Teixeira da Silva', 'Fabricio', 'lateral'),
  (10, 'Felipe Fernando Sousa Costa', 'Felipe', 'atacante'),
  (11, 'Gabriel da Silva Garção', 'Gabriel Garção', 'atacante'),
  (12, 'Gabriel Soares Pereira', 'Gabriel Soares', 'zagueiro'),
  (13, 'Giovanny da Silva Alves Fôlha dos Santos', 'Giovanny', 'atacante'),
  (14, 'Gustavo Soares da Rocha', 'Gustavo', 'meia'),
  (15, 'Higor Alex Marques da Silva Dias', 'Higor', 'zagueiro'),
  (16, 'Jeférson Cardoso de Araújo', 'Jeférson Cardoso', 'zagueiro'),
  (17, 'Jeferson Matheus Nery Silva', 'Jeferson Matheus', 'lateral'),
  (18, 'João Pereira de Souza', 'João Pereira', 'meia'),
  (19, 'João Victor de Souza Almeida', 'João Victor', 'goleiro'),
  (20, 'Junior Breno Garces da Silva', 'Junior Breno', 'meia'),
  (21, 'Klysman Henrique Sousa da Silva', 'Klysman', 'atacante'),
  (22, 'Marcelo Dias dos Santos Miranda', 'Marcelo', 'meia'),
  (23, 'Marco Pollo Sousa de Pinho', 'Marco Pollo', 'atacante'),
  (24, 'Raí dos Santos Pereira', 'Raí', 'meia'),
  (25, 'Raphael Araújo dos Santos', 'Raphael', 'meia'),
  (26, 'Romario Queiroz Alves', 'Romario', 'atacante'),
  (27, 'Wellington Henrique da Silva de Souza', 'Wellington', 'zagueiro'),
  (28, 'William Santos Carvalho', 'William', 'goleiro'),
  (29, 'Wisman Oliveira dos Santos', 'Wisman', 'meia'),
  (30, 'Yan Vitor Paiva da Slva', 'Yan', 'atacante')
  ) as v(n, full_name, nickname, pos)
 where t.is_own_club;

insert into public.teams (name, short_name, slug) values ('Adversário Teste', 'ADV', 'adversario-teste');

insert into public.matches (home_team_id, away_team_id, kickoff_at, home_formation)
select jp.id, adv.id, '2026-12-13 15:00-03', '4-3-3'
  from public.teams jp, public.teams adv
 where jp.is_own_club and adv.slug = 'adversario-teste';

insert into public.match_lineups (match_id, team_id, player_id, role, formation_slot)
select m.id, p.team_id, p.id, v.role::public.lineup_role, v.slot
  from (values
  (19, 'titular', 1),
  (6, 'titular', 2),
  (1, 'titular', 3),
  (8, 'titular', 4),
  (9, 'titular', 5),
  (4, 'titular', 6),
  (3, 'titular', 7),
  (14, 'titular', 8),
  (2, 'titular', 9),
  (5, 'titular', 10),
  (7, 'titular', 11),
  (28, 'reserva', null::int),
  (12, 'reserva', null::int),
  (17, 'reserva', null::int),
  (22, 'reserva', null::int),
  (24, 'reserva', null::int),
  (10, 'reserva', null::int),
  (11, 'reserva', null::int)
  ) as v(n, role, slot)
  join public.teams jp on jp.is_own_club
  join public.players p on p.team_id = jp.id and p.shirt_number = v.n and p.active
  join public.teams adv on adv.slug = 'adversario-teste'
  join public.matches m on m.away_team_id = adv.id and m.home_team_id = jp.id;

commit;
