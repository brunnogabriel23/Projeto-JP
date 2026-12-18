-- Jogador do mês: votação dos torcedores (abre no dia 1 e fecha no fim do dia 5 do mês seguinte).
-- Rodar depois do 24 (pode rodar mais de uma vez). Só adiciona; não altera nada que já existe.
-- (era o "24" do pedido; o número 24 já é o copa_e_liga)
begin;

-- 1. Votos: um por torcedor em cada mês (pode trocar até fechar)
create table if not exists public.player_of_month_votes (
  month      date not null check (month = date_trunc('month', month)::date),  -- 1º dia do mês votado
  user_id    uuid not null references public.profiles(id) on delete cascade,
  player_id  uuid not null references public.players(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (month, user_id)
);
alter table public.player_of_month_votes enable row level security;
revoke all on public.player_of_month_votes from anon, authenticated;
grant select on public.player_of_month_votes to authenticated;
drop policy if exists "meu voto do mes" on public.player_of_month_votes;
create policy "meu voto do mes" on public.player_of_month_votes for select to authenticated
  using (user_id = (select auth.uid()));

-- 2. Janela de votação do mês M: do dia 1 do mês seguinte até o fim do dia 5 (horário de Brasília)
create or replace function public.pom_window(p_month date)
returns table (opens timestamptz, closes timestamptz)
language sql stable set search_path = '' as $$
  select ((p_month + interval '1 month') at time zone 'America/Sao_Paulo'),
         ((p_month + interval '1 month 5 days') at time zone 'America/Sao_Paulo');
$$;

-- 3. Candidatos: atletas do clube que entraram em campo em jogos encerrados do mês
create or replace function public.get_pom_candidates(p_month date)
returns table (player_id uuid, games bigint, goals bigint)
language sql stable security definer set search_path = '' as $$
  with played as (
    select l.player_id, l.match_id
      from public.match_lineups l
      join public.matches m on m.id = l.match_id
      join public.teams t on t.id = l.team_id and t.is_own_club
     where l.role = 'titular' and m.status = 'encerrado'
       and date_trunc('month', m.kickoff_at at time zone 'America/Sao_Paulo')::date = p_month
    union
    select e.player_in_id, e.match_id
      from public.match_events e
      join public.matches m on m.id = e.match_id
      join public.players p on p.id = e.player_in_id
      join public.teams t on t.id = p.team_id and t.is_own_club
     where e.type = 'substituicao' and m.status = 'encerrado'
       and date_trunc('month', m.kickoff_at at time zone 'America/Sao_Paulo')::date = p_month
  )
  select pl.player_id, count(distinct pl.match_id),
         (select count(*) from public.match_events e
            join public.matches m on m.id = e.match_id
           where e.player_id = pl.player_id and e.type in ('gol','gol_penalti') and m.status = 'encerrado'
             and date_trunc('month', m.kickoff_at at time zone 'America/Sao_Paulo')::date = p_month)
    from played pl
   where pl.player_id is not null
   group by pl.player_id;
$$;

-- 4. Votar (login anônimo do app): só na janela e só em quem jogou no mês
create or replace function public.vote_player_of_month(p_month date, p_player uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare w record;
begin
  if auth.uid() is null then raise exception 'Faça login para votar'; end if;
  select * into w from public.pom_window(p_month);
  if now() < w.opens or now() >= w.closes then raise exception 'Votação fechada'; end if;
  if not exists (select 1 from public.get_pom_candidates(p_month) c where c.player_id = p_player) then
    raise exception 'Esse jogador não atuou neste mês';
  end if;
  insert into public.player_of_month_votes (month, user_id, player_id)
  values (p_month, auth.uid(), p_player)
  on conflict (month, user_id) do update set player_id = excluded.player_id;
end $$;

-- 5. Totais de votos: só depois de fechar (ou para o admin), para ninguém votar "no que está ganhando"
create or replace function public.get_pom_votes(p_month date)
returns table (player_id uuid, votes bigint)
language sql stable security definer set search_path = '' as $$
  select v.player_id, count(*)
    from public.player_of_month_votes v
   where v.month = p_month
     and (now() >= (select closes from public.pom_window(p_month)) or public.has_role('admin'))
   group by v.player_id order by 2 desc, 1;
$$;

-- 6. Vencedores dos meses já fechados: mais votos; empate → mais gols no mês; ainda empatou → todos ganham
create or replace function public.get_pom_winners()
returns table (month date, player_id uuid, votes bigint)
language sql stable security definer set search_path = '' as $$
  with tally as (
    select v.month, v.player_id, count(*) as votes
      from public.player_of_month_votes v
     where now() >= (select closes from public.pom_window(v.month))
     group by v.month, v.player_id
  ), top as (
    select * from tally t where t.votes = (select max(votes) from tally x where x.month = t.month)
  ), scored as (
    select t.*, coalesce(c.goals, 0) as goals
      from top t left join lateral public.get_pom_candidates(t.month) c on c.player_id = t.player_id
  )
  select s.month, s.player_id, s.votes from scored s
   where s.goals = (select max(goals) from scored x where x.month = s.month);
$$;

-- 7. Avisos automáticos (chamados uma vez por dia pelo agendamento do app)
alter table public.notification_outbox drop constraint if exists notification_outbox_kind_check;
alter table public.notification_outbox add constraint notification_outbox_kind_check
  check (kind in ('inicio','gol','cartao','intervalo','segundo_tempo','fim','noticia','contratacao','votacao_mes'));

create or replace function public.queue_pom_notice()
returns int language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'America/Sao_Paulo')::date;
  prev  date := (date_trunc('month', now() at time zone 'America/Sao_Paulo') - interval '1 month')::date;
  names text[] := array['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  n int := 0;
begin
  if not exists (select 1 from public.get_pom_candidates(prev)) then return 0; end if;
  if extract(day from today) = 1 then
    insert into public.notification_outbox (kind, title, body, url, dedupe_key)
    values ('votacao_mes', '🏆 Jogador do mês', 'Quem foi o melhor de ' || names[extract(month from prev)::int] || '? Vote até o dia 5!', '/',
            'pom-abre:' || to_char(prev, 'YYYY-MM'))
    on conflict (dedupe_key) do nothing;
    get diagnostics n = row_count;
  elsif extract(day from today) = 4 then
    insert into public.notification_outbox (kind, title, body, url, dedupe_key)
    values ('votacao_mes', '🏆 Última chance de votar', 'A votação do Jogador do mês de ' || names[extract(month from prev)::int] || ' termina amanhã.', '/',
            'pom-lembrete:' || to_char(prev, 'YYYY-MM'))
    on conflict (dedupe_key) do nothing;
    get diagnostics n = row_count;
  end if;
  return n;
end $$;

revoke all on function public.pom_window(date), public.get_pom_candidates(date), public.vote_player_of_month(date, uuid),
  public.get_pom_votes(date), public.get_pom_winners(), public.queue_pom_notice() from public, anon, authenticated;
grant execute on function public.get_pom_candidates(date), public.get_pom_votes(date), public.get_pom_winners() to anon, authenticated;
grant execute on function public.vote_player_of_month(date, uuid) to authenticated;
grant execute on function public.pom_window(date) to anon, authenticated;
-- queue_pom_notice: só o servidor do app (chave secreta) executa
grant execute on function public.queue_pom_notice() to service_role;

commit;
