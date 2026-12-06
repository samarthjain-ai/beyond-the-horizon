drop table if exists public.rls_fn_probe;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean
language sql
stable
security invoker
set search_path to 'public'
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role);
$$;

drop policy if exists roles_self_read on public.user_roles;
create policy roles_self_read on public.user_roles
  for select to authenticated
  using (user_id = auth.uid());

drop function if exists public.claim_first_admin();