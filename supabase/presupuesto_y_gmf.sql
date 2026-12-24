begin;

alter table public.carteras
  add column if not exists aplica_gmf boolean not null default false;

alter table public.movimientos
  add column if not exists gmf_aplicado boolean not null default false,
  add column if not exists gmf_monto bigint not null default 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'movimientos_gmf_monto_no_negativo'
      and conrelid = 'public.movimientos'::regclass
  ) then
    alter table public.movimientos
      add constraint movimientos_gmf_monto_no_negativo check (gmf_monto >= 0);
  end if;
end $$;

create table if not exists public.presupuestos_mensuales (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  mes date not null check (extract(day from mes) = 1),
  salario_fijo bigint not null default 0 check (salario_fijo >= 0),
  ahorro_objetivo bigint not null default 500000 check (ahorro_objetivo >= 0),
  cartera_ahorro_id uuid references public.carteras(id) on delete set null,
  limites_categoria jsonb not null default '{}'::jsonb check (jsonb_typeof(limites_categoria) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, mes)
);

create index if not exists presupuestos_mensuales_user_mes_idx
  on public.presupuestos_mensuales(user_id, mes desc);

alter table public.presupuestos_mensuales enable row level security;
drop policy if exists presupuestos_mensuales_owner_all on public.presupuestos_mensuales;
create policy presupuestos_mensuales_owner_all
  on public.presupuestos_mensuales
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on public.presupuestos_mensuales to authenticated;

insert into public.categorias (user_id, nombre)
select users.id, defaults.nombre
from auth.users as users
cross join (values ('Ingresos extra'), ('Suscripciones'), ('Servicios'), ('Transporte')) as defaults(nombre)
where not exists (
  select 1
  from public.categorias as existing
  where existing.user_id = users.id
    and lower(existing.nombre) = lower(defaults.nombre)
);

commit;
