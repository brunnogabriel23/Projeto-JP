-- Atletas favoritos da torcida. A parcial é só do administrador;
-- o resultado fica público quando ele encerra a temporada.
-- Rodar depois do 01_schema.sql (pode rodar mais de uma vez).
begin;

create table if not exists public.fan_seasons (
  season    int primary key,
  closed_at timestamptz            -- nulo = temporada em andamento
);
create unique index if not exists fan_seasons_one_open on public.fan_seasons ((closed_at is null)) where closed_at is null;
insert into public.fan_seasons (season) select 2026 where not exists (select 1 from public.fan_seasons);

create table if not exists public.player_favorites (
  season     int  not null references public.fan_seasons(season) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  player_id  uuid not null references public.players(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (season, user_id, player_id)
);

alter table public.fan_seasons enable row level security;
alter table public.player_favorites enable row level security;
revoke all on public.fan_seasons, public.player_favorites from anon, authenticated;
grant select on public.fan_seasons to anon, authenticated;
grant select on public.player_favorites to authenticated;
drop policy if exists "temporadas visíveis" on public.fan_seasons;
create policy "temporadas visíveis" on public.fan_seasons for select using (true);
drop policy if exists "meus favoritos" on public.player_favorites;
create policy "meus favoritos" on public.player_favorites for select to authenticated
  using (user_id = (select auth.uid()));

-- Marca ou desmarca na temporada em andamento. Devolve true se ficou marcado.
create or replace function public.toggle_favorite(p_player uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_season int;
begin
  if auth.uid() is null then raise exception 'Faça login para favoritar'; end if;
  select s.season into v_season from public.fan_seasons s where s.closed_at is null;
  if v_season is null then raise exception 'Nenhuma temporada em andamento'; end if;
  delete from public.player_favorites f
   where f.season = v_season and f.user_id = auth.uid() and f.player_id = p_player;
  if found then return false; end if;
  if not exists (select 1 from public.players p join public.teams t on t.id = p.team_id and t.is_own_club
                  where p.id = p_player and p.active) then
    raise exception 'Atleta fora do elenco atual';
  end if;
  insert into public.player_favorites (season, user_id, player_id) values (v_season, auth.uid(), p_player);
  return true;
end $$;

-- Parcial da temporada em andamento: somente admin
create or replace function public.get_favorite_partial()
returns table (player_id uuid, fans bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_role('admin') then raise exception 'Sem permissão'; end if;
  return query
    select f.player_id, count(*) from public.player_favorites f
      join public.fan_seasons s on s.season = f.season and s.closed_at is null
     group by f.player_id order by 2 desc, 1;
end $$;

-- Encerra a temporada (divulga o resultado) e abre a seguinte
create or replace function public.close_fan_season()
returns int language plpgsql security definer set search_path = '' as $$
declare v_season int;
begin
  if not public.has_role('admin') then raise exception 'Sem permissão'; end if;
  update public.fan_seasons s set closed_at = now() where s.closed_at is null returning s.season into v_season;
  if v_season is null then raise exception 'Nenhuma temporada em andamento'; end if;
  insert into public.fan_seasons (season) values (v_season + 1);
  return v_season;
end $$;

-- Resultado público: só temporadas encerradas, os 10 mais queridos
create or replace function public.get_favorite_results()
returns table (season int, player_id uuid, fans bigint)
language sql stable security definer set search_path = '' as $$
  select r.season, r.player_id, r.fans from (
    select f.season, f.player_id, count(*) as fans,
           row_number() over (partition by f.season order by count(*) desc, f.player_id) as pos
      from public.player_favorites f
      join public.fan_seasons s on s.season = f.season and s.closed_at is not null
     group by f.season, f.player_id
  ) r where r.pos <= 10 order by r.season desc, r.pos;
$$;

revoke all on function public.toggle_favorite(uuid), public.get_favorite_partial(),
  public.close_fan_season(), public.get_favorite_results() from public, anon, authenticated;
grant execute on function public.toggle_favorite(uuid), public.get_favorite_partial(), public.close_fan_season() to authenticated;
grant execute on function public.get_favorite_results() to anon, authenticated;

commit;
