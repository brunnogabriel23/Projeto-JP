-- Mais alertas: cartões, gol do adversário, intervalo e 2º tempo.
-- Rodar depois do 01_schema.sql (pode rodar mais de uma vez).
begin;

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

commit;
