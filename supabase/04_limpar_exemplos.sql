-- ATENÇÃO: apaga os dados FICTÍCIOS do 02_seed.sql (e os jogos/palpites ligados a eles).
-- Rode quando for cadastrar os dados reais. O time Jovem Plan é mantido.
begin;
delete from public.news where slug like 'exemplo-%';
delete from public.competitions where slug = 'amador-exemplo-2026';  -- apaga os jogos junto
delete from public.players where full_name like 'Jogador Exemplo %';
delete from public.teams where not is_own_club and name like 'Exemplo %';
delete from public.venues where name like 'Campo de Exemplo%';
commit;
