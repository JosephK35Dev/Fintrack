begin;

create table if not exists public.gastos_recurrentes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  descripcion text not null check (length(trim(descripcion)) > 0),
  monto bigint not null check (monto > 0),
  categoria_id uuid references public.categorias(id) on delete set null,
  cartera_id uuid references public.carteras(id) on delete set null,
  frecuencia text not null check (frecuencia in ('semanal', 'quincenal', 'mensual')),
  proxima_fecha date not null,
  dia_mes smallint not null check (dia_mes between 1 and 31),
  gmf_aplicado boolean not null default false,
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gastos_recurrentes_user_activo_fecha_idx
  on public.gastos_recurrentes(user_id, activo, proxima_fecha);

alter table public.gastos_recurrentes enable row level security;
drop policy if exists gastos_recurrentes_owner_all on public.gastos_recurrentes;
create policy gastos_recurrentes_owner_all
  on public.gastos_recurrentes
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on public.gastos_recurrentes to authenticated;

create or replace function public.confirmar_gasto_recurrente(p_gasto_recurrente_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.gastos_recurrentes%rowtype;
  v_movimiento_id uuid;
  v_gmf boolean;
  v_gmf_monto bigint;
  v_next_month date;
  v_next_due date;
  v_last_day smallint;
begin
  if auth.uid() is null then
    raise exception 'Se requiere una sesión autenticada';
  end if;

  select * into v_item
  from public.gastos_recurrentes
  where id = p_gasto_recurrente_id
    and user_id = auth.uid()
    and activo = true
  for update;

  if not found then
    raise exception 'El gasto recurrente no existe o está pausado';
  end if;
  if v_item.proxima_fecha > current_date then
    raise exception 'Este gasto todavía no está vencido';
  end if;
  if v_item.categoria_id is not null and not exists (
    select 1 from public.categorias c
    where c.id = v_item.categoria_id and c.user_id = auth.uid()
  ) then
    raise exception 'La categoría no pertenece al usuario autenticado';
  end if;
  if v_item.cartera_id is not null and not exists (
    select 1 from public.carteras c
    where c.id = v_item.cartera_id and c.user_id = auth.uid()
  ) then
    raise exception 'La cartera no pertenece al usuario autenticado';
  end if;

  v_gmf := v_item.gmf_aplicado and v_item.cartera_id is not null and exists (
    select 1 from public.carteras c
    where c.id = v_item.cartera_id and c.user_id = auth.uid()
  );
  v_gmf_monto := case when v_gmf then round(v_item.monto * 4.0 / 1000)::bigint else 0 end;

  insert into public.movimientos (
    user_id, descripcion, tipo, monto, gmf_aplicado, gmf_monto, fecha, cartera_id, categoria_id
  ) values (
    auth.uid(), v_item.descripcion, 'gasto', v_item.monto, v_gmf, v_gmf_monto,
    v_item.proxima_fecha, v_item.cartera_id, v_item.categoria_id
  ) returning id into v_movimiento_id;

  if v_item.frecuencia = 'semanal' then
    v_next_due := v_item.proxima_fecha + 7;
  elsif v_item.frecuencia = 'quincenal' then
    v_next_due := v_item.proxima_fecha + 14;
  else
    v_next_month := date_trunc('month', v_item.proxima_fecha + interval '1 month')::date;
    v_last_day := extract(day from (v_next_month + interval '1 month - 1 day'))::smallint;
    v_next_due := v_next_month + least(v_item.dia_mes, v_last_day) - 1;
  end if;

  update public.gastos_recurrentes
  set proxima_fecha = v_next_due,
      updated_at = now()
  where id = v_item.id;

  return v_movimiento_id;
end;
$$;

revoke all on function public.confirmar_gasto_recurrente(uuid) from public, anon;
grant execute on function public.confirmar_gasto_recurrente(uuid) to authenticated;

commit;
