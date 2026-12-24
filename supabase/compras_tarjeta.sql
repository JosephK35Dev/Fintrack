begin;

create unique index if not exists categorias_user_id_id_idx
  on public.categorias(user_id, id);
create unique index if not exists carteras_user_id_id_idx
  on public.carteras(user_id, id);

create table if not exists public.compras_tarjeta (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  descripcion text not null check (length(trim(descripcion)) > 0),
  tarjeta text not null check (length(trim(tarjeta)) > 0),
  monto_total bigint not null check (monto_total > 0),
  cantidad_cuotas smallint not null check (cantidad_cuotas between 1 and 120),
  fecha_compra date not null default current_date,
  primera_fecha_pago date not null,
  categoria_id uuid not null,
  cartera_id uuid not null,
  gmf_aplicado boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, id),
  foreign key (user_id, categoria_id)
    references public.categorias(user_id, id) on delete restrict,
  foreign key (user_id, cartera_id)
    references public.carteras(user_id, id) on delete restrict,
  check (monto_total >= cantidad_cuotas)
);

create table if not exists public.cuotas_tarjeta (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  compra_id uuid not null,
  numero smallint not null check (numero > 0),
  monto bigint not null check (monto > 0),
  fecha_vencimiento date not null,
  pagada_en timestamptz,
  created_at timestamptz not null default now(),
  foreign key (user_id, compra_id)
    references public.compras_tarjeta(user_id, id) on delete cascade,
  unique (compra_id, numero)
);

create table if not exists public.config_tarjeta_credito (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  dia_corte smallint not null check (dia_corte between 1 and 31),
  dia_pago smallint not null check (dia_pago between 1 and 31),
  dias_aviso smallint not null default 2 check (dias_aviso between 0 and 14),
  hora_aviso time not null default time '12:00',
  updated_at timestamptz not null default now()
);

alter table public.config_tarjeta_credito
  alter column hora_aviso set default time '12:00';
update public.config_tarjeta_credito
set hora_aviso = time '12:00', updated_at = now()
where hora_aviso <> time '12:00';

create index if not exists compras_tarjeta_user_fecha_idx
  on public.compras_tarjeta(user_id, fecha_compra desc);
create index if not exists cuotas_tarjeta_user_fecha_idx
  on public.cuotas_tarjeta(user_id, fecha_vencimiento, pagada_en);

alter table public.compras_tarjeta enable row level security;
alter table public.cuotas_tarjeta enable row level security;
alter table public.config_tarjeta_credito enable row level security;

drop policy if exists compras_tarjeta_owner_select on public.compras_tarjeta;
create policy compras_tarjeta_owner_select on public.compras_tarjeta
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists cuotas_tarjeta_owner_select on public.cuotas_tarjeta;
create policy cuotas_tarjeta_owner_select on public.cuotas_tarjeta
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists config_tarjeta_credito_owner_all on public.config_tarjeta_credito;
create policy config_tarjeta_credito_owner_all on public.config_tarjeta_credito
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

revoke all on public.compras_tarjeta, public.cuotas_tarjeta, public.config_tarjeta_credito from anon, authenticated;
grant select on public.compras_tarjeta, public.cuotas_tarjeta to authenticated;
grant select, insert, update on public.config_tarjeta_credito to authenticated;

alter table public.notificaciones drop constraint if exists notificaciones_tipo_check;
alter table public.notificaciones
  add constraint notificaciones_tipo_check
  check (tipo in ('presupuesto', 'ahorro', 'recurrente', 'tarjeta'));

create or replace function public.crear_compra_tarjeta(
  p_descripcion text,
  p_tarjeta text,
  p_monto_total bigint,
  p_cantidad_cuotas smallint,
  p_fecha_compra date,
  p_primera_fecha_pago date,
  p_categoria_id uuid,
  p_cartera_id uuid,
  p_gmf_aplicado boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_compra_id uuid;
  v_base bigint;
  v_dia smallint;
  v_mes date;
  v_ultimo_dia smallint;
  v_fecha date;
  v_numero smallint;
  v_monto bigint;
begin
  if auth.uid() is null then
    raise exception 'Se requiere una sesión autenticada';
  end if;
  if length(trim(coalesce(p_descripcion, ''))) = 0 or length(trim(coalesce(p_tarjeta, ''))) = 0
      or p_monto_total is null or p_cantidad_cuotas is null or p_monto_total < p_cantidad_cuotas
      or p_cantidad_cuotas < 1 or p_cantidad_cuotas > 120 or p_fecha_compra is null
      or p_primera_fecha_pago is null or p_primera_fecha_pago < p_fecha_compra
      or p_categoria_id is null or p_cartera_id is null then
    raise exception 'Revisa los datos de la compra y sus cuotas';
  end if;
  if not exists (select 1 from public.categorias c where c.id = p_categoria_id and c.user_id = auth.uid()) then
    raise exception 'La categoría no pertenece al usuario autenticado';
  end if;
  if not exists (select 1 from public.carteras c where c.id = p_cartera_id and c.user_id = auth.uid()) then
    raise exception 'La cartera no pertenece al usuario autenticado';
  end if;

  insert into public.compras_tarjeta(
    user_id, descripcion, tarjeta, monto_total, cantidad_cuotas, fecha_compra,
    primera_fecha_pago, categoria_id, cartera_id, gmf_aplicado
  ) values (
    auth.uid(), trim(p_descripcion), trim(p_tarjeta), p_monto_total, p_cantidad_cuotas,
    p_fecha_compra, p_primera_fecha_pago, p_categoria_id, p_cartera_id, coalesce(p_gmf_aplicado, false)
  ) returning id into v_compra_id;

  v_base := p_monto_total / p_cantidad_cuotas;
  v_dia := extract(day from p_primera_fecha_pago)::smallint;
  for v_numero in 1..p_cantidad_cuotas loop
    v_mes := date_trunc('month', p_primera_fecha_pago + make_interval(months => v_numero - 1))::date;
    v_ultimo_dia := extract(day from (v_mes + interval '1 month - 1 day'))::smallint;
    v_fecha := v_mes + least(v_dia, v_ultimo_dia) - 1;
    v_monto := case when v_numero = p_cantidad_cuotas
      then p_monto_total - v_base * (p_cantidad_cuotas - 1)
      else v_base end;
    insert into public.cuotas_tarjeta(user_id, compra_id, numero, monto, fecha_vencimiento)
    values (auth.uid(), v_compra_id, v_numero, v_monto, v_fecha);
  end loop;
  return v_compra_id;
end;
$$;

create or replace function public.confirmar_cuota_tarjeta(p_cuota_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cuota public.cuotas_tarjeta%rowtype;
  v_compra public.compras_tarjeta%rowtype;
  v_movimiento_id uuid;
  v_gmf_monto bigint;
begin
  if auth.uid() is null then
    raise exception 'Se requiere una sesión autenticada';
  end if;
  select * into v_cuota
  from public.cuotas_tarjeta
  where id = p_cuota_id and user_id = auth.uid()
  for update;
  if not found then
    raise exception 'La cuota no existe';
  end if;
  if v_cuota.pagada_en is not null then
    raise exception 'Esta cuota ya fue confirmada';
  end if;

  select * into v_compra
  from public.compras_tarjeta
  where id = v_cuota.compra_id and user_id = auth.uid();
  if not found then
    raise exception 'La compra no existe';
  end if;
  if not exists (select 1 from public.categorias c where c.id = v_compra.categoria_id and c.user_id = auth.uid())
      or not exists (select 1 from public.carteras c where c.id = v_compra.cartera_id and c.user_id = auth.uid()) then
    raise exception 'La categoría o cartera ya no está disponible';
  end if;

  v_gmf_monto := case when v_compra.gmf_aplicado then round(v_cuota.monto * 4.0 / 1000)::bigint else 0 end;
  insert into public.movimientos(
    user_id, descripcion, tipo, monto, gmf_aplicado, gmf_monto,
    fecha, cartera_id, categoria_id
  ) values (
    auth.uid(), 'Cuota ' || v_cuota.numero || '/' || v_compra.cantidad_cuotas || ' · ' || v_compra.descripcion,
    'gasto', v_cuota.monto, v_compra.gmf_aplicado, v_gmf_monto,
    current_date, v_compra.cartera_id, v_compra.categoria_id
  ) returning id into v_movimiento_id;

  update public.cuotas_tarjeta
  set pagada_en = now()
  where id = v_cuota.id;
  return v_movimiento_id;
end;
$$;

revoke all on function public.crear_compra_tarjeta(text, text, bigint, smallint, date, date, uuid, uuid, boolean) from public, anon;
revoke all on function public.confirmar_cuota_tarjeta(uuid) from public, anon;
grant execute on function public.crear_compra_tarjeta(text, text, bigint, smallint, date, date, uuid, uuid, boolean) to authenticated;
grant execute on function public.confirmar_cuota_tarjeta(uuid) to authenticated;

commit;
