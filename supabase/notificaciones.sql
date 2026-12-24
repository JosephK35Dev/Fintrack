begin;

create table if not exists public.notificaciones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  clave text not null,
  tipo text not null check (tipo in ('presupuesto', 'ahorro', 'recurrente')),
  titulo text not null,
  mensaje text not null,
  creada_en timestamptz not null default now(),
  leida_en timestamptz,
  unique (user_id, clave)
);

create index if not exists notificaciones_user_fecha_idx
  on public.notificaciones(user_id, creada_en desc);

alter table public.notificaciones enable row level security;
drop policy if exists notificaciones_owner_all on public.notificaciones;
create policy notificaciones_owner_all on public.notificaciones
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update on public.notificaciones to authenticated;

commit;
