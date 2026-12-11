-- Elenco do Tadalafire com gols e jogos antes do app (copafacil.com, 10/12/2026).
-- Rodar depois do 13 (pode rodar mais de uma vez).
begin;

alter table public.players alter column position drop not null;  -- posição do adversário pode ser desconhecida
alter table public.players add column if not exists past_goals int not null default 0 check (past_goals >= 0);
alter table public.players add column if not exists past_games int not null default 0 check (past_games >= 0);
alter table public.teams add column if not exists coach_name text;

update public.teams set coach_name = 'Hiago' where slug = 'tadalafire';

insert into public.players (team_id, full_name, nickname, past_goals, past_games)
select t.id, v.full_name, v.nickname, v.goals, v.games
  from (values
    ('Breno Felipe Martins de Castro', 'Breno Castro', 0, 3),
    ('Carlos Zilson Souza Pinheiro', 'Carlos Zilson', 3, 5),
    ('Danilo Lima Correia', 'Danilo Correia', 0, 2),
    ('Darlucio da Silva e Souza', 'Darlucio', 1, 2),
    ('Denilson Gomes', 'Denilson Gomes', 0, 2),
    ('Diego Jailson', 'Diego Jailson', 0, 3),
    ('Eduardo Muriel Soares Athaides', 'Eduardo Muriel', 3, 1),
    ('Gabriel Gomes Liandro', 'Gabriel Liandro', 5, 6),
    ('Gabriel Ramos Vieira', 'Gabriel Ramos', 0, 2),
    ('Guilherme Charles Menezes dos Santos', 'Guilherme Charles', 4, 4),
    ('Hanry Gonçalves', 'Hanry Gonçalves', 0, 3),
    ('Harthur Morais Siqueira', 'Harthur Siqueira', 2, 2),
    ('Igor de Oliveira', 'Igor Oliveira', 0, 1),
    ('Jailson Costa Ribeiro', 'Jailson Costa', 1, 4),
    ('Jefferson de Souza Santana', 'Jefferson Santana', 0, 4),
    ('Luís Guilherme Pereira da Silva', 'Luís Guilherme', 1, 4),
    ('Maurício Lima dos Santos', 'Maurício Lima', 1, 3),
    ('Paulo Vitor de Souza Pinheiro', 'Paulo Vitor', 0, 1),
    ('Warlen Gonçalves da Silva', 'Warlen Silva', 1, 3),
    ('Wesley de Melo Cardoso', 'Wesley Cardoso', 0, 4)
  ) as v(full_name, nickname, goals, games)
  join public.teams t on t.slug = 'tadalafire'
 where not exists (select 1 from public.players p where p.team_id = t.id and p.full_name = v.full_name);

commit;
