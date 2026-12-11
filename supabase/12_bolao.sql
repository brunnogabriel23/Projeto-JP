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
