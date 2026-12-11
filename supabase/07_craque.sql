-- Votação de melhor jogador da partida: abre no apito final e fica 48h.
-- Rodar depois do 01_schema.sql e do 06_alertas.sql (pode rodar mais de uma vez).
begin;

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

commit;
