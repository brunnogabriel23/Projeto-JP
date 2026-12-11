-- Gestão da equipe pelo app (somente admin). Rodar depois do 01_schema.sql.
begin;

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

commit;
