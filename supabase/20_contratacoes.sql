-- Contratações (faixa estilo stories na aba Notícias).
-- Rodar uma vez no SQL Editor (pode rodar mais de uma vez).
begin;

create table if not exists public.signings (
  id             uuid primary key default gen_random_uuid(),
  player_name    text not null,
  position       text,
  photo_url      text,
  competition_id uuid references public.competitions(id) on delete set null,
  note           text,
  published      boolean not null default true,
  signed_at      timestamptz not null default now(),
  created_at     timestamptz not null default now()
);

alter table public.signings enable row level security;
grant select on public.signings to anon, authenticated;
grant insert, update, delete on public.signings to authenticated;

drop policy if exists "contratacoes publicas" on public.signings;
create policy "contratacoes publicas" on public.signings for select
  using ((published and signed_at > now() - interval '7 days') or public.has_role('admin','redator'));

drop policy if exists "redacao contratacoes" on public.signings;
create policy "redacao contratacoes" on public.signings for all to authenticated
  using (public.has_role('admin','redator')) with check (public.has_role('admin','redator'));

commit;
