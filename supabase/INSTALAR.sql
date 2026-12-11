-- =====================================================================
-- JOVEM PLAN — INSTALAÇÃO COMPLETA, só com dados reais.
-- Rode UMA vez, num projeto Supabase novo: SQL Editor > cole tudo > Run.
-- Se der erro, nada é gravado.
-- =====================================================================
begin;

-- >>> 01_schema.sql
-- =====================================================================
-- JOVEM PLAN OFICIAL — FASE 1: SCHEMA
-- Rodar UMA vez, num projeto Supabase novo (SQL Editor > New query > Run).
-- Tudo dentro de uma transação: se algo falhar, nada é aplicado.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. TIPOS
-- ---------------------------------------------------------------------
create type public.user_role      as enum ('torcedor','redator','mesario','admin');
create type public.match_status   as enum ('pre_jogo','primeiro_tempo','intervalo','segundo_tempo','acrescimos','penaltis','encerrado','adiado');
create type public.player_position as enum ('goleiro','zagueiro','lateral','volante','meia','atacante');
create type public.lineup_role    as enum ('titular','reserva');
create type public.absence_reason as enum ('lesao','suspensao','outro');
create type public.event_type     as enum (
  'gol','gol_penalti','gol_contra','penalti_perdido',
  'cartao_amarelo','segundo_amarelo','cartao_vermelho',
  'substituicao','lance_importante',
  'disputa_penalti_gol','disputa_penalti_erro'
);
create type public.news_category  as enum ('pre_jogo','pos_jogo','reforcos','base_peneira','comunicado_oficial');

-- ---------------------------------------------------------------------
-- 2. TABELAS
-- ---------------------------------------------------------------------

-- Perfil de todo usuário (torcedor, inclusive anônimo, e equipe do clube)
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  nickname    text check (char_length(nickname) between 2 and 30),
  role        public.user_role not null default 'torcedor',
  created_at  timestamptz not null default now()
);

create table public.teams (
  id              uuid primary key default gen_random_uuid(),
  name            text not null unique,
  short_name      text not null check (char_length(short_name) <= 5),
  slug            text not null unique,
  crest_url       text,
  primary_color   text,
  secondary_color text,
  is_own_club     boolean not null default false,
  created_at      timestamptz not null default now()
);
-- Só pode existir um "nosso clube"
create unique index teams_one_own_club on public.teams (is_own_club) where is_own_club;

create table public.venues (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  address    text,
  latitude   numeric(9,6),
  longitude  numeric(9,6),
  maps_url   text,
  created_at timestamptz not null default now()
);

create table public.competitions (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null,
  season              int  not null,
  slug                text not null unique,
  half_minutes        int  not null default 45 check (half_minutes between 10 and 45),
  points_win          int  not null default 3,
  points_draw         int  not null default 1,
  qualification_spots int  not null default 4,
  relegation_spots    int  not null default 2,
  created_at          timestamptz not null default now()
);

create table public.competition_teams (
  competition_id    uuid not null references public.competitions(id) on delete cascade,
  team_id           uuid not null references public.teams(id) on delete cascade,
  points_adjustment int  not null default 0,  -- punições / bônus do regulamento
  primary key (competition_id, team_id)
);

create table public.players (
  id           uuid primary key default gen_random_uuid(),
  team_id      uuid not null references public.teams(id) on delete cascade,
  full_name    text not null,
  nickname     text not null,
  position     public.player_position not null,
  shirt_number int check (shirt_number between 1 and 99),
  photo_url    text,
  active       boolean not null default true,
  created_at   timestamptz not null default now()
);
create unique index players_shirt_unique on public.players (team_id, shirt_number) where active;

-- Desfalques. Não registre diagnóstico: o conteúdo é público.
create table public.player_absences (
  id        uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  reason    public.absence_reason not null,
  starts_on date not null default current_date,
  ends_on   date,
  check (ends_on is null or ends_on >= starts_on)
);

create table public.matches (
  id                   uuid primary key default gen_random_uuid(),
  competition_id       uuid references public.competitions(id) on delete cascade,
  round                int,
  home_team_id         uuid not null references public.teams(id),
  away_team_id         uuid not null references public.teams(id),
  venue_id             uuid references public.venues(id) on delete set null,
  kickoff_at           timestamptz not null,
  status               public.match_status not null default 'pre_jogo',
  home_score           int not null default 0 check (home_score >= 0),
  away_score           int not null default 0 check (away_score >= 0),
  home_penalties       int check (home_penalties >= 0),
  away_penalties       int check (away_penalties >= 0),
  -- Cronômetro: minuto = clock_base_minute + minutos desde period_started_at
  period_started_at    timestamptz,
  clock_base_minute    int not null default 0,
  first_half_stoppage  int not null default 0,
  second_half_stoppage int not null default 0,
  home_formation       text,
  away_formation       text,
  coach_name           text,          -- técnico do Jovem Plan na partida
  youtube_url          text,
  instagram_url        text,
  counts_for_standings boolean not null default true,  -- false em mata-mata
  finished_at          timestamptz,
  created_at           timestamptz not null default now(),
  check (home_team_id <> away_team_id)
);

create table public.match_lineups (
  match_id       uuid not null references public.matches(id) on delete cascade,
  team_id        uuid not null references public.teams(id),
  player_id      uuid not null references public.players(id),
  role           public.lineup_role not null,
  formation_slot int check (formation_slot between 1 and 11),
  pos_x          numeric(5,2) check (pos_x between 0 and 100),  -- % da largura do campo
  pos_y          numeric(5,2) check (pos_y between 0 and 100),  -- % do comprimento (0 = próprio gol)
  is_captain     boolean not null default false,
  primary key (match_id, player_id),
  unique (match_id, team_id, formation_slot)
);

create table public.match_events (
  id               uuid primary key default gen_random_uuid(),
  match_id         uuid not null references public.matches(id) on delete cascade,
  team_id          uuid references public.teams(id),   -- time de QUEM fez o lance
  type             public.event_type not null,
  player_id        uuid references public.players(id),
  player_label     text,                                -- adversário sem cadastro
  assist_player_id uuid references public.players(id),
  player_in_id     uuid references public.players(id),
  player_out_id    uuid references public.players(id),
  period           public.match_status,
  minute           int check (minute >= 0),
  stoppage_minute  int check (stoppage_minute > 0),
  description      text,
  client_event_id  uuid unique,  -- evita lance duplicado se o mesário reenviar sem sinal
  created_by       uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at       timestamptz not null default now(),
  check (type = 'lance_importante' or team_id is not null),
  check (type <> 'substituicao' or (player_in_id is not null and player_out_id is not null)),
  check (assist_player_id is null or assist_player_id is distinct from player_id)
);

create table public.match_stats (
  match_id        uuid not null references public.matches(id) on delete cascade,
  team_id         uuid not null references public.teams(id),
  shots           int not null default 0 check (shots >= 0),
  shots_on_target int not null default 0 check (shots_on_target >= 0),
  corners         int not null default 0 check (corners >= 0),
  fouls           int not null default 0 check (fouls >= 0),
  offsides        int not null default 0 check (offsides >= 0),
  possession      int not null default 50 check (possession between 0 and 100),
  primary key (match_id, team_id)
);

-- Gráfico "Momento do Jogo": um registro por bloco de 5 minutos
create table public.match_momentum (
  match_id      uuid not null references public.matches(id) on delete cascade,
  half          int  not null check (half in (1,2)),
  bucket_start  int  not null check (bucket_start >= 0 and bucket_start % 5 = 0),
  home_pressure int  not null default 0 check (home_pressure >= 0),
  away_pressure int  not null default 0 check (away_pressure >= 0),
  primary key (match_id, half, bucket_start)
);

create table public.standings (
  competition_id  uuid not null references public.competitions(id) on delete cascade,
  team_id         uuid not null references public.teams(id) on delete cascade,
  played          int not null default 0,
  wins            int not null default 0,
  draws           int not null default 0,
  losses          int not null default 0,
  goals_for       int not null default 0,
  goals_against   int not null default 0,
  goal_difference int generated always as (goals_for - goals_against) stored,
  points          int not null default 0,
  performance     numeric(5,1) not null default 0,  -- aproveitamento %
  updated_at      timestamptz not null default now(),
  primary key (competition_id, team_id)
);

create table public.news (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  slug         text not null unique,
  category     public.news_category not null,
  summary      text,
  content      text not null default '',
  cover_url    text,
  match_id     uuid references public.matches(id) on delete set null,
  author_id    uuid default auth.uid() references public.profiles(id) on delete set null,
  published    boolean not null default false,
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Galeria de fotos (de partida e/ou de notícia)
create table public.media (
  id         uuid primary key default gen_random_uuid(),
  match_id   uuid references public.matches(id) on delete cascade,
  news_id    uuid references public.news(id) on delete cascade,
  url        text not null,
  caption    text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  check (match_id is not null or news_id is not null)
);

create table public.predictions (
  match_id   uuid not null references public.matches(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  home_goals int  not null check (home_goals between 0 and 30),
  away_goals int  not null check (away_goals between 0 and 30),
  points     int,  -- null até o jogo encerrar: 10 = placar exato, 5 = acertou o resultado
  updated_at timestamptz not null default now(),
  primary key (match_id, user_id)
);

create table public.player_ratings (
  match_id   uuid not null references public.matches(id) on delete cascade,
  player_id  uuid not null references public.players(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  score      int  not null check (score between 0 and 10),
  created_at timestamptz not null default now(),
  primary key (match_id, player_id, user_id)
);

create table public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);

-- Fila de alertas. O envio do Web Push será feito no servidor (Fase 4).
create table public.notification_outbox (
  id         uuid primary key default gen_random_uuid(),
  match_id   uuid not null references public.matches(id) on delete cascade,
  event_id   uuid references public.match_events(id) on delete cascade,
  kind       text not null check (kind in ('inicio','gol','fim')),
  title      text not null,
  body       text not null,
  dedupe_key text not null unique,
  sent_at    timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3. ÍNDICES
-- ---------------------------------------------------------------------
create index players_team_idx        on public.players (team_id);
create index absences_player_idx     on public.player_absences (player_id);
create index matches_kickoff_idx     on public.matches (kickoff_at desc);
create index matches_competition_idx on public.matches (competition_id, status);
create index matches_home_idx        on public.matches (home_team_id);
create index matches_away_idx        on public.matches (away_team_id);
create index lineups_player_idx      on public.match_lineups (player_id);
create index events_match_idx        on public.match_events (match_id, period, minute);
create index events_player_idx       on public.match_events (player_id);
create index events_assist_idx       on public.match_events (assist_player_id);
create index events_in_idx           on public.match_events (player_in_id);
create index news_published_idx      on public.news (published_at desc) where published;
create index news_category_idx       on public.news (category);
create index media_match_idx         on public.media (match_id);
create index media_news_idx          on public.media (news_id);
create index predictions_user_idx    on public.predictions (user_id);
create index ratings_player_idx      on public.player_ratings (player_id);
create index push_user_idx           on public.push_subscriptions (user_id);
create index outbox_pending_idx      on public.notification_outbox (created_at) where sent_at is null;

-- ---------------------------------------------------------------------
-- 4. FUNÇÕES DE PERMISSÃO
-- ---------------------------------------------------------------------
create or replace function public.has_role(variadic roles public.user_role[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
                 where p.id = (select auth.uid()) and p.role = any(roles));
$$;

-- Cria o perfil automaticamente. O papel NUNCA vem dos metadados do cadastro.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Usuários que já existiam antes deste script
insert into public.profiles (id) select id from auth.users on conflict do nothing;

-- Só admin (ou o SQL Editor, onde auth.uid() é nulo) altera papéis
create or replace function public.guard_profile_role()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.has_role('admin') then
    raise exception 'Apenas administradores podem alterar papéis';
  end if;
  return new;
end $$;
create trigger profiles_guard_role before update on public.profiles
  for each row execute function public.guard_profile_role();

-- Mesário opera o ao vivo, mas não muda cadastro do jogo
create or replace function public.guard_match_columns()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not public.has_role('admin')
     and (new.competition_id, new.round, new.home_team_id, new.away_team_id,
          new.venue_id, new.kickoff_at, new.counts_for_standings)
         is distinct from
         (old.competition_id, old.round, old.home_team_id, old.away_team_id,
          old.venue_id, old.kickoff_at, old.counts_for_standings) then
    raise exception 'Apenas administradores alteram os dados cadastrais da partida';
  end if;
  return new;
end $$;
create trigger matches_01_guard before update on public.matches
  for each row execute function public.guard_match_columns();

-- ---------------------------------------------------------------------
-- 5. CRONÔMETRO E LANCES
-- ---------------------------------------------------------------------
create or replace function public.handle_match_clock()
returns trigger language plpgsql set search_path = '' as $$
declare half int;
begin
  if new.status is not distinct from old.status then return new; end if;
  select coalesce((select c.half_minutes from public.competitions c
                   where c.id = new.competition_id), 45) into half;

  case new.status
    when 'primeiro_tempo' then new.clock_base_minute := 0;    new.period_started_at := now();
    when 'intervalo'      then new.clock_base_minute := half; new.period_started_at := null;
    when 'segundo_tempo'  then new.clock_base_minute := half; new.period_started_at := now();
    when 'acrescimos'     then null;  -- acréscimos do 2º tempo: relógio segue correndo
    else new.period_started_at := null;
  end case;

  new.finished_at := case when new.status = 'encerrado' then now() end;
  return new;
end $$;
create trigger matches_02_clock before update of status on public.matches
  for each row execute function public.handle_match_clock();

-- Valida o time do lance e grava período/minuto automaticamente
create or replace function public.prepare_match_event()
returns trigger language plpgsql set search_path = '' as $$
declare m public.matches; half int; elapsed int; lim int;
begin
  select * into m from public.matches where id = new.match_id;
  if new.team_id is not null and new.team_id not in (m.home_team_id, m.away_team_id) then
    raise exception 'O time do lance não participa desta partida';
  end if;
  if tg_op = 'UPDATE' then return new; end if;

  new.period := coalesce(new.period, m.status);
  if new.minute is null and m.period_started_at is not null then
    select coalesce((select c.half_minutes from public.competitions c
                     where c.id = m.competition_id), 45) into half;
    elapsed := m.clock_base_minute
             + floor(extract(epoch from (now() - m.period_started_at)) / 60)::int + 1;
    lim := case when m.status = 'primeiro_tempo' then half else half * 2 end;
    new.minute := least(elapsed, lim);
    if elapsed > lim then new.stoppage_minute := elapsed - lim; end if;
  end if;
  return new;
end $$;
create trigger events_prepare before insert or update on public.match_events
  for each row execute function public.prepare_match_event();

create or replace function public.check_lineup_team()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.matches m where m.id = new.match_id
                 and new.team_id in (m.home_team_id, m.away_team_id))
     or not exists (select 1 from public.players p
                    where p.id = new.player_id and p.team_id = new.team_id) then
    raise exception 'Jogador/time inválido para esta partida';
  end if;
  return new;
end $$;
create trigger lineups_check before insert or update on public.match_lineups
  for each row execute function public.check_lineup_team();

-- Placar calculado a partir dos lances (apagar um gol corrige o placar)
create or replace function public.refresh_match_score()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  mid uuid := case when tg_op = 'DELETE' then old.match_id else new.match_id end;
  kinds public.event_type[] := '{}';
begin
  if tg_op <> 'INSERT' then kinds := kinds || old.type; end if;
  if tg_op <> 'DELETE' then kinds := kinds || new.type; end if;

  -- Trava a partida para dois lances simultâneos não se sobrescreverem
  perform 1 from public.matches where id = mid for update;

  if kinds && '{gol,gol_penalti,gol_contra}'::public.event_type[] then
    update public.matches m set
      home_score = (select count(*) from public.match_events e where e.match_id = m.id and (
                      (e.type in ('gol','gol_penalti') and e.team_id = m.home_team_id) or
                      (e.type = 'gol_contra'           and e.team_id = m.away_team_id))),
      away_score = (select count(*) from public.match_events e where e.match_id = m.id and (
                      (e.type in ('gol','gol_penalti') and e.team_id = m.away_team_id) or
                      (e.type = 'gol_contra'           and e.team_id = m.home_team_id)))
    where m.id = mid;
  end if;

  if kinds && '{disputa_penalti_gol,disputa_penalti_erro}'::public.event_type[] then
    update public.matches m set
      home_penalties = (select count(*) from public.match_events e where e.match_id = m.id
                        and e.type = 'disputa_penalti_gol' and e.team_id = m.home_team_id),
      away_penalties = (select count(*) from public.match_events e where e.match_id = m.id
                        and e.type = 'disputa_penalti_gol' and e.team_id = m.away_team_id)
    where m.id = mid;
  end if;
  return null;
end $$;
create trigger events_score after insert or update or delete on public.match_events
  for each row execute function public.refresh_match_score();

-- Contador de estatísticas do mesário (1 toque), alimentando o gráfico de pressão
create or replace function public.register_stat(
  p_match uuid, p_team uuid, p_stat text, p_delta int default 1)
returns void language plpgsql security definer set search_path = '' as $$
declare m public.matches; half_len int; v_half int; elapsed int; weight int; bucket int;
begin
  if not public.has_role('admin','mesario') then raise exception 'Sem permissão'; end if;
  if p_stat not in ('shots','shots_on_target','corners','fouls','offsides') then
    raise exception 'Estatística inválida: %', p_stat;
  end if;
  if p_delta not in (-1, 1) then raise exception 'Use +1 ou -1'; end if;
  select * into m from public.matches where id = p_match;
  if m.id is null or p_team not in (m.home_team_id, m.away_team_id) then
    raise exception 'Partida ou time inválido';
  end if;

  insert into public.match_stats (match_id, team_id) values (p_match, p_team)
  on conflict do nothing;
  execute format(
    'update public.match_stats set %1$I = greatest(%1$I + $1, 0) where match_id = $2 and team_id = $3',
    p_stat) using p_delta, p_match, p_team;

  weight := case p_stat when 'shots_on_target' then 3 when 'shots' then 2
                        when 'corners' then 1 else 0 end * p_delta;
  if weight = 0 or m.period_started_at is null then return; end if;

  select coalesce((select c.half_minutes from public.competitions c
                   where c.id = m.competition_id), 45) into half_len;
  v_half  := case when m.status = 'primeiro_tempo' then 1 else 2 end;
  elapsed := m.clock_base_minute
           + floor(extract(epoch from (now() - m.period_started_at)) / 60)::int;
  elapsed := greatest(least(elapsed, v_half * half_len - 1), 0);  -- acréscimos caem no último bloco
  bucket  := (elapsed / 5) * 5;

  insert into public.match_momentum (match_id, half, bucket_start)
  values (p_match, v_half, bucket) on conflict do nothing;
  update public.match_momentum set
    home_pressure = greatest(home_pressure + case when p_team = m.home_team_id then weight else 0 end, 0),
    away_pressure = greatest(away_pressure + case when p_team = m.away_team_id then weight else 0 end, 0)
  where match_id = p_match and half = v_half and bucket_start = bucket;
end $$;

-- ---------------------------------------------------------------------
-- 6. CLASSIFICAÇÃO AUTOMÁTICA
-- ---------------------------------------------------------------------
-- Recalcula o campeonato inteiro: simples, e correções nunca somam em dobro.
create or replace function public.recalculate_standings(p_competition uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_competition is null
     or not exists (select 1 from public.competitions where id = p_competition) then
    return;
  end if;
  perform pg_advisory_xact_lock(hashtext(p_competition::text));

  delete from public.standings where competition_id = p_competition;

  insert into public.standings (competition_id, team_id, played, wins, draws, losses,
                                goals_for, goals_against, points, performance)
  with results as (
    select m.home_team_id as team_id, m.home_score as gf, m.away_score as ga
      from public.matches m
     where m.competition_id = p_competition and m.status = 'encerrado' and m.counts_for_standings
    union all
    select m.away_team_id, m.away_score, m.home_score
      from public.matches m
     where m.competition_id = p_competition and m.status = 'encerrado' and m.counts_for_standings
  ), agg as (
    select ct.team_id, ct.points_adjustment,
           count(r.team_id)::int                 as played,
           count(*) filter (where r.gf > r.ga)::int as wins,
           count(*) filter (where r.gf = r.ga)::int as draws,
           count(*) filter (where r.gf < r.ga)::int as losses,
           coalesce(sum(r.gf),0)::int            as gf,
           coalesce(sum(r.ga),0)::int            as ga
      from public.competition_teams ct
      left join results r on r.team_id = ct.team_id
     where ct.competition_id = p_competition
     group by ct.team_id, ct.points_adjustment
  )
  select p_competition, a.team_id, a.played, a.wins, a.draws, a.losses, a.gf, a.ga,
         a.wins * c.points_win + a.draws * c.points_draw + a.points_adjustment,
         case when a.played = 0 then 0 else
           round(100.0 * (a.wins * c.points_win + a.draws * c.points_draw)
                 / (a.played * c.points_win), 1) end
    from agg a
    join public.competitions c on c.id = p_competition;
end $$;

create or replace function public.on_match_changed()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    perform public.recalculate_standings(old.competition_id);
    return null;
  end if;

  if tg_op = 'INSERT' then
    if new.status = 'encerrado' then perform public.recalculate_standings(new.competition_id); end if;
    return null;
  end if;

  if (old.status = 'encerrado' or new.status = 'encerrado')
     and (old.status, old.home_score, old.away_score, old.competition_id,
          old.home_team_id, old.away_team_id, old.counts_for_standings)
         is distinct from
         (new.status, new.home_score, new.away_score, new.competition_id,
          new.home_team_id, new.away_team_id, new.counts_for_standings) then
    perform public.recalculate_standings(new.competition_id);
    if old.competition_id is distinct from new.competition_id then
      perform public.recalculate_standings(old.competition_id);
    end if;

    -- Pontos do bolão (voltam a nulo se a partida for reaberta)
    update public.predictions p set points =
      case
        when new.status <> 'encerrado' then null
        when p.home_goals = new.home_score and p.away_goals = new.away_score then 10
        when sign(p.home_goals - p.away_goals) = sign(new.home_score - new.away_score) then 5
        else 0
      end
    where p.match_id = new.id;
  end if;
  return null;
end $$;
create trigger matches_standings after insert or update or delete on public.matches
  for each row execute function public.on_match_changed();

create or replace function public.on_competition_teams_changed()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.recalculate_standings(
    case when tg_op = 'DELETE' then old.competition_id else new.competition_id end);
  return null;
end $$;
create trigger competition_teams_standings after insert or update or delete on public.competition_teams
  for each row execute function public.on_competition_teams_changed();

-- Mudou a regra de pontos? Recalcula também
create or replace function public.on_competition_rules_changed()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.recalculate_standings(new.id);
  return null;
end $$;
create trigger competitions_standings after update of points_win, points_draw on public.competitions
  for each row execute function public.on_competition_rules_changed();

-- ---------------------------------------------------------------------
-- 7. ALERTAS E NOTÍCIAS
-- ---------------------------------------------------------------------
create or replace function public.queue_match_notification()
returns trigger language plpgsql security definer set search_path = '' as $$
declare m public.matches; v_home text; v_away text; ours uuid; kind text; title text; ev uuid; key text;
begin
  if tg_table_name = 'match_events' then
    select * into m from public.matches where id = new.match_id;
  else
    m := new;
  end if;
  select t.id into ours from public.teams t
   where t.is_own_club and t.id in (m.home_team_id, m.away_team_id);
  if ours is null then return null; end if;
  select name into v_home from public.teams where id = m.home_team_id;
  select name into v_away from public.teams where id = m.away_team_id;

  if tg_table_name = 'match_events' then
    -- Só gol do Jovem Plan, em jogo em andamento
    if m.status in ('pre_jogo','encerrado','adiado') then return null; end if;
    if not ((new.type in ('gol','gol_penalti') and new.team_id = ours)
         or (new.type = 'gol_contra' and new.team_id <> ours)) then return null; end if;
    kind := 'gol'; title := 'GOOOL DO JOVEM PLAN!'; ev := new.id; key := 'gol:' || new.id;
  elsif old.status = 'pre_jogo' and new.status = 'primeiro_tempo' then
    kind := 'inicio'; title := 'Bola rolando!'; key := 'inicio:' || m.id;
  elsif old.status <> 'encerrado' and new.status = 'encerrado' then
    kind := 'fim'; title := 'Fim de jogo'; key := 'fim:' || m.id;
  else
    return null;
  end if;

  insert into public.notification_outbox (match_id, event_id, kind, title, body, dedupe_key)
  values (m.id, ev, kind, title,
          format('%s %s x %s %s', v_home, m.home_score, m.away_score, v_away), key)
  on conflict (dedupe_key) do nothing;
  return null;
end $$;
-- "zz": roda depois de events_score, então o texto já sai com o placar novo
create trigger events_zz_notify after insert on public.match_events
  for each row execute function public.queue_match_notification();
create trigger matches_notify after update of status on public.matches
  for each row execute function public.queue_match_notification();

create or replace function public.touch_news()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if new.published and new.published_at is null then new.published_at := now(); end if;
  return new;
end $$;
create trigger news_touch before insert or update on public.news
  for each row execute function public.touch_news();

-- ---------------------------------------------------------------------
-- 8. TORCIDA: PALPITES E NOTAS (gravação só por função, com validação)
-- ---------------------------------------------------------------------
create or replace function public.submit_prediction(p_match uuid, p_home int, p_away int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Faça login para palpitar'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and nickname is not null) then
    raise exception 'Escolha um apelido antes de palpitar';
  end if;
  if not exists (select 1 from public.matches
                 where id = p_match and status = 'pre_jogo' and kickoff_at > now()) then
    raise exception 'Palpites encerrados para esta partida';
  end if;
  insert into public.predictions (match_id, user_id, home_goals, away_goals)
  values (p_match, auth.uid(), p_home, p_away)
  on conflict (match_id, user_id) do update
    set home_goals = excluded.home_goals, away_goals = excluded.away_goals, updated_at = now();
end $$;

-- Votação aberta por 48h após o apito final, só para quem jogou
create or replace function public.submit_rating(p_match uuid, p_player uuid, p_score int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Faça login para votar'; end if;
  if not exists (select 1 from public.matches where id = p_match and status = 'encerrado'
                 and finished_at > now() - interval '48 hours') then
    raise exception 'Votação fechada';
  end if;
  if not exists (
       select 1 from public.match_lineups l
        join public.teams t on t.id = l.team_id and t.is_own_club
       where l.match_id = p_match and l.player_id = p_player and l.role = 'titular')
     and not exists (
       select 1 from public.match_events e
        join public.players pl on pl.id = e.player_in_id
        join public.teams t on t.id = pl.team_id and t.is_own_club
       where e.match_id = p_match and e.type = 'substituicao' and e.player_in_id = p_player) then
    raise exception 'Esse jogador não atuou nesta partida';
  end if;
  insert into public.player_ratings (match_id, player_id, user_id, score)
  values (p_match, p_player, auth.uid(), p_score)
  on conflict (match_id, player_id, user_id) do update set score = excluded.score;
end $$;

-- Médias públicas; o voto individual continua privado
create or replace function public.get_match_ratings(p_match uuid)
returns table (player_id uuid, average numeric, votes bigint, is_best boolean)
language sql stable security definer set search_path = '' as $$
  with a as (
    select r.player_id, round(avg(r.score),1) as average, count(*) as votes
      from public.player_ratings r where r.match_id = p_match group by r.player_id
  )
  select a.player_id, a.average, a.votes,
         a.votes >= 3 and row_number() over (
           order by (a.votes >= 3) desc, a.average desc, a.votes desc, a.player_id) = 1
    from a order by a.average desc, a.votes desc;
$$;

create or replace function public.get_fan_ranking(p_limit int default 50)
returns table (user_id uuid, nickname text, total_points bigint, exact_hits bigint, guesses bigint)
language sql stable security definer set search_path = '' as $$
  select p.user_id, pr.nickname, sum(p.points),
         count(*) filter (where p.points = 10), count(*)
    from public.predictions p
    join public.profiles pr on pr.id = p.user_id
   where p.points is not null
   group by p.user_id, pr.nickname
   order by 3 desc, 4 desc, 2
   limit least(greatest(p_limit, 1), 200);
$$;

-- Confronto direto
create or replace function public.get_head_to_head(p_team_a uuid, p_team_b uuid, p_limit int default 5)
returns setof public.matches language sql stable set search_path = '' as $$
  select * from public.matches
   where status = 'encerrado'
     and ((home_team_id = p_team_a and away_team_id = p_team_b)
       or (home_team_id = p_team_b and away_team_id = p_team_a))
   order by kickoff_at desc limit p_limit;
$$;

-- ---------------------------------------------------------------------
-- 9. VIEWS (security_invoker = respeitam o RLS de quem consulta)
-- ---------------------------------------------------------------------
create view public.standings_view with (security_invoker = true) as
with ranked as (
  select s.*, t.name as team_name, t.short_name, t.crest_url, t.is_own_club,
         row_number() over (partition by s.competition_id order by
           s.points desc, s.wins desc, s.goal_difference desc, s.goals_for desc, t.name)::int as position,
         count(*) over (partition by s.competition_id) as total
    from public.standings s join public.teams t on t.id = s.team_id
)
select r.*,
       case when r.position <= c.qualification_spots then 'classificacao'
            when r.position > r.total - c.relegation_spots then 'rebaixamento' end as zone
  from ranked r join public.competitions c on c.id = r.competition_id;

-- Estatísticas por jogador e temporada (base da Artilharia e Assistências).
-- season 0 = amistosos.
create view public.player_season_stats with (security_invoker = true) as
with finished as (
  select m.id, coalesce(c.season, 0) as season
    from public.matches m left join public.competitions c on c.id = m.competition_id
   where m.status = 'encerrado'
), appearances as (
  select l.match_id, l.player_id from public.match_lineups l where l.role = 'titular'
  union
  select e.match_id, e.player_in_id from public.match_events e where e.type = 'substituicao'
), actions as (
  select match_id, player_id, 1 as played, 0 as goals, 0 as assists, 0 as yellow, 0 as red
    from appearances
  union all
  select match_id, player_id, 0,
         (type in ('gol','gol_penalti'))::int, 0,
         (type in ('cartao_amarelo','segundo_amarelo'))::int,
         (type in ('cartao_vermelho','segundo_amarelo'))::int
    from public.match_events where player_id is not null
  union all
  select match_id, assist_player_id, 0, 0, 1, 0, 0
    from public.match_events where assist_player_id is not null and type = 'gol'
)
select p.id as player_id, p.team_id, p.nickname, p.photo_url, p.shirt_number, p.position,
       f.season,
       sum(a.played)::int  as matches_played,
       sum(a.goals)::int   as goals,
       sum(a.assists)::int as assists,
       sum(a.yellow)::int  as yellow_cards,
       sum(a.red)::int     as red_cards
  from actions a
  join finished f on f.id = a.match_id
  join public.players p on p.id = a.player_id
 group by p.id, f.season;

-- ---------------------------------------------------------------------
-- 10. PERMISSÕES (GRANT) E RLS
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','teams','venues','competitions','competition_teams','players','player_absences',
    'matches','match_lineups','match_events','match_stats','match_momentum','standings',
    'news','media','predictions','player_ratings','push_subscriptions','notification_outbox']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;

  -- Leitura pública
  foreach t in array array[
    'teams','venues','competitions','competition_teams','players','player_absences',
    'matches','match_lineups','match_events','match_stats','match_momentum','standings']
  loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('create policy "leitura publica" on public.%I for select using (true)', t);
  end loop;

  -- Cadastros: somente admin escreve
  foreach t in array array[
    'teams','venues','competitions','competition_teams','players','player_absences','matches']
  loop
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "admin gerencia" on public.%I for all to authenticated
                    using (public.has_role(''admin'')) with check (public.has_role(''admin''))', t);
  end loop;

  -- Ao vivo: admin e mesário
  foreach t in array array['match_lineups','match_events','match_stats','match_momentum']
  loop
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "mesa ao vivo" on public.%I for all to authenticated
                    using (public.has_role(''admin'',''mesario''))
                    with check (public.has_role(''admin'',''mesario''))', t);
  end loop;
end $$;

create policy "mesario atualiza partida" on public.matches for update to authenticated
  using (public.has_role('mesario')) with check (public.has_role('mesario'));

-- Notícias e galerias
grant select on public.news, public.media to anon, authenticated;
grant insert, update, delete on public.news, public.media to authenticated;
create policy "noticias publicadas" on public.news for select
  using (published or public.has_role('admin','redator'));
create policy "redacao" on public.news for all to authenticated
  using (public.has_role('admin','redator')) with check (public.has_role('admin','redator'));
create policy "galeria publica" on public.media for select
  using (news_id is null
         or exists (select 1 from public.news n where n.id = news_id and n.published)
         or public.has_role('admin','redator'));
create policy "redacao galeria" on public.media for all to authenticated
  using (public.has_role('admin','redator')) with check (public.has_role('admin','redator'));

-- Perfis
grant select on public.profiles to authenticated;
grant update (nickname, role) on public.profiles to authenticated;
create policy "ve o proprio perfil" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.has_role('admin'));
create policy "edita o proprio perfil" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or public.has_role('admin'))
  with check (id = (select auth.uid()) or public.has_role('admin'));

-- Torcida: cada um lê só o que é seu
grant select on public.predictions, public.player_ratings to authenticated;
create policy "meus palpites" on public.predictions for select to authenticated
  using (user_id = (select auth.uid()));
create policy "minhas notas" on public.player_ratings for select to authenticated
  using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.push_subscriptions to authenticated;
create policy "minhas inscricoes" on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- notification_outbox: sem políticas de propósito (só o servidor, com service_role)

grant select on public.standings_view, public.player_season_stats to anon, authenticated, service_role;

-- Funções: fecha tudo e libera só o necessário
do $$
declare f text;
begin
  foreach f in array array[
    'has_role(public.user_role[])','handle_new_user()','guard_profile_role()',
    'guard_match_columns()','handle_match_clock()','prepare_match_event()','check_lineup_team()',
    'refresh_match_score()','register_stat(uuid,uuid,text,int)','recalculate_standings(uuid)',
    'on_match_changed()','on_competition_teams_changed()','on_competition_rules_changed()',
    'queue_match_notification()','touch_news()','submit_prediction(uuid,int,int)',
    'submit_rating(uuid,uuid,int)','get_match_ratings(uuid)','get_fan_ranking(int)',
    'get_head_to_head(uuid,uuid,int)']
  loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;

grant execute on function public.has_role(public.user_role[])        to anon, authenticated;
grant execute on function public.get_match_ratings(uuid)             to anon, authenticated;
grant execute on function public.get_fan_ranking(int)                to anon, authenticated;
grant execute on function public.get_head_to_head(uuid,uuid,int)     to anon, authenticated;
grant execute on function public.submit_prediction(uuid,int,int)     to authenticated;
grant execute on function public.submit_rating(uuid,uuid,int)        to authenticated;
grant execute on function public.register_stat(uuid,uuid,text,int)   to authenticated;

-- ---------------------------------------------------------------------
-- 11. REALTIME
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table
  public.matches, public.match_events, public.match_stats,
  public.match_momentum, public.match_lineups, public.standings;
alter table public.match_events replica identity full;

-- ---------------------------------------------------------------------
-- 12. STORAGE (fotos)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public) values
  ('escudos','escudos',true), ('jogadores','jogadores',true),
  ('noticias','noticias',true), ('partidas','partidas',true)
on conflict (id) do nothing;

create policy "jp admin envia cadastros" on storage.objects for all to authenticated
  using (bucket_id in ('escudos','jogadores') and public.has_role('admin'))
  with check (bucket_id in ('escudos','jogadores') and public.has_role('admin'));
create policy "jp redacao envia fotos" on storage.objects for all to authenticated
  using (bucket_id in ('noticias','partidas') and public.has_role('admin','redator'))
  with check (bucket_id in ('noticias','partidas') and public.has_role('admin','redator'));

-- >>> o nosso clube
insert into public.teams (name, short_name, slug, crest_url, primary_color, secondary_color, is_own_club)
values ('Jovem Plan', 'JPL', 'jovem-plan', '/escudo.png', '#FF4500', '#000000', true);

-- >>> 03_equipe.sql
-- Gestão da equipe pelo app (somente admin). Rodar depois do 01_schema.sql.

create or replace function public.admin_list_staff()
returns table (user_id uuid, email text, role public.user_role)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_role('admin') then raise exception 'Sem permissão'; end if;
  return query
    select p.id, u.email::text, p.role from public.profiles p join auth.users u on u.id = p.id
     where p.role <> 'torcedor' order by u.email;
end $$;

create or replace function public.admin_set_role(p_email text, p_role public.user_role)
returns void language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
  if not public.has_role('admin') then raise exception 'Sem permissão'; end if;
  select id into target from auth.users where lower(email) = lower(trim(p_email));
  if target is null then raise exception 'Crie primeiro esse usuário em Authentication > Users'; end if;
  if target = auth.uid() and p_role <> 'admin' then raise exception 'Você não pode tirar o próprio acesso de admin'; end if;
  update public.profiles set role = p_role where id = target;
end $$;

revoke all on function public.admin_list_staff() from public, anon, authenticated;
revoke all on function public.admin_set_role(text, public.user_role) from public, anon, authenticated;
grant execute on function public.admin_list_staff() to authenticated;
grant execute on function public.admin_set_role(text, public.user_role) to authenticated;

-- >>> 06_alertas.sql
-- Mais alertas: cartões, gol do adversário, intervalo e 2º tempo.
-- Rodar depois do 01_schema.sql (pode rodar mais de uma vez).

alter table public.notification_outbox drop constraint if exists notification_outbox_kind_check;
alter table public.notification_outbox add constraint notification_outbox_kind_check
  check (kind in ('inicio','gol','cartao','intervalo','segundo_tempo','fim'));

create or replace function public.queue_match_notification()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  m public.matches; v_home text; v_away text; ours uuid; ours_name text;
  v_kind text; v_title text; v_body text; v_key text; v_event uuid; who text;
begin
  if tg_table_name = 'match_events' then
    select * into m from public.matches where id = new.match_id;
  else
    m := new;
  end if;
  select t.id, t.name into ours, ours_name from public.teams t
   where t.is_own_club and t.id in (m.home_team_id, m.away_team_id);
  if ours is null then return null; end if;
  select name into v_home from public.teams where id = m.home_team_id;
  select name into v_away from public.teams where id = m.away_team_id;
  v_body := format('%s %s x %s %s', v_home, m.home_score, m.away_score, v_away);

  if tg_table_name = 'match_events' then
    if m.status in ('pre_jogo','encerrado','adiado') then return null; end if;
    v_event := new.id;
    if new.type in ('gol','gol_penalti','gol_contra') then
      v_kind := 'gol';
      v_title := case when (new.team_id = ours) <> (new.type = 'gol_contra')
                      then '⚽ GOOOL DO JOVEM PLAN!' else 'Gol do adversário' end;
    elsif new.type in ('cartao_amarelo','segundo_amarelo','cartao_vermelho') then
      v_kind := 'cartao';
      v_title := case new.type when 'cartao_amarelo' then '🟨 Cartão amarelo'
                               when 'segundo_amarelo' then '🟥 Expulso (2º amarelo)'
                               else '🟥 Cartão vermelho' end;
      select nickname into who from public.players where id = new.player_id;
      select name into v_body from public.teams where id = new.team_id;
      v_body := concat_ws(' · ', who, v_body, new.minute || '''');
    else
      return null;
    end if;
  elsif old.status = 'pre_jogo' and new.status = 'primeiro_tempo' then
    v_kind := 'inicio'; v_title := 'Bola rolando!';
  elsif old.status = 'primeiro_tempo' and new.status = 'intervalo' then
    v_kind := 'intervalo'; v_title := 'Intervalo';
  elsif old.status = 'intervalo' and new.status = 'segundo_tempo' then
    v_kind := 'segundo_tempo'; v_title := 'Começa o 2º tempo';
  elsif old.status <> 'encerrado' and new.status = 'encerrado' then
    v_kind := 'fim'; v_title := 'Fim de jogo';
  else
    return null;
  end if;

  v_key := v_kind || ':' || coalesce(v_event, m.id);
  insert into public.notification_outbox (match_id, event_id, kind, title, body, dedupe_key)
  values (m.id, v_event, v_kind, v_title, v_body, v_key)
  on conflict (dedupe_key) do nothing;
  return null;
end $$;

-- >>> 07_craque.sql
-- Votação de melhor jogador da partida: abre no apito final e fica 48h.
-- Rodar depois do 01_schema.sql e do 06_alertas.sql (pode rodar mais de uma vez).

create table if not exists public.best_player_votes (
  match_id   uuid not null references public.matches(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  player_id  uuid not null references public.players(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (match_id, user_id)   -- um voto por torcedor em cada jogo
);
alter table public.best_player_votes enable row level security;
revoke all on public.best_player_votes from anon, authenticated;
grant select on public.best_player_votes to authenticated;
drop policy if exists "meu voto" on public.best_player_votes;
create policy "meu voto" on public.best_player_votes for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.vote_best_player(p_match uuid, p_player uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Faça login para votar'; end if;
  if not exists (select 1 from public.matches where id = p_match and status = 'encerrado'
                 and finished_at > now() - interval '48 hours') then
    raise exception 'Votação fechada';
  end if;
  if not exists (
       select 1 from public.match_lineups l
        join public.teams t on t.id = l.team_id and t.is_own_club
       where l.match_id = p_match and l.player_id = p_player and l.role = 'titular')
     and not exists (
       select 1 from public.match_events e
        join public.players pl on pl.id = e.player_in_id
        join public.teams t on t.id = pl.team_id and t.is_own_club
       where e.match_id = p_match and e.type = 'substituicao' and e.player_in_id = p_player) then
    raise exception 'Esse jogador não atuou nesta partida';
  end if;
  insert into public.best_player_votes (match_id, user_id, player_id)
  values (p_match, auth.uid(), p_player)
  on conflict (match_id, user_id) do update set player_id = excluded.player_id;
end $$;

-- Só os totais são públicos
create or replace function public.get_best_player_votes(p_match uuid)
returns table (player_id uuid, votes bigint)
language sql stable security definer set search_path = '' as $$
  select v.player_id, count(*) from public.best_player_votes v
   where v.match_id = p_match group by v.player_id order by 2 desc, 1;
$$;

revoke all on function public.vote_best_player(uuid,uuid), public.get_best_player_votes(uuid) from public, anon, authenticated;
grant execute on function public.vote_best_player(uuid,uuid) to authenticated;
grant execute on function public.get_best_player_votes(uuid) to anon, authenticated;

-- O aviso de fim de jogo convida para votar
create or replace function public.invite_best_player_vote()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.kind = 'fim' and exists (
       select 1 from public.match_lineups l join public.teams t on t.id = l.team_id and t.is_own_club
        where l.match_id = new.match_id) then
    new.body := new.body || ' · Vote no craque do jogo!';
  end if;
  return new;
end $$;
drop trigger if exists outbox_vote_invite on public.notification_outbox;
create trigger outbox_vote_invite before insert on public.notification_outbox
  for each row execute function public.invite_best_player_vote();

-- >>> 09_inicio.sql
-- Página inicial: torneios do clube e selo de atual campeão.
-- Rodar depois do 01_schema.sql e do 05_elenco_e_jogo_teste.sql (pode rodar mais de uma vez).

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

-- >>> 10_favoritos.sql
-- Atletas favoritos da torcida. A parcial é só do administrador;
-- o resultado fica público quando ele encerra a temporada.
-- Rodar depois do 01_schema.sql (pode rodar mais de uma vez).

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

-- >>> 11_resultados.sql
-- Últimos resultados oficiais (lidespdf.com.br) e desempenho geral.
-- Rodar depois do 01, do 05 e do 09 (pode rodar mais de uma vez).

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

-- >>> 12_bolao.sql
-- Ranking de quem acertou mais placares exatos no bolão.
-- Rodar depois do 01 (pode rodar mais de uma vez).
create or replace function public.get_exact_ranking(p_limit int default 50)
returns table (user_id uuid, nickname text, exact_hits bigint, guesses bigint)
language sql stable security definer set search_path = '' as $$
  select p.user_id, pr.nickname, count(*) filter (where p.points = 10), count(*)
    from public.predictions p
    join public.profiles pr on pr.id = p.user_id
   where p.points is not null          -- só jogos encerrados
   group by p.user_id, pr.nickname
  having count(*) filter (where p.points = 10) > 0
   order by 3 desc, 4, 2               -- empate: quem precisou de menos palpites
   limit least(greatest(p_limit, 1), 200);
$$;
revoke all on function public.get_exact_ranking(int) from public;
grant execute on function public.get_exact_ranking(int) to anon, authenticated;

-- >>> 13_final_copa_amazon.sql
-- Final da Copa Amazon: Jovem Plan x Tadalafire, 11/12/2026 às 20:00.
-- Rodar depois do 01 e do 05 (pode rodar mais de uma vez).

alter table public.matches add column if not exists stage text;  -- "Final", "Semifinal"...

insert into public.teams (name, short_name, slug, crest_url)
values ('Tadalafire', 'TDF', 'tadalafire', '/tadalafire.png')
on conflict (slug) do nothing;

insert into public.competitions (name, season, slug) values ('Copa Amazon', 2026, 'copa-amazon-2026')
on conflict (slug) do nothing;

insert into public.competition_teams (competition_id, team_id)
select c.id, t.id from public.competitions c join public.teams t on t.is_own_club or t.slug = 'tadalafire'
 where c.slug = 'copa-amazon-2026'
on conflict do nothing;

insert into public.matches (competition_id, home_team_id, away_team_id, kickoff_at, stage, counts_for_standings)
select c.id, h.id, a.id, '2026-12-11 20:00-03', 'Final', false
  from public.competitions c
  join public.teams h on h.is_own_club
  join public.teams a on a.slug = 'tadalafire'
 where c.slug = 'copa-amazon-2026'
   and not exists (select 1 from public.matches m where m.competition_id = c.id and m.away_team_id = a.id);

-- >>> 14_elenco_tadalafire.sql
-- Elenco do Tadalafire com gols e jogos antes do app (copafacil.com, 10/12/2026).
-- Rodar depois do 13 (pode rodar mais de uma vez).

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

-- >>> 15_elenco_copa_amazon.sql
-- Elenco do Jovem Plan na Copa Amazon (copafacil.com, 10/12/2026). Cada campeonato tem o seu.
-- Rodar depois do 14 (pode rodar mais de uma vez).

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

-- >>> 16_jogos_copa_amazon.sql
-- Jogos da Copa Amazon antes da final, com gols, cartões e quem jogou (copafacil.com).
-- Rodar depois do 15 (pode rodar mais de uma vez).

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

-- >>> privacidade: o banco é de leitura pública, então fica só o nome curto dos atletas
update public.players set full_name = nickname;

commit;
