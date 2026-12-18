-- Formato do campeonato: Liga (todos contra todos, os primeiros vão ao mata-mata)
-- ou Copa (grupos + tabela geral; os primeiros de cada grupo vão ao mata-mata).
-- Também completa o Grupo B da Copa Monjolo Veteranos (Resenha FC e os jogos dos outros times).
-- Rodar depois do 23 (pode rodar mais de uma vez).
begin;

alter table public.competitions add column if not exists format text not null default 'liga';
alter table public.competitions drop constraint if exists competitions_format_check;
alter table public.competitions add constraint competitions_format_check check (format in ('liga', 'copa'));
-- Liga: quantos vão ao mata-mata. Copa: quantos por grupo.
comment on column public.competitions.qualification_spots is 'Liga: classificados ao mata-mata. Copa: classificados por grupo.';

alter table public.competition_teams add column if not exists group_name text;

-- Tabela com posição geral e posição no grupo; não há mais faixa de rebaixamento
drop view if exists public.standings_view;
create view public.standings_view with (security_invoker = true) as
with ranked as (
  select s.*, t.name as team_name, t.short_name, t.crest_url, t.is_own_club, ct.group_name,
         row_number() over (partition by s.competition_id order by
           s.points desc, s.wins desc, s.goal_difference desc, s.goals_for desc, t.name)::int as position,
         row_number() over (partition by s.competition_id, ct.group_name order by
           s.points desc, s.wins desc, s.goal_difference desc, s.goals_for desc, t.name)::int as group_position,
         count(*) over (partition by s.competition_id) as total
    from public.standings s
    join public.teams t on t.id = s.team_id
    left join public.competition_teams ct on ct.competition_id = s.competition_id and ct.team_id = s.team_id
)
select r.*, c.format,
       case when (case when c.format = 'copa' then r.group_position else r.position end) <= c.qualification_spots
            then 'classificacao' end as zone
  from ranked r join public.competitions c on c.id = r.competition_id;
grant select on public.standings_view to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- Copa Monjolo Veteranos: Grupo B completo
-- ---------------------------------------------------------------------
create temp table alvo on commit drop as
  select id from public.competitions
   where lower(name) like '%monjolo%'
   order by (lower(name) like '%veteran%') desc, created_at desc limit 1;
do $$ begin
  if not exists (select 1 from alvo) then
    raise exception 'Não achei a Copa Monjolo Veteranos cadastrada. Confira o nome do campeonato no admin.';
  end if;
end $$;

-- vira Copa só na primeira vez (2 por grupo; dá para mudar no painel depois)
update public.competitions c set format = 'copa', qualification_spots = 2
  from alvo a where c.id = a.id and c.format <> 'copa';

insert into public.teams (name, short_name, slug, crest_url) values
  ('Resenha FC', 'RES', 'resenha-fc', '/resenha-fc.png'),
  ('S. E. Venus', 'SEV', 'se-venus', '/se-venus.jpg'),
  ('Cabeceiras Master', 'CAM', 'cabeceiras-master', '/cabeceiras-master.jpg')
on conflict (slug) do nothing;
update public.teams set crest_url = '/' || slug || case slug when 'resenha-fc' then '.png' else '.jpg' end
 where slug in ('resenha-fc', 'se-venus', 'cabeceiras-master') and crest_url is null;

insert into public.competition_teams (competition_id, team_id)
select a.id, t.id from alvo a
  join public.teams t on t.is_own_club or t.slug in ('resenha-fc', 'se-venus', 'cabeceiras-master')
on conflict do nothing;
update public.competition_teams ct set group_name = 'B'
  from alvo a, public.teams t
 where ct.competition_id = a.id and t.id = ct.team_id and ct.group_name is null
   and (t.is_own_club or t.slug in ('resenha-fc', 'se-venus', 'cabeceiras-master'));

insert into public.venues (name, address)
select 'Arena Resenha', 'Planaltina-DF'
 where not exists (select 1 from public.venues where lower(name) = 'arena resenha');

-- jogos do grupo sem o Jovem Plan (copamonjolo.com.br, 18/12/2026)
insert into public.matches (competition_id, round, home_team_id, away_team_id, venue_id, kickoff_at,
                            status, home_score, away_score, counts_for_standings)
select a.id, g.rodada, h.id, v.id, (select id from public.venues where lower(name) = 'arena resenha' limit 1),
       g.kickoff::timestamptz, 'encerrado', g.hs, g.as_, true
  from (values
    ('2026-12-05 12:20-03', 1, 'resenha-fc',        'se-venus',   4, 1),
    ('2026-12-12 13:30-03', 2, 'cabeceiras-master', 'resenha-fc', 3, 6)
  ) as g(kickoff, rodada, home, away, hs, as_)
  join alvo a on true
  join public.teams h on h.slug = g.home
  join public.teams v on v.slug = g.away
 where not exists (select 1 from public.matches m
                    where m.competition_id = a.id and m.home_team_id = h.id and m.away_team_id = v.id);

commit;
