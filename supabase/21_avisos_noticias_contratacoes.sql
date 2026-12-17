-- Notificações para notícias em destaque e contratações.
-- Rodar depois do 20_contratacoes.sql (pode rodar mais de uma vez).
begin;

-- a fila de alertas deixa de exigir um jogo e ganha um endereço de destino
alter table public.notification_outbox alter column match_id drop not null;
alter table public.notification_outbox add column if not exists url text;
alter table public.notification_outbox drop constraint if exists notification_outbox_kind_check;
alter table public.notification_outbox add constraint notification_outbox_kind_check
  check (kind in ('inicio','gol','cartao','intervalo','segundo_tempo','fim','noticia','contratacao'));

-- caixinha "Destaque" na notícia (já publicadas ficam sem destaque)
alter table public.news add column if not exists featured boolean not null default false;

-- caixinha "Avisar" na contratação (as já cadastradas não avisam de novo)
alter table public.signings add column if not exists notify boolean not null default false;
alter table public.signings alter column notify set default true;

create or replace function public.queue_news_notification()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.published and new.featured then
    insert into public.notification_outbox (kind, title, body, url, dedupe_key)
    values ('noticia', '📰 Novidade no Jovem Plan', new.title, '/noticias/' || new.slug, 'noticia:' || new.id)
    on conflict (dedupe_key) do nothing;
  end if;
  return null;
end $$;

drop trigger if exists news_notify on public.news;
create trigger news_notify after insert or update of published, featured on public.news
  for each row execute function public.queue_news_notification();

create or replace function public.queue_signing_notification()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_comp text;
begin
  if new.published and new.notify then
    select name into v_comp from public.competitions where id = new.competition_id;
    insert into public.notification_outbox (kind, title, body, url, dedupe_key)
    values ('contratacao', '🤝 Reforço no Jovem Plan!',
            case when v_comp is null then new.player_name || ' é o novo reforço'
                 else new.player_name || ' chega para a ' || v_comp end,
            '/noticias', 'contratacao:' || new.id)
    on conflict (dedupe_key) do nothing;
  end if;
  return null;
end $$;

drop trigger if exists signings_notify on public.signings;
create trigger signings_notify after insert or update of published, notify on public.signings
  for each row execute function public.queue_signing_notification();

commit;
