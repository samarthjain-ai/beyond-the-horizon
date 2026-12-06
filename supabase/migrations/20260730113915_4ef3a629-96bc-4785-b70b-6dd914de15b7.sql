create table public.rls_fn_probe(id int primary key, v text not null);
grant select on public.rls_fn_probe to anon;
alter table public.rls_fn_probe enable row level security;
create policy probe_read on public.rls_fn_probe for select to anon using (not public.has_role('00000000-0000-0000-0000-000000000000'::uuid, 'admin'::app_role));
insert into public.rls_fn_probe values (1,'ok');