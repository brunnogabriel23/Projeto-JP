-- Elenco do Jovem Plan na Copa Amazon (copafacil.com, 10/12/2026). Cada campeonato tem o seu.
-- Rodar depois do 14 (pode rodar mais de uma vez).
begin;

create table if not exists public.competition_players (
  competition_id uuid not null references public.competitions(id) on delete cascade,
  player_id      uuid not null references public.players(id) on delete cascade,
  past_goals     int not null default 0 check (past_goals >= 0),   -- antes do app
  past_games     int not null default 0 check (past_games >= 0),
  primary key (competition_id, player_id)
);
alter table public.competition_players enable row level security;
revoke all on public.competition_players from anon, authenticated;
grant all on public.competition_players to service_role;
grant select on public.competition_players to anon, authenticated;
grant insert, update, delete on public.competition_players to authenticated;
drop policy if exists "leitura publica" on public.competition_players;
create policy "leitura publica" on public.competition_players for select using (true);
drop policy if exists "admin gerencia" on public.competition_players;
create policy "admin gerencia" on public.competition_players for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));

create temp table elenco (full_name text, nickname text, goals int, games int, old_name text) on commit drop;
insert into elenco values
  ('Alan Augusto dos Santos Costa', 'Alan Augusto', 0, 0, null),
  ('Davi Gabriel Ponte Soares', 'Davi Gabriel', 2, 4, null),
  ('David Rodrigues da Silva', 'David Rodrigues', 3, 4, null),
  ('Eder Junior Pertronilio da Silva', 'Eder', 2, 4, 'Eder Junio Petronilio da Silva'),
  ('Eliseu Custódio', 'Eliseu', 10, 5, null),
  ('Gabriel Ribeiro de Souza', 'Gabriel Ribeiro', 0, 1, null),
  ('Gabriel Soares Pereira', 'Gabriel Soares', 0, 2, 'Gabriel Soares Pereira'),
  ('Ismael Ribeiro dos Santos', 'Ismael', 0, 0, null),
  ('Jordan Araujo', 'Jordan', 0, 2, null),
  ('João Pedro Mendonça', 'João Pedro', 0, 0, null),
  ('Kalil Alves Pereira', 'Kalil', 4, 3, null),
  ('Luan Ramos', 'Luan Ramos', 0, 0, null),
  ('Luis Henrique Oliveira de Castro', 'Luis Henrique', 0, 1, null),
  ('Luís Guilherme Souza Silva', 'Luís Guilherme', 0, 2, null),
  ('Marcos Paulo Campos Barreto', 'Marcos Paulo', 0, 4, null),
  ('Micael de Araújo', 'Micael', 0, 4, null),
  ('Patrick Rodrigues', 'Patrick', 1, 4, null),
  ('Pedro Henrique de Araújo', 'Pedro Henrique', 6, 4, null),
  ('Pedro Lucas Borges Carvalho', 'Pedro Lucas', 0, 3, null),
  ('Yan Vitor Paiva', 'Yan', 1, 5, 'Yan Vitor Paiva da Slva');

insert into public.players (team_id, full_name, nickname)
select t.id, e.full_name, e.nickname
  from elenco e join public.teams t on t.is_own_club
 where not exists (select 1 from public.players p where p.team_id = t.id
                    and lower(p.full_name) in (lower(e.full_name), lower(e.old_name)));

insert into public.competition_players (competition_id, player_id, past_goals, past_games)
select distinct on (e.full_name) c.id, p.id, e.goals, e.games
  from elenco e
  join public.teams t on t.is_own_club
  join public.players p on p.team_id = t.id and lower(p.full_name) in (lower(e.full_name), lower(e.old_name))
  join public.competitions c on c.slug = 'copa-amazon-2026'
 order by e.full_name, p.created_at
on conflict (competition_id, player_id) do nothing;

commit;
