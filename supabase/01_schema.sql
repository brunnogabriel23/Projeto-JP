-- =====================================================================
-- JOVEM PLAN OFICIAL — FASE 1: SCHEMA
-- Rodar UMA vez, num projeto Supabase novo (SQL Editor > New query > Run).
-- Tudo dentro de uma transação: se algo falhar, nada é aplicado.
-- =====================================================================
begin;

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

commit;
