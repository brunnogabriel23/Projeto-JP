-- Página inicial: torneios do clube e selo de atual campeão.
-- Rodar depois do 01_schema.sql e do 05_elenco_e_jogo_teste.sql (pode rodar mais de uma vez).
begin;

alter table public.competitions add column if not exists is_champion boolean not null default false;
alter table public.competitions add column if not exists logo_url text;

-- Atual campeão. Confira o ano da conquista (aqui: 2026) em Cadastros > Campeonatos.
insert into public.competitions (name, season, slug, is_champion)
values ('Copa Monjolo Veteranos', 2026, 'copa-monjolo-veteranos-2026', true)
on conflict (slug) do nothing;

insert into public.competition_teams (competition_id, team_id)
select c.id, t.id from public.competitions c, public.teams t
 where c.slug = 'copa-monjolo-veteranos-2026' and t.is_own_club
on conflict do nothing;

commit;
